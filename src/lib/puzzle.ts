// Seeded random number generator for reproducible puzzles
export class SeededRNG {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  // Simple LCG algorithm
  next(): number {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }

  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  shuffle<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface GridConfig {
  rows: number;
  cols: number;
}

export const DIFFICULTY_CONFIG: Record<Difficulty, GridConfig> = {
  easy: { rows: 8, cols: 8 },
  medium: { rows: 10, cols: 10 },
  hard: { rows: 12, cols: 12 },
};

export interface PlacedWord {
  word: string;
  startRow: number;
  startCol: number;
  direction: Direction;
  cells: { row: number; col: number }[];
}

export type Direction =
  | 'horizontal'
  | 'vertical'
  | 'diagonal-down'
  | 'diagonal-up';

const DIRECTIONS: Record<Direction, { dr: number; dc: number }> = {
  'horizontal': { dr: 0, dc: 1 },
  'vertical': { dr: 1, dc: 0 },
  'diagonal-down': { dr: 1, dc: 1 },
  'diagonal-up': { dr: -1, dc: 1 },
};

export interface PuzzleGrid {
  cells: string[][];
  placedWords: PlacedWord[];
  config: GridConfig;
  seed: number;
}

export function generatePuzzle(
  words: string[],
  difficulty: Difficulty,
  seed: number
): PuzzleGrid {
  const config = DIFFICULTY_CONFIG[difficulty];
  const rng = new SeededRNG(seed);

  // Initialize empty grid
  const cells: string[][] = Array(config.rows)
    .fill(null)
    .map(() => Array(config.cols).fill(''));

  const placedWords: PlacedWord[] = [];

  // Sort words by length (longer first for better placement)
  const sortedWords = [...words].sort((a, b) => b.length - a.length);

  // Easy mode: only horizontal and vertical
  // Medium: add diagonal-down
  // Hard: all directions
  const allowedDirections: Direction[] =
    difficulty === 'easy'
      ? ['horizontal', 'vertical']
      : difficulty === 'medium'
        ? ['horizontal', 'vertical', 'diagonal-down']
        : ['horizontal', 'vertical', 'diagonal-down', 'diagonal-up'];

  for (const word of sortedWords) {
    const placed = tryPlaceWord(cells, word, config, rng, allowedDirections);
    if (placed) {
      placedWords.push(placed);
    }
  }

  // Fill remaining cells with random letters
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < config.rows; r++) {
    for (let c = 0; c < config.cols; c++) {
      if (!cells[r][c]) {
        cells[r][c] = letters[rng.nextInt(0, 25)];
      }
    }
  }

  return { cells, placedWords, config, seed };
}

function tryPlaceWord(
  cells: string[][],
  word: string,
  config: GridConfig,
  rng: SeededRNG,
  allowedDirections: Direction[]
): PlacedWord | null {
  const directions = rng.shuffle(allowedDirections);
  const maxAttempts = 100;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const direction = directions[attempt % directions.length];
    const { dr, dc } = DIRECTIONS[direction];

    // Calculate valid starting positions
    const maxStartRow = direction === 'diagonal-up'
      ? config.rows - 1
      : config.rows - (dr === 0 ? 1 : word.length);
    const minStartRow = direction === 'diagonal-up'
      ? word.length - 1
      : 0;
    const maxStartCol = config.cols - (dc === 0 ? 1 : word.length);

    if (maxStartRow < minStartRow || maxStartCol < 0) continue;

    const startRow = rng.nextInt(minStartRow, maxStartRow);
    const startCol = rng.nextInt(0, maxStartCol);

    // Check if word fits
    if (canPlaceWord(cells, word, startRow, startCol, dr, dc)) {
      const wordCells: { row: number; col: number }[] = [];
      for (let i = 0; i < word.length; i++) {
        const r = startRow + i * dr;
        const c = startCol + i * dc;
        cells[r][c] = word[i];
        wordCells.push({ row: r, col: c });
      }
      return {
        word,
        startRow,
        startCol,
        direction,
        cells: wordCells,
      };
    }
  }

  return null;
}

function canPlaceWord(
  cells: string[][],
  word: string,
  startRow: number,
  startCol: number,
  dr: number,
  dc: number
): boolean {
  for (let i = 0; i < word.length; i++) {
    const r = startRow + i * dr;
    const c = startCol + i * dc;

    if (r < 0 || r >= cells.length || c < 0 || c >= cells[0].length) {
      return false;
    }

    const existing = cells[r][c];
    if (existing && existing !== word[i]) {
      return false;
    }
  }
  return true;
}

export interface SelectionResult {
  isValid: boolean;
  word: string;
  cells: { row: number; col: number }[];
}

export function checkSelection(
  startCell: { row: number; col: number },
  endCell: { row: number; col: number },
  grid: PuzzleGrid
): SelectionResult {
  const { row: r1, col: c1 } = startCell;
  const { row: r2, col: c2 } = endCell;

  const dr = Math.sign(r2 - r1);
  const dc = Math.sign(c2 - c1);

  // Check if selection is a valid direction
  const isHorizontal = dr === 0 && dc !== 0;
  const isVertical = dc === 0 && dr !== 0;
  const isDiagonal = Math.abs(r2 - r1) === Math.abs(c2 - c1) && dr !== 0;

  if (!isHorizontal && !isVertical && !isDiagonal) {
    return { isValid: false, word: '', cells: [] };
  }

  // Collect cells and letters
  const cells: { row: number; col: number }[] = [];
  let word = '';
  let r = r1;
  let c = c1;

  while (true) {
    if (r < 0 || r >= grid.config.rows || c < 0 || c >= grid.config.cols) {
      break;
    }
    cells.push({ row: r, col: c });
    word += grid.cells[r][c];

    if (r === r2 && c === c2) break;
    r += dr;
    c += dc;
  }

  // Check if word matches any placed word
  const matchedWord = grid.placedWords.find(
    pw => pw.word === word || pw.word === word.split('').reverse().join('')
  );

  return {
    isValid: !!matchedWord,
    word: matchedWord?.word || word,
    cells,
  };
}

export function generateSeed(): number {
  return Math.floor(Math.random() * 2147483647);
}
