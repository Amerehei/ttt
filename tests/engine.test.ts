import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PRESETS, chooseMove, type Difficulty } from "../lib/game/engine";
import { EMPTY, NEW_GAME, O, X, isLegal, legalMoves, play, type GameState } from "../lib/game/rules";

const LEVELS: Difficulty[] = ["easy", "medium", "hard", "expert"];

/** X owns boards 0 and 1 and can win the game at board 2, cell 2 (move 20). */
function winInOne(turn: GameState["turn"]): GameState {
  const cells = new Int8Array(81);
  cells.set([X, X, X], 0);
  cells.set([X, X, X], 9);
  cells.set([X, X, EMPTY], 18);
  cells.set([O, O, EMPTY, EMPTY, O], 27);
  cells.set([O, EMPTY, O, EMPTY, O], 54);
  const boards = Int8Array.from([X, X, 0, 0, 0, 0, 0, 0, 0]);
  return { ...NEW_GAME, cells, boards, next: 2, turn };
}

describe("chooseMove", () => {
  it("plays only legal moves and leaves the state alone", () => {
    for (const level of LEVELS) {
      let game = NEW_GAME;
      while (game.outcome === EMPTY) {
        const before = game.cells.slice();
        const move = chooseMove(game, level, 5);
        assert.ok(isLegal(game, move));
        assert.deepEqual(game.cells, before);
        game = play(game, move);
      }
    }
  });

  it("takes a win and never hands one over", () => {
    for (const level of ["medium", "hard", "expert"] as const) {
      assert.equal(chooseMove(winInOne(X), level), 20, `${level} wins`);

      const threatened = { ...winInOne(O), next: -1 };
      const game = play(threatened, chooseMove(threatened, level));
      const xCanWin = legalMoves(game).some((m) => play(game, m).outcome === X);
      assert.equal(xCanWin, false, `${level} leaves no win`);
    }
  });

  it("stops at its time limit", () => {
    const start = performance.now();
    chooseMove(NEW_GAME, "expert");
    const elapsed = performance.now() - start;
    assert.ok(elapsed < PRESETS.expert.timeMs + 250, `took ${elapsed}ms`);

    const capped = performance.now();
    chooseMove(NEW_GAME, "expert", 100);
    assert.ok(performance.now() - capped < 250);
  });
});
