import type { Card } from "./cards";
import {
  DRAW, EMPTY, LINES, gridOutcome, handOf, legalCardMoves, legalMoves, play,
  type GameState, type Player,
} from "./rules";

export type Difficulty = "easy" | "medium" | "hard" | "expert";

type Preset = { maxDepth: number; timeMs: number; noise: number };
export const PRESETS: Record<Exclude<Difficulty, "easy">, Preset> = {
  medium: { maxDepth: 2, timeMs: 300, noise: 8 },
  hard: { maxDepth: 5, timeMs: 900, noise: 0.3 },
  expert: { maxDepth: 12, timeMs: 2200, noise: 0 },
};

const WIN = 10_000;
const MAX_DEPTH = 12;
const CENTER = 4;
const BOARD_WEIGHT = [1.2, 1, 1.2, 1, 1.5, 1, 1.2, 1, 1.2].map((w) => w * 40);

/*
 * A local board has only 3^9 positions, so its result and score are looked up
 * by a base-3 code (0 empty, 1 X, 2 O) that make/unmake keep up to date.
 */
const POW3 = [1, 3, 9, 27, 81, 243, 729, 2187, 6561];
const LOCAL_OUTCOME = new Int8Array(19_683);
/** From X's side: 4 per open two-in-a-row, 1 per open single, 2 for the center. */
const LOCAL_SCORE = new Int8Array(19_683);

for (let code = 0; code < 19_683; code++) {
  const grid = POW3.map((p) => [0, 1, -1][Math.floor(code / p) % 3]);
  LOCAL_OUTCOME[code] = gridOutcome(grid);
  let score = 2 * grid[CENTER];
  for (const [a, b, c] of LINES) {
    const xs = +(grid[a] === 1) + +(grid[b] === 1) + +(grid[c] === 1);
    const os = +(grid[a] === -1) + +(grid[b] === -1) + +(grid[c] === -1);
    if (os === 0) score += xs === 2 ? 4 : xs === 1 ? 1 : 0;
    if (xs === 0) score -= os === 2 ? 4 : os === 1 ? 1 : 0;
  }
  LOCAL_SCORE[code] = score;
}

/** Thrown to unwind the whole search once the deadline passes. */
class SearchTimeout extends Error {}

class Search {
  private readonly cells: Int8Array;
  private readonly boards: Int8Array;
  private readonly codes = new Int32Array(9);
  private next: number;
  private turn: Player;
  private nodes = 0;
  // One move list per remaining depth, so searching allocates nothing.
  private readonly moves = Array.from({ length: MAX_DEPTH + 1 }, () => new Int8Array(81));
  private readonly order = Array.from({ length: MAX_DEPTH + 1 }, () => new Int16Array(81));

  constructor(game: GameState, private readonly deadline: number) {
    this.cells = game.cells.slice();
    this.boards = game.boards.slice();
    this.next = game.next;
    this.turn = game.turn;
    for (let m = 0; m < 81; m++) {
      if (this.cells[m] !== EMPTY) {
        this.codes[(m / 9) | 0] += POW3[m % 9] * (this.cells[m] === 1 ? 1 : 2);
      }
    }
  }

  /** Score of the position for the side to move. */
  scorePosition(depth: number): number {
    return this.negamax(depth, -Infinity, Infinity);
  }

  /** Score of a root move for the side making it. */
  scoreMove(move: number, depth: number, alpha: number, beta: number): number {
    const prevNext = this.next;
    this.make(move);
    const score = this.scoreAfterMove((move / 9) | 0, depth - 1, alpha, beta);
    this.unmake(move, prevNext);
    return score;
  }

  private make(move: number) {
    const board = (move / 9) | 0;
    const cell = move % 9;
    this.cells[move] = this.turn;
    this.codes[board] += POW3[cell] * (this.turn === 1 ? 1 : 2);
    this.boards[board] = LOCAL_OUTCOME[this.codes[board]];
    this.next = this.boards[cell] === EMPTY ? cell : -1;
    this.turn = -this.turn as Player;
  }

