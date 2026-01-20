'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import ritualsData from '@/data/rituals.json';
import { useGameStore } from '@/stores/gameStore';
import { getAudioEngine, AudioTheme } from '@/lib/audio';
import { generateSeed, Difficulty } from '@/lib/puzzle';
import { SignUpPrompt } from '@/components/SoftPaywall';
import { hasShownSignupPrompt, markSignupPromptShown, getProgress } from '@/lib/storage';

type Ritual = typeof ritualsData.rituals[number];

export default function PlayPage() {
  const params = useParams();
  const router = useRouter();
  const ritualId = params.ritualId as string;

  const ritual = ritualsData.rituals.find(r => r.id === ritualId) as Ritual | undefined;

  const {
    startRitual,
    puzzleGrid,
    foundWords,
    selectedCells,
    isSelecting,
    isComplete,
    startSelection,
    updateSelection,
    endSelection,
    user,
    settings,
  } = useGameStore();

  const [audioStarted, setAudioStarted] = useState(false);
  const [showAudioPrompt, setShowAudioPrompt] = useState(true);
  const [showSignupPrompt, setShowSignupPrompt] = useState(false);
  const [showCompletion, setShowCompletion] = useState(false);
  const audioEngineRef = useRef(getAudioEngine());
  const gridRef = useRef<HTMLDivElement>(null);

  // Initialize the ritual
  useEffect(() => {
    if (ritual) {
      const seed = generateSeed();
      startRitual(
        {
          ...ritual,
          difficulty: settings.difficulty as Difficulty,
          audioTheme: ritual.audioTheme as AudioTheme,
        },
        seed
      );
    }
  }, [ritual, startRitual, settings.difficulty]);

  // Handle audio initialization (requires user gesture)
  const handleStartAudio = useCallback(async () => {
    const engine = audioEngineRef.current;
    if (ritual) {
      engine.setTheme(ritual.audioTheme as AudioTheme);
      engine.setIntensity(settings.audioIntensity);
      await engine.start();
      setAudioStarted(true);
      setShowAudioPrompt(false);
    }
  }, [ritual, settings.audioIntensity]);

  // Update audio on word found
  useEffect(() => {
    if (audioStarted && puzzleGrid) {
      const engine = audioEngineRef.current;
      engine.onWordFound(foundWords.size, puzzleGrid.placedWords.length);
    }
  }, [foundWords.size, audioStarted, puzzleGrid]);

  // Handle completion
  useEffect(() => {
    if (isComplete && puzzleGrid) {
      setShowCompletion(true);

      if (audioStarted) {
        const engine = audioEngineRef.current;
        engine.onComplete();
      }

      // Show signup prompt after first completion if not logged in
      const progress = getProgress();
      if (!user && progress.sessionsCompleted >= 1 && !hasShownSignupPrompt()) {
        setTimeout(() => {
          setShowSignupPrompt(true);
          markSignupPromptShown();
        }, 3000);
      }
    }
  }, [isComplete, audioStarted, puzzleGrid, user]);

  // Cleanup audio on unmount
  useEffect(() => {
    const engine = audioEngineRef.current;
    return () => {
      engine.stop();
    };
  }, []);

  // Touch/mouse handlers for selection
  const getCellFromEvent = (e: React.TouchEvent | React.MouseEvent): { row: number; col: number } | null => {
    const grid = gridRef.current;
    if (!grid || !puzzleGrid) return null;

    let clientX: number, clientY: number;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const rect = grid.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const cellWidth = rect.width / puzzleGrid.config.cols;
    const cellHeight = rect.height / puzzleGrid.config.rows;

    const col = Math.floor(x / cellWidth);
    const row = Math.floor(y / cellHeight);

    if (row >= 0 && row < puzzleGrid.config.rows && col >= 0 && col < puzzleGrid.config.cols) {
      return { row, col };
    }
    return null;
  };

  const handlePointerDown = (e: React.TouchEvent | React.MouseEvent) => {
    const cell = getCellFromEvent(e);
    if (cell) {
      startSelection(cell.row, cell.col);
    }
  };

  const handlePointerMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isSelecting) return;
    const cell = getCellFromEvent(e);
    if (cell) {
      updateSelection(cell.row, cell.col);
    }
  };

  const handlePointerUp = () => {
    if (isSelecting) {
      const result = endSelection();
      if (result.found) {
        // Haptic feedback placeholder
        if (settings.hapticsEnabled && 'vibrate' in navigator) {
          navigator.vibrate(50);
        }
      }
    }
  };

  if (!ritual) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-night-500 dark:text-calm-400 mb-4">Ritual not found</p>
          <Link href="/rituals" className="text-calm-500 hover:text-calm-600">
            Browse rituals
          </Link>
        </div>
      </div>
    );
  }

  if (!puzzleGrid) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-night-400 dark:text-night-500">Loading...</div>
      </div>
    );
  }

  const isCellSelected = (row: number, col: number) => {
    return selectedCells.some(c => c.row === row && c.col === col);
  };

  const isCellInFoundWord = (row: number, col: number) => {
    return puzzleGrid.placedWords.some(
      pw => foundWords.has(pw.word) && pw.cells.some(c => c.row === row && c.col === col)
    );
  };

  return (
    <div className="min-h-screen px-4 py-8 flex flex-col items-center">
      {/* Audio prompt overlay */}
      {showAudioPrompt && !audioStarted && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-night-950/70 backdrop-blur-sm cursor-pointer"
          onClick={handleStartAudio}
        >
          <div className="text-center p-8 bg-white dark:bg-night-900 rounded-2xl shadow-xl max-w-sm mx-4 animate-fade-in">
            <div className="text-4xl mb-4">🎵</div>
            <h2 className="text-xl font-semibold text-night-800 dark:text-calm-100 mb-2">
              Tap to start sound
            </h2>
            <p className="text-sm text-night-500 dark:text-calm-400">
              Ambient audio will evolve as you find words
            </p>
            <button
              className="mt-4 px-4 py-2 text-sm text-night-400 dark:text-night-500 hover:text-night-600 dark:hover:text-calm-300"
              onClick={(e) => {
                e.stopPropagation();
                setShowAudioPrompt(false);
              }}
            >
              Continue without sound
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="w-full max-w-lg mb-6">
        <div className="flex items-center justify-between mb-2">
          <Link
            href="/rituals"
            className="flex items-center gap-1 text-sm text-night-400 dark:text-night-500 hover:text-night-600 dark:hover:text-calm-300"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </Link>
          <span className="text-sm text-night-400 dark:text-night-500">
            {foundWords.size} / {puzzleGrid.placedWords.length}
          </span>
        </div>
        <h1 className="text-xl font-semibold text-night-800 dark:text-calm-100 text-center">
          {ritual.name}
        </h1>
      </div>

      {/* Word list */}
      <div className="w-full max-w-lg mb-6">
        <div className="flex flex-wrap justify-center gap-2">
          {puzzleGrid.placedWords.map(pw => (
            <span
              key={pw.word}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-all duration-500 ${
                foundWords.has(pw.word)
                  ? 'bg-calm-500 text-white line-through opacity-60'
                  : 'bg-calm-100 dark:bg-night-800 text-night-600 dark:text-calm-300'
              }`}
            >
              {pw.word}
            </span>
          ))}
        </div>
      </div>

      {/* Puzzle Grid */}
      <div
        ref={gridRef}
        className="w-full max-w-lg aspect-square bg-white dark:bg-night-900 rounded-2xl shadow-lg p-2 select-none touch-none"
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
      >
        <div
          className="grid h-full w-full gap-1"
          style={{
            gridTemplateColumns: `repeat(${puzzleGrid.config.cols}, 1fr)`,
            gridTemplateRows: `repeat(${puzzleGrid.config.rows}, 1fr)`,
          }}
        >
          {puzzleGrid.cells.map((row, rowIndex) =>
            row.map((letter, colIndex) => {
              const isSelected = isCellSelected(rowIndex, colIndex);
              const isFound = isCellInFoundWord(rowIndex, colIndex);

              return (
                <div
                  key={`${rowIndex}-${colIndex}`}
                  className={`
                    flex items-center justify-center rounded-lg font-bold text-lg sm:text-xl
                    transition-all duration-200 grid-cell
                    ${isSelected
                      ? 'bg-calm-400 text-white scale-105'
                      : isFound
                        ? 'bg-calm-200 dark:bg-calm-800 text-calm-700 dark:text-calm-200 word-found'
                        : 'bg-calm-50 dark:bg-night-800 text-night-700 dark:text-calm-100'
                    }
                  `}
                >
                  {letter}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Completion Screen */}
      {showCompletion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-night-950/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-night-900 rounded-2xl shadow-xl max-w-md w-full mx-4 p-8 text-center animate-slide-up">
            <div className="text-5xl mb-4">🌟</div>
            <h2 className="text-2xl font-bold text-night-900 dark:text-calm-50 mb-2">
              Ritual Complete
            </h2>
            <p className="text-night-500 dark:text-calm-400 mb-6">
              Take a deep breath. You&apos;ve created a moment of calm.
            </p>

            {/* Reflection prompt */}
            <div className="bg-calm-50 dark:bg-night-800 rounded-xl p-4 mb-6">
              <p className="text-sm text-night-600 dark:text-calm-300 italic">
                &ldquo;How do you feel now compared to when you started?&rdquo;
              </p>
            </div>

            <div className="space-y-3">
              <Link
                href="/rituals"
                className="block w-full py-3 px-4 bg-calm-500 hover:bg-calm-600 text-white font-medium rounded-xl transition-colors"
              >
                Choose another ritual
              </Link>
              <button
                onClick={() => {
                  setShowCompletion(false);
                  const seed = generateSeed();
                  startRitual(
                    {
                      ...ritual,
                      difficulty: settings.difficulty as Difficulty,
                      audioTheme: ritual.audioTheme as AudioTheme,
                    },
                    seed
                  );
                  if (audioStarted) {
                    audioEngineRef.current.stop();
                    setTimeout(() => handleStartAudio(), 100);
                  }
                }}
                className="w-full py-3 px-4 text-night-600 dark:text-calm-300 hover:text-night-800 dark:hover:text-calm-100 font-medium transition-colors"
              >
                Play this ritual again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sign-up prompt */}
      {showSignupPrompt && !user && (
        <SignUpPrompt onClose={() => setShowSignupPrompt(false)} />
      )}
    </div>
  );
}
