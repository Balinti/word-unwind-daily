// Reactive Audio Engine using Web Audio API
// Generates pleasant ambient tones that evolve as words are found

export type AudioTheme = 'nature' | 'water' | 'ambient' | 'night';

interface LayerConfig {
  frequency: number;
  type: OscillatorType;
  gain: number;
  filterFreq: number;
  detune: number;
}

const THEME_CONFIGS: Record<AudioTheme, LayerConfig[]> = {
  nature: [
    { frequency: 220, type: 'sine', gain: 0.15, filterFreq: 800, detune: 0 },
    { frequency: 330, type: 'triangle', gain: 0.1, filterFreq: 600, detune: 5 },
    { frequency: 440, type: 'sine', gain: 0.08, filterFreq: 1000, detune: -3 },
  ],
  water: [
    { frequency: 174, type: 'sine', gain: 0.12, filterFreq: 500, detune: 0 },
    { frequency: 261, type: 'sine', gain: 0.1, filterFreq: 700, detune: 7 },
    { frequency: 392, type: 'triangle', gain: 0.07, filterFreq: 900, detune: -5 },
  ],
  ambient: [
    { frequency: 196, type: 'sine', gain: 0.14, filterFreq: 600, detune: 0 },
    { frequency: 293, type: 'sine', gain: 0.11, filterFreq: 800, detune: 3 },
    { frequency: 369, type: 'triangle', gain: 0.09, filterFreq: 1100, detune: -2 },
  ],
  night: [
    { frequency: 146, type: 'sine', gain: 0.13, filterFreq: 400, detune: 0 },
    { frequency: 220, type: 'sine', gain: 0.1, filterFreq: 500, detune: 4 },
    { frequency: 330, type: 'triangle', gain: 0.06, filterFreq: 700, detune: -4 },
  ],
};

interface AudioLayer {
  oscillator: OscillatorNode;
  gainNode: GainNode;
  filter: BiquadFilterNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
}

export class ReactiveAudioEngine {
  private audioContext: AudioContext | null = null;
  private layers: AudioLayer[] = [];
  private masterGain: GainNode | null = null;
  private currentTheme: AudioTheme = 'ambient';
  private activeLayerCount = 0;
  private isPlaying = false;
  private intensity = 0.5; // 0-1 scale
  private pulseRate = 0.1; // LFO speed
  private initialized = false;

