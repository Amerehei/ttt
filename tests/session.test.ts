import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMPTY, O, X, legalMoves } from "../lib/game/rules";
import {
  NEW_SESSION, isComputerTurn, sessionReducer, undoTarget,
  type Action, type Session,
} from "../lib/game/session";

const run = (session: Session, ...actions: Action[]) =>
  actions.reduce(sessionReducer, session);
const human = (move: number): Action => ({ type: "human-move", move });
const computer = (session: Session): Session =>
  run(session, { type: "computer-move", move: legalMoves(session.game)[0], game: session.game });

const FRIEND = run(NEW_SESSION, { type: "settings", settings: { mode: "friend" } });
const AS_O = run(NEW_SESSION, { type: "settings", settings: { human: O } });

describe("undo", () => {
  it("takes back one move with two players", () => {
    const one = run(FRIEND, human(40));
    const undone = run(one, human(36), { type: "undo" });
    assert.equal(undone.game, one.game);
  });

  it("goes back to the human's turn after the computer replied", () => {
    const start = NEW_SESSION;
    const session = run(computer(run(start, human(40))), { type: "undo" });
    assert.equal(session.game, start.game);
    assert.equal(session.history.length, 0);
  });

  it("takes back the human's move while the computer is thinking", () => {
    const afterRound = computer(run(NEW_SESSION, human(40)));
    const move = legalMoves(afterRound.game)[0];
    const session = run(afterRound, human(move), { type: "undo" });
    assert.equal(session.game, afterRound.game);
    assert.equal(isComputerTurn(session), false);
  });

  it("has nothing to undo after only the computer's opening move", () => {
    const session = computer(AS_O);
    assert.equal(undoTarget(session), -1);
    assert.equal(run(session, { type: "undo" }), session);
  });
});

describe("computer turns", () => {
  it("ignores the human while the computer is to move", () => {
    assert.equal(isComputerTurn(AS_O), true);
    assert.equal(run(AS_O, human(0)), AS_O);
  });

  it("ignores stale answers after undo and new game", () => {
    const waiting = run(NEW_SESSION, human(40));
    const stale: Action = { type: "computer-move", move: 36, game: waiting.game };
    for (const action of [{ type: "undo" }, { type: "new-game" }] as const) {
      const session = run(waiting, action);
      assert.equal(run(session, stale), session);
    }
    // The same opening position, but a different game.
    const restarted = run(AS_O, { type: "new-game" });
    assert.equal(
      run(restarted, { type: "computer-move", move: 0, game: AS_O.game }),
      restarted,
    );
  });
});

describe("settings", () => {
  it("keeps the game when only the difficulty changes", () => {
    const session = run(NEW_SESSION, human(40));
    const changed = run(session, { type: "settings", settings: { difficulty: "expert" } });
    assert.equal(changed.game, session.game);
    assert.equal(changed.settings.difficulty, "expert");
  });

  it("returns from an online match to a normal game, and keeps other games", () => {
    const online = run(NEW_SESSION, { type: "settings", settings: { mode: "online" } });
    assert.equal(run(online, { type: "leave-page" }).settings.mode, "computer");
    const friend = run(FRIEND, human(40));
    assert.equal(run(friend, { type: "leave-page" }), friend);
  });

  it("starts over when the mode or side changes", () => {
    const session = run(NEW_SESSION, human(40), { type: "settings", settings: { human: O } });
    assert.equal(session.game.lastMove, -1);
    assert.equal(session.game.turn, X);
    assert.equal(session.game.outcome, EMPTY);
  });
});
