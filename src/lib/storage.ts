// LocalStorage utilities for anonymous user data

import { UserSettings, DEFAULT_SETTINGS } from './supabase-data';

const STORAGE_KEYS = {
  settings: 'word-unwind-settings',
  progress: 'word-unwind-progress',
  favorites: 'word-unwind-favorites',
  lastPlayed: 'word-unwind-last-played',
  hasShownSignupPrompt: 'word-unwind-signup-prompt-shown',
};

export interface LocalProgress {
  sessionsCompleted: number;
  ritualsCompleted: Record<string, number>;
}

export interface LastPlayed {
  ritualId: string;
  seed: number;
  timestamp: number;
}

// Helper to safely access localStorage
function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// Settings
export function getSettings(): UserSettings {
  const storage = getStorage();
  if (!storage) return DEFAULT_SETTINGS;

  try {
    const stored = storage.getItem(STORAGE_KEYS.settings);
    if (stored) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
    }
  } catch {
    // Ignore parse errors
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: Partial<UserSettings>): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    const current = getSettings();
    storage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ ...current, ...settings })
    );
  } catch {
    // Ignore storage errors
  }
}

// Progress
export function getProgress(): LocalProgress {
  const storage = getStorage();
  if (!storage) return { sessionsCompleted: 0, ritualsCompleted: {} };

  try {
    const stored = storage.getItem(STORAGE_KEYS.progress);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Ignore parse errors
  }
  return { sessionsCompleted: 0, ritualsCompleted: {} };
}

export function saveProgress(progress: Partial<LocalProgress>): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    const current = getProgress();
    storage.setItem(
      STORAGE_KEYS.progress,
      JSON.stringify({ ...current, ...progress })
    );
  } catch {
    // Ignore storage errors
  }
}

export function incrementSessionsCompleted(): void {
  const progress = getProgress();
  saveProgress({
    sessionsCompleted: progress.sessionsCompleted + 1,
  });
}

export function markRitualCompleted(ritualId: string): void {
  const progress = getProgress();
  const count = progress.ritualsCompleted[ritualId] || 0;
  saveProgress({
    ritualsCompleted: {
      ...progress.ritualsCompleted,
      [ritualId]: count + 1,
    },
  });
}

// Favorites
export function getFavorites(): string[] {
  const storage = getStorage();
  if (!storage) return [];

  try {
    const stored = storage.getItem(STORAGE_KEYS.favorites);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Ignore parse errors
  }
  return [];
}

export function saveFavorites(favorites: string[]): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
  } catch {
    // Ignore storage errors
  }
}

export function toggleFavorite(ritualId: string): boolean {
  const favorites = getFavorites();
  const index = favorites.indexOf(ritualId);

  if (index >= 0) {
    favorites.splice(index, 1);
    saveFavorites(favorites);
    return false;
  } else {
    favorites.push(ritualId);
    saveFavorites(favorites);
    return true;
  }
}

export function isFavorite(ritualId: string): boolean {
  return getFavorites().includes(ritualId);
}

// Last Played
export function getLastPlayed(): LastPlayed | null {
  const storage = getStorage();
  if (!storage) return null;

  try {
    const stored = storage.getItem(STORAGE_KEYS.lastPlayed);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Ignore parse errors
  }
  return null;
}

export function saveLastPlayed(ritualId: string, seed: number): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.setItem(
      STORAGE_KEYS.lastPlayed,
      JSON.stringify({
        ritualId,
        seed,
        timestamp: Date.now(),
      })
    );
  } catch {
    // Ignore storage errors
  }
}

// Signup prompt tracking
export function hasShownSignupPrompt(): boolean {
  const storage = getStorage();
  if (!storage) return false;

  try {
    return storage.getItem(STORAGE_KEYS.hasShownSignupPrompt) === 'true';
  } catch {
    return false;
  }
}

export function markSignupPromptShown(): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.setItem(STORAGE_KEYS.hasShownSignupPrompt, 'true');
  } catch {
    // Ignore storage errors
  }
}

// Clear all data
export function clearAllData(): void {
  const storage = getStorage();
  if (!storage) return;

  Object.values(STORAGE_KEYS).forEach(key => {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore errors
    }
  });
}