  async initialize(): Promise<boolean> {
    try {
      // Create AudioContext (requires user gesture on mobile)
      this.audioContext = new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();

      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      // Create master gain
      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.audioContext.destination);

      this.initialized = true;
      return true;
    } catch {
      console.warn('Web Audio API not supported, falling back to silent mode');
      return false;
    }
  }

  setTheme(theme: AudioTheme): void {
    this.currentTheme = theme;
    if (this.isPlaying) {
      this.stop();
      this.start();
    }
  }

  setIntensity(intensity: number): void {
    this.intensity = Math.max(0, Math.min(1, intensity));
    if (this.masterGain) {
      const targetGain = this.intensity * 0.3;
      this.masterGain.gain.setTargetAtTime(
        targetGain,
        this.audioContext!.currentTime,
        0.5
      );
    }
  }

  async start(): Promise<void> {
    if (!this.initialized) {
      const success = await this.initialize();
      if (!success) return;
    }

    if (this.isPlaying || !this.audioContext || !this.masterGain) return;

    // Resume context if suspended
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    const config = THEME_CONFIGS[this.currentTheme];

    // Create layers but keep them silent initially
    for (let i = 0; i < config.length; i++) {
      const layerConfig = config[i];
      const layer = this.createLayer(layerConfig);
      this.layers.push(layer);
    }

    // Start with first layer audible
    this.activeLayerCount = 1;
    if (this.layers[0]) {
      this.layers[0].gainNode.gain.setTargetAtTime(
        config[0].gain * this.intensity,
        this.audioContext.currentTime,
        0.5
      );
    }

    // Fade in master gain
    this.masterGain.gain.setTargetAtTime(
      this.intensity * 0.3,
      this.audioContext.currentTime,
      1
    );

    this.isPlaying = true;
  }

  private createLayer(config: LayerConfig): AudioLayer {
    if (!this.audioContext || !this.masterGain) {
      throw new Error('AudioContext not initialized');
    }

    // Main oscillator
    const oscillator = this.audioContext.createOscillator();
    oscillator.type = config.type;
    oscillator.frequency.value = config.frequency;
    oscillator.detune.value = config.detune;

    // Low-pass filter for warmth
    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = config.filterFreq;
    filter.Q.value = 0.7;

    // Gain node for volume control
    const gainNode = this.audioContext.createGain();
    gainNode.gain.value = 0; // Start silent

    // LFO for gentle pulsing
    const lfo = this.audioContext.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = this.pulseRate;

    const lfoGain = this.audioContext.createGain();
    lfoGain.gain.value = config.gain * 0.2; // Subtle modulation

    // Connect LFO to gain
    lfo.connect(lfoGain);
    lfoGain.connect(gainNode.gain);

    // Connect main signal chain
    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain);

    // Start oscillators
    oscillator.start();
    lfo.start();

    return { oscillator, gainNode, filter, lfo, lfoGain };
  }

  // Called when a word is found - evolves the audio
  onWordFound(wordsFoundCount: number, totalWords: number): void {
    if (!this.isPlaying || !this.audioContext) return;

    const progress = wordsFoundCount / totalWords;
    const config = THEME_CONFIGS[this.currentTheme];

    // Fade in additional layers based on progress
    const targetLayerCount = Math.min(
      this.layers.length,
      Math.ceil(progress * this.layers.length) + 1
    );

    for (let i = this.activeLayerCount; i < targetLayerCount; i++) {
      if (this.layers[i]) {
        this.layers[i].gainNode.gain.setTargetAtTime(
          config[i].gain * this.intensity,
          this.audioContext.currentTime,
          1.5
        );
      }
    }
    this.activeLayerCount = targetLayerCount;

    // Gentle filter sweep on all active layers
    this.layers.forEach((layer, i) => {
      if (i < this.activeLayerCount) {
        const baseFreq = config[i].filterFreq;
        const sweepAmount = 200 + progress * 400;
        layer.filter.frequency.setTargetAtTime(
          baseFreq + sweepAmount,
          this.audioContext!.currentTime,
          0.3
        );
        // Slowly return to base
        layer.filter.frequency.setTargetAtTime(
          baseFreq + progress * 150,
          this.audioContext!.currentTime + 0.5,
          1
        );
      }
    });

    // Slow down pulse as more words are found (more relaxed)
    const newPulseRate = Math.max(0.05, this.pulseRate - progress * 0.05);
    this.layers.forEach(layer => {
      layer.lfo.frequency.setTargetAtTime(
        newPulseRate,
        this.audioContext!.currentTime,
        0.5
      );
    });
  }

  // Called when ritual is complete
  onComplete(): void {
    if (!this.isPlaying || !this.audioContext) return;

    // Swell and fade out gracefully
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.intensity * 0.4,
        this.audioContext.currentTime,
        0.5
      );
      this.masterGain.gain.setTargetAtTime(
        0,
        this.audioContext.currentTime + 2,
        3
      );
    }

    // Open up filters for a brighter finish
    const config = THEME_CONFIGS[this.currentTheme];
    this.layers.forEach((layer, i) => {
      layer.filter.frequency.setTargetAtTime(
        config[i].filterFreq * 2,
        this.audioContext!.currentTime,
        0.5
      );
    });

    // Schedule stop
    setTimeout(() => this.stop(), 6000);
  }

  stop(): void {
    if (!this.isPlaying) return;

    // Fade out master
    if (this.masterGain && this.audioContext) {
      this.masterGain.gain.setTargetAtTime(
        0,
        this.audioContext.currentTime,
        0.5
      );
    }

    // Stop and disconnect all layers after fade
    setTimeout(() => {
      this.layers.forEach(layer => {
        try {
          layer.oscillator.stop();
          layer.lfo.stop();
          layer.oscillator.disconnect();
          layer.lfo.disconnect();
          layer.filter.disconnect();
          layer.gainNode.disconnect();
          layer.lfoGain.disconnect();
        } catch {
          // Ignore already stopped errors
        }
      });
      this.layers = [];
      this.activeLayerCount = 0;
      this.isPlaying = false;
    }, 600);
  }

  dispose(): void {
    this.stop();
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    this.masterGain = null;
    this.initialized = false;
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  getIsInitialized(): boolean {
    return this.initialized;
  }
}

// Singleton instance
let audioEngine: ReactiveAudioEngine | null = null;

export function getAudioEngine(): ReactiveAudioEngine {
  if (!audioEngine) {
    audioEngine = new ReactiveAudioEngine();
  }
  return audioEngine;
}
