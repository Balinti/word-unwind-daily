import { create } from 'zustand';
import { User } from '@supabase/supabase-js';
import { PuzzleGrid, PlacedWord, Difficulty, generatePuzzle, generateSeed, checkSelection } from '@/lib/puzzle';
import { AudioTheme } from '@/lib/audio';
import {
  getSettings,
  saveSettings,
  getProgress,
  incrementSessionsCompleted,
  markRitualCompleted,
  saveLastPlayed,
  getFavorites as getLocalFavorites,
  saveFavorites as saveLocalFavorites,
} from '@/lib/storage';
import { UserSettings, DEFAULT_SETTINGS, syncUserProgress, syncFavorites as syncCloudFavorites } from '@/lib/supabase-data';

interface Ritual {
  id: string;
  name: string;
  category: string;
  description: string;
  words: string[];
  difficulty: Difficulty;
  premium: boolean;
  audioTheme: AudioTheme;
}

interface GameState {
  // User
  user: User | null;
  setUser: (user: User | null) => void;

  // Settings
  settings: UserSettings;
  updateSettings: (settings: Partial<UserSettings>) => void;

  // Current game
  currentRitual: Ritual | null;
  puzzleGrid: PuzzleGrid | null;
  foundWords: Set<string>;
  selectedCells: { row: number; col: number }[];
  isSelecting: boolean;
  isComplete: boolean;

  // Progress
  sessionsCompleted: number;
  ritualsCompleted: Record<string, number>;

  // Favorites
  favorites: string[];

  // Actions
  initializeFromStorage: () => void;
  startRitual: (ritual: Ritual, seed?: number) => void;
  startSelection: (row: number, col: number) => void;
  updateSelection: (row: number, col: number) => void;
  endSelection: () => { found: boolean; word: string };
  completeRitual: () => void;
  resetGame: () => void;
  toggleFavorite: (ritualId: string) => void;
  isFavorite: (ritualId: string) => boolean;
  syncToCloud: () => Promise<void>;
}

export const useGameStore = create<GameState>((set, get) => ({
  // Initial state
  user: null,
  settings: DEFAULT_SETTINGS,
  currentRitual: null,
  puzzleGrid: null,
  foundWords: new Set(),
  selectedCells: [],
  isSelecting: false,
  isComplete: false,
  sessionsCompleted: 0,
  ritualsCompleted: {},
  favorites: [],

  setUser: (user) => {
    set({ user });
    if (user) {
      // Sync to cloud when user logs in
      get().syncToCloud();
    }
  },

  updateSettings: (newSettings) => {
    const settings = { ...get().settings, ...newSettings };
    set({ settings });
    saveSettings(newSettings);

    // Sync to cloud if logged in
    const user = get().user;
    if (user) {
      syncUserProgress(user.id, { settings });
    }
  },

  initializeFromStorage: () => {
    const settings = getSettings();
    const progress = getProgress();
    const favorites = getLocalFavorites();

    set({
      settings,
      sessionsCompleted: progress.sessionsCompleted,
      ritualsCompleted: progress.ritualsCompleted,
      favorites,
    });
  },

  startRitual: (ritual, seed) => {
    const useSeed = seed ?? generateSeed();
    const puzzleGrid = generatePuzzle(
      ritual.words,
      get().settings.difficulty,
      useSeed
    );

    saveLastPlayed(ritual.id, useSeed);

    set({
      currentRitual: ritual,
      puzzleGrid,
      foundWords: new Set(),
      selectedCells: [],
      isSelecting: false,
      isComplete: false,
    });
  },

  startSelection: (row, col) => {
    set({
      isSelecting: true,
      selectedCells: [{ row, col }],
    });
  },

  updateSelection: (row, col) => {
    const { isSelecting, selectedCells } = get();
    if (!isSelecting || selectedCells.length === 0) return;

    const start = selectedCells[0];
    const dr = Math.sign(row - start.row);
    const dc = Math.sign(col - start.col);

    // Only allow straight lines
    const isHorizontal = dr === 0 && dc !== 0;
    const isVertical = dc === 0 && dr !== 0;
    const isDiagonal = Math.abs(row - start.row) === Math.abs(col - start.col) && dr !== 0;

    if (!isHorizontal && !isVertical && !isDiagonal) {
      // Just update to single cell
      set({ selectedCells: [start] });
      return;
    }

    // Build cell path
    const cells: { row: number; col: number }[] = [];
    let r = start.row;
    let c = start.col;

    while (true) {
      cells.push({ row: r, col: c });
      if (r === row && c === col) break;
      r += dr;
      c += dc;
    }

    set({ selectedCells: cells });
  },

  endSelection: () => {
    const { selectedCells, puzzleGrid, foundWords, currentRitual } = get();

    if (!puzzleGrid || selectedCells.length < 2) {
      set({ isSelecting: false, selectedCells: [] });
      return { found: false, word: '' };
    }

    const start = selectedCells[0];
    const end = selectedCells[selectedCells.length - 1];
    const result = checkSelection(start, end, puzzleGrid);

    if (result.isValid && !foundWords.has(result.word)) {
      const newFoundWords = new Set(foundWords);
      newFoundWords.add(result.word);

      const isComplete = newFoundWords.size === puzzleGrid.placedWords.length;

      set({
        foundWords: newFoundWords,
        isSelecting: false,
        selectedCells: [],
        isComplete,
      });

      // If complete, handle completion
      if (isComplete && currentRitual) {
        get().completeRitual();
      }

      return { found: true, word: result.word };
    }

    set({ isSelecting: false, selectedCells: [] });
    return { found: false, word: '' };
  },

  completeRitual: () => {
    const { currentRitual, user } = get();
    if (!currentRitual) return;

    incrementSessionsCompleted();
    markRitualCompleted(currentRitual.id);

    const progress = getProgress();
    set({
      sessionsCompleted: progress.sessionsCompleted,
      ritualsCompleted: progress.ritualsCompleted,
    });

    // Sync to cloud if logged in
    if (user) {
      syncUserProgress(user.id, {
        sessions_completed: progress.sessionsCompleted,
        rituals_completed: progress.ritualsCompleted,
      });
    }
  },

  resetGame: () => {
    set({
      currentRitual: null,
      puzzleGrid: null,
      foundWords: new Set(),
      selectedCells: [],
      isSelecting: false,
      isComplete: false,
    });
  },

  toggleFavorite: (ritualId) => {
    const { favorites, user } = get();
    const index = favorites.indexOf(ritualId);
    let newFavorites: string[];

    if (index >= 0) {
      newFavorites = favorites.filter(id => id !== ritualId);
    } else {
      newFavorites = [...favorites, ritualId];
    }

    set({ favorites: newFavorites });
    saveLocalFavorites(newFavorites);

    // Sync to cloud if logged in
    if (user) {
      syncCloudFavorites(user.id, newFavorites);
    }
  },

  isFavorite: (ritualId) => {
    return get().favorites.includes(ritualId);
  },

  syncToCloud: async () => {
    const { user, sessionsCompleted, ritualsCompleted, settings, favorites } = get();
    if (!user) return;

    await syncUserProgress(user.id, {
      sessions_completed: sessionsCompleted,
      rituals_completed: ritualsCompleted,
      settings,
    });

    await syncCloudFavorites(user.id, favorites);
  },
}));
