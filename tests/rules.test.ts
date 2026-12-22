import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DRAW, EMPTY, NEW_GAME, O, X,
  gridOutcome, isBoardPlayable, isLegal, legalMoves, play,
  type GameState,
} from "../lib/game/rules";

const at = (board: number, cell: number) => board * 9 + cell;

/** A position with the given local results and cells ("X", "O" or "."). */
function position(
  boards: number[],
  filled: Record<number, string> = {},
  rest: Partial<GameState> = {},
): GameState {
  const cells = new Int8Array(81);
  for (const [board, marks] of Object.entries(filled)) {
    [...marks].forEach((m, i) => {
      cells[at(+board, i)] = m === "X" ? X : m === "O" ? O : EMPTY;
    });
  }
  return { ...NEW_GAME, cells, boards: Int8Array.from(boards), ...rest };
}

describe("turns and forced boards", () => {
  it("lets X open anywhere", () => {
    assert.equal(NEW_GAME.turn, X);
    assert.equal(legalMoves(NEW_GAME).length, 81);
  });

  it("sends the opponent to the board matching the cell", () => {
    const game = play(NEW_GAME, at(4, 2));
    assert.equal(game.turn, O);
    assert.equal(game.next, 2);
    assert.deepEqual(legalMoves(game), [18, 19, 20, 21, 22, 23, 24, 25, 26]);
    assert.equal(isBoardPlayable(game, 4), false);
  });

  it("rejects occupied cells, other boards and out-of-range moves", () => {
    const game = play(NEW_GAME, at(4, 4));
    for (const move of [at(4, 4), at(0, 0), -1, 81, 1.5]) {
      assert.equal(isLegal(game, move), false);
      assert.throws(() => play(game, move), /Illegal move/);
    }
  });

  it("does not change the previous state", () => {
    const game = play(NEW_GAME, 0);
    assert.equal(NEW_GAME.cells[0], EMPTY);
    assert.equal(game.cells[0], X);
  });
});

describe("free choice", () => {
  it("applies when the target board is won", () => {
    const game = play(position([0, 0, X, 0, 0, 0, 0, 0, 0]), at(0, 2));
    assert.equal(game.next, -1);
    assert.equal(isBoardPlayable(game, 2), false);
    assert.equal(legalMoves(game).length, 7 * 9 + 8);
  });

  it("applies when the target board is a draw", () => {
    const game = play(position([0, 0, 0, 0, 0, DRAW, 0, 0, 0]), at(1, 5));
    assert.equal(game.next, -1);
    assert.equal(isBoardPlayable(game, 5), false);
  });

  it("applies when the move wins the very board it points to", () => {
    const game = play(position(Array(9).fill(0), { 0: ".XX......" }), at(0, 0));
    assert.equal(game.boards[0], X);
    assert.equal(game.next, -1);
  });
});

describe("local boards", () => {
  it("wins on every row, column and diagonal", () => {
    for (const line of ["XXX......", "...XXX...", "......XXX", "X..X..X..", ".X..X..X.", "..X..X..X", "X...X...X", "..X.X.X.."]) {
      const last = line.lastIndexOf("X");
      const before = line.slice(0, last) + "." + line.slice(last + 1);
      const game = play(position(Array(9).fill(0), { 3: before }), at(3, last));
      assert.equal(game.boards[3], X, line);
      assert.equal(game.outcome, EMPTY);
    }
  });

  it("marks a full board without a line as a draw", () => {
    const game = play(position(Array(9).fill(0), { 6: "XOXXOOOX." }), at(6, 8));
    assert.equal(game.boards[6], DRAW);
  });

  it("counts a line completed by the last cell as a win", () => {
    const game = play(position(Array(9).fill(0), { 6: "XOOOXXOX." }), at(6, 8));
    assert.equal(game.boards[6], X);
  });
});

describe("the whole game", () => {
  it("is won with three local boards in a row", () => {
    const game = play(
      position([O, O, 0, X, X, 0, 0, 0, 0], { 2: "OO......." }, { turn: O }),
      at(2, 2),
    );
    assert.equal(game.outcome, O);
    assert.deepEqual(legalMoves(game), []);
  });

  it("does not count drawn boards as a line", () => {
    assert.equal(gridOutcome([DRAW, DRAW, DRAW, 0, 0, 0, 0, 0, 0]), EMPTY);
  });

  it("is a draw once every board is decided without a line", () => {
    const game = play(
      position([X, O, X, X, O, O, O, X, 0], { 8: "XOXXOOOX." }),
      at(8, 8),
    );
    assert.equal(game.boards[8], DRAW);
    assert.equal(game.outcome, DRAW);
    assert.deepEqual(legalMoves(game), []);
  });
});
