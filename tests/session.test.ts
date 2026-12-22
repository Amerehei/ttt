import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cardMove, type Card } from "../lib/game/cards";
import { EMPTY, O, X, legalMoves } from "../lib/game/rules";
import {
  NEW_SESSION as WITH_CARDS, isComputerTurn, sessionReducer, undoTarget,
  type Action, type Session, type Settings,
} from "../lib/game/session";

const DECK: Card[] = [
  "bomb", "raccoon", "crab", "portal", "anvil", "twister",
  "bomb", "raccoon", "crab", "portal", "anvil", "twister",
];

const run = (session: Session, ...actions: Action[]) =>
  actions.reduce(sessionReducer, session);
const change = (settings: Partial<Settings>): Action => ({ type: "settings", settings, deck: DECK });
const NEW_SESSION = run(WITH_CARDS, change({ cards: false }));
const human = (move: number): Action => ({ type: "human-move", move });
const computer = (session: Session): Session =>
  run(session, { type: "computer-move", move: legalMoves(session.game)[0], game: session.game });

const FRIEND = run(NEW_SESSION, change({ mode: "friend" }));
const AS_O = run(NEW_SESSION, change({ human: O }));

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
    for (const action of [{ type: "undo" }, { type: "new-game", deck: DECK }] as const) {
      const session = run(waiting, action);
      assert.equal(run(session, stale), session);
    }
    // The same opening position, but a different game.
    const restarted = run(AS_O, { type: "new-game", deck: DECK });
    assert.equal(
      run(restarted, { type: "computer-move", move: 0, game: AS_O.game }),
      restarted,
    );
  });
});

describe("settings", () => {
  it("keeps the game when only the difficulty changes", () => {
    const session = run(NEW_SESSION, human(40));
    const changed = run(session, change({ difficulty: "expert" }));
    assert.equal(changed.game, session.game);
    assert.equal(changed.settings.difficulty, "expert");
  });

  it("returns from an online match to a normal game, and keeps other games", () => {
    const online = run(NEW_SESSION, change({ mode: "online" }));
    assert.equal(run(online, { type: "leave-page" }).settings.mode, "computer");
    const friend = run(FRIEND, human(40));
    assert.equal(run(friend, { type: "leave-page" }), friend);
  });

  it("starts over when the mode or side changes", () => {
    const session = run(NEW_SESSION, human(40), change({ human: O }));
    assert.equal(session.game.lastMove, -1);
    assert.equal(session.game.turn, X);
    assert.equal(session.game.outcome, EMPTY);
  });
});

describe("power cards", () => {
  const dealt = run(WITH_CARDS, { type: "deal", deck: DECK });

  it("are dealt once, when the page starts", () => {
    assert.equal(WITH_CARDS.game.cards, null);
    assert.equal(dealt.game.cards?.deck, DECK);
    assert.equal(run(dealt, { type: "deal", deck: DECK }), dealt);
    assert.equal(run(NEW_SESSION, { type: "deal", deck: DECK }), NEW_SESSION);
  });

  it("start over when switched on or off", () => {
    const off = run(dealt, human(40), change({ cards: false }));
    assert.equal(off.game.cards, null);
    assert.equal(off.history.length, 0);
    assert.ok(run(off, change({ cards: true })).game.cards);
  });

  it("can be taken back before marking", () => {
    const round = computer(run(dealt, human(40)));
    const played = run(round, human(cardMove("bomb", 4)));
    assert.equal(isComputerTurn(played), false);
    assert.equal(run(played, { type: "undo" }).game, round.game);
  });

  it("let the computer play a card and then its mark", () => {
    const waiting = run(dealt, human(40));
    const move = cardMove("raccoon", 40);
    const played = run(waiting, { type: "computer-move", move, game: waiting.game });
    assert.equal(played.game.cards?.last?.card, "raccoon");
    assert.equal(isComputerTurn(played), true);
    assert.equal(isComputerTurn(computer(played)), false);
  });
});
