/** X is 1 and O is -1, so the opponent is always `-player`. */
export type Player = 1 | -1;
export const X: Player = 1;
export const O: Player = -1;
export const EMPTY = 0;
export const DRAW = 2;
export type Outcome = Player | typeof EMPTY | typeof DRAW;

export type GameState = {
  /** 81 cells, indexed board * 9 + cell. Never mutated after creation. */
  readonly cells: Int8Array;
  /** An Outcome for each local board; EMPTY means still open. */
  readonly boards: Int8Array;
  /** The local board that must be played, or -1 for any open board. */
  readonly next: number;
  readonly turn: Player;
  readonly lastMove: number;
  readonly outcome: Outcome;
};

export const LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export const NEW_GAME: GameState = {
  cells: new Int8Array(81),
  boards: new Int8Array(9),
  next: -1,
  turn: X,
  lastMove: -1,
  outcome: EMPTY,
};

/** Result of any 3x3 grid. A drawn local board counts as filled, owned by nobody. */
export function gridOutcome(grid: ArrayLike<number>): Outcome {
  const line = winningLine(grid);
  if (line) return grid[line[0]] as Player;
  for (let i = 0; i < 9; i++) if (grid[i] === EMPTY) return EMPTY;
  return DRAW;
}

export function winningLine(grid: ArrayLike<number>) {
  return LINES.find(([a, b, c]) => {
    const v = grid[a];
    return v !== EMPTY && v !== DRAW && v === grid[b] && v === grid[c];
  });
}

export function isBoardPlayable(game: GameState, board: number): boolean {
  return (
    game.outcome === EMPTY &&
    game.boards[board] === EMPTY &&
    (game.next === -1 || game.next === board)
  );
}

export function isLegal(game: GameState, move: number): boolean {
  return (
    Number.isInteger(move) &&
    move >= 0 &&
    move < 81 &&
    game.cells[move] === EMPTY &&
    isBoardPlayable(game, Math.floor(move / 9))
  );
}

export function legalMoves(game: GameState): number[] {
  const moves: number[] = [];
  for (let m = 0; m < 81; m++) if (isLegal(game, m)) moves.push(m);
  return moves;
}

/** The state after playing `moves` from the start. */
export function replay(moves: readonly number[]): GameState {
  return moves.reduce(play, NEW_GAME);
}

/** Returns the state after `move`. Throws if the move is illegal. */
export function play(game: GameState, move: number): GameState {
  if (!isLegal(game, move)) throw new Error(`Illegal move: ${move}`);
  const board = Math.floor(move / 9);
  const cell = move % 9;

  const cells = game.cells.slice();
  cells[move] = game.turn;
  const boards = game.boards.slice();
  boards[board] = gridOutcome(cells.subarray(board * 9, board * 9 + 9));

  return {
    cells,
    boards,
    next: boards[cell] === EMPTY ? cell : -1,
    turn: game.turn === X ? O : X,
    lastMove: move,
    outcome: gridOutcome(boards),
  };
}