  private unmake(move: number, prevNext: number) {
    const board = (move / 9) | 0;
    this.turn = -this.turn as Player;
    this.cells[move] = EMPTY;
    this.codes[board] -= POW3[move % 9] * (this.turn === 1 ? 1 : 2);
    this.boards[board] = EMPTY; // Only open boards can be played in.
    this.next = prevNext;
  }

  private scoreAfterMove(board: number, depth: number, alpha: number, beta: number) {
    // The game can only end when the move just decided a local board.
    if (this.boards[board] !== EMPTY) {
      const outcome = gridOutcome(this.boards);
      if (outcome === DRAW) return 0;
      if (outcome !== EMPTY) return WIN + depth;
    }
    return -this.negamax(depth, -beta, -alpha);
  }

  private negamax(depth: number, alpha: number, beta: number): number {
    if ((++this.nodes & 1023) === 0 && performance.now() > this.deadline) {
      throw new SearchTimeout();
    }
    if (depth === 0) return this.evaluate();

    const moves = this.moves[depth];
    const count = this.orderedMoves(depth);
    const prevNext = this.next;
    let best = -Infinity;
    for (let i = 0; i < count; i++) {
      const move = moves[i];
      this.make(move);
      const score = this.scoreAfterMove((move / 9) | 0, depth - 1, alpha, beta);
      this.unmake(move, prevNext);
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    return best;
  }

  /** Fills moves[depth] with legal moves, most promising first. */
  private orderedMoves(depth: number): number {
    const moves = this.moves[depth];
    const order = this.order[depth];
    const mine = this.turn === 1 ? 1 : 2;
    let count = 0;
    const first = this.next === -1 ? 0 : this.next;
    const last = this.next === -1 ? 8 : this.next;

    for (let b = first; b <= last; b++) {
      if (this.boards[b] !== EMPTY) continue;
      const code = this.codes[b];
      for (let c = 0; c < 9; c++) {
        const move = b * 9 + c;
        if (this.cells[move] !== EMPTY) continue;

        let key = c === CENTER ? 2 : c % 2 === 0 ? 1 : 0;
        if (LOCAL_OUTCOME[code + POW3[c] * mine] === this.turn) key += 100;
        else if (LOCAL_OUTCOME[code + POW3[c] * (3 - mine)] === -this.turn) key += 20;
        if (this.boards[c] !== EMPTY) key -= 15; // Gives away a free choice.

        let i = count++;
        for (; i > 0 && order[i - 1] < key; i--) {
          order[i] = order[i - 1];
          moves[i] = moves[i - 1];
        }
        order[i] = key;
        moves[i] = move;
      }
    }
    return count;
  }

  /** Static score from the side to move. */
  private evaluate(): number {
    const { boards } = this;
    let score = 0; // From X's side until the end.
    for (let i = 0; i < LINES.length; i++) {
      const line = LINES[i];
      const a = boards[line[0]], b = boards[line[1]], c = boards[line[2]];
      if (a === DRAW || b === DRAW || c === DRAW) continue;
      const sum = a + b + c;
      if (sum === 2) score += 60;
      else if (sum === -2) score -= 60;
      // A sum of ±1 is also reached by a contested line (two against one).
      else if (sum !== 0 && a * b === 0 && b * c === 0 && a * c === 0) score += 8 * sum;
    }
    for (let b = 0; b < 9; b++) {
      const outcome = boards[b];
      if (outcome === EMPTY) score += LOCAL_SCORE[this.codes[b]];
      else if (outcome !== DRAW) score += outcome * BOARD_WEIGHT[b];
    }
    return score * this.turn + (this.next === -1 ? 6 : 0);
  }
}

/**
 * Picks a move for the side to move. `maxTimeMs` caps the preset's time
 * budget, for when this has to run on the main thread.
 */
export function chooseMove(
  game: GameState,
  difficulty: Difficulty,
  maxTimeMs = Infinity,
): number {
  let moves = legalMoves(game);
  if (moves.length === 0) throw new Error("The game is over");
  if (difficulty === "easy") return moves[Math.floor(Math.random() * moves.length)];
  if (moves.length === 1) return moves[0];

  const { maxDepth, timeMs, noise } = PRESETS[difficulty];
  const search = new Search(game, performance.now() + Math.min(timeMs, maxTimeMs));
  const jitter = new Map(moves.map((m) => [m, (Math.random() * 2 - 1) * noise]));
  let bestMove = moves[0];

  try {
    for (let depth = 1; depth <= maxDepth; depth++) {
      let depthMove = moves[0];
      let best = -Infinity;
      let bestRaw = -Infinity;
      for (const move of moves) {
        // Noise shifts two scores by at most 2 * noise relative to each other,
        // so anything below this window can't become the choice.
        const alpha = bestRaw - 2 * noise;
        const raw = search.scoreMove(move, depth, alpha, Infinity);
        bestRaw = Math.max(bestRaw, raw);
        const score = raw + jitter.get(move)!;
        if (score > best) {
          best = score;
          depthMove = move;
        }
      }
      bestMove = depthMove;
      moves = [bestMove, ...moves.filter((m) => m !== bestMove)];
      if (Math.abs(bestRaw) >= WIN) break; // The result is already forced.
    }
  } catch (error) {
    if (!(error instanceof SearchTimeout)) throw error;
  }
  return bestMove;
}

/** Depth limit for judging cards: far more positions to compare than moves. */
const CARD_DEPTH = { medium: 2, hard: 3, expert: 5 };
/** What a card must gain to be worth spending: a bit under one local board. */
const CARD_WORTH = 32;

/**
 * Picks what the side to move does next: a card if one helps enough, else a
 * mark. Only looks at that side's own hand, never the opponent's.
 */
export function chooseAction(
  game: GameState,
  difficulty: Difficulty,
  maxTimeMs = Infinity,
): number {
  if (game.cards && !game.cards.used) {
    const card = chooseCard(game, difficulty, maxTimeMs);
    if (card !== null) return card;
  }
  return chooseMove(game, difficulty, maxTimeMs);
}

function chooseCard(game: GameState, difficulty: Difficulty, maxTimeMs: number) {
  const { deck, ...cards } = game.cards!;
  const hand = handOf({ deck, ...cards }, game.turn).map((slot) => deck[slot]);
  const kinds = [...new Set(hand)].filter((card): card is Card => card !== null);
  const options = kinds.flatMap((card) => legalCardMoves(game, card));
  if (options.length === 0) return null;
  if (difficulty === "easy") {
    return Math.random() < 0.25 ? options[Math.floor(Math.random() * options.length)] : null;
  }

  const { timeMs, noise } = PRESETS[difficulty];
  const deadline = performance.now() + Math.min(timeMs, maxTimeMs) / 2;
  const results = options.map((move) => ({ move, after: play(game, move) }));
  let choice: number | null = null;

  try {
    for (let depth = 1; depth <= CARD_DEPTH[difficulty]; depth++) {
      const score = (state: GameState) => {
        if (state.outcome === DRAW) return 0;
        if (state.outcome !== EMPTY) return state.outcome === game.turn ? WIN + depth : -WIN;
        return new Search(state, deadline).scorePosition(depth);
      };
      let best = score(game) + CARD_WORTH;
      let bestMove: number | null = null;
      for (const { move, after } of results) {
        const value = score(after) + (Math.random() * 2 - 1) * noise;
        if (value > best) {
          best = value;
          bestMove = move;
        }
      }
      choice = bestMove;
    }
  } catch (error) {
    if (!(error instanceof SearchTimeout)) throw error;
  }
  return choice;
}
