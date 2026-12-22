import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CARDS, DECK_SIZE, affectedCells, cardMove, createDeck, parseCardMove, targetAt,
  type Card,
} from "../lib/game/cards";
import { chooseAction, type Difficulty } from "../lib/game/engine";
import {
  DRAW, EMPTY, O, X, gridOutcome, isLegal, legalCardMoves, legalMoves, newGame, play,
  replay, visibleDeck, winningLine, type GameState,
} from "../lib/game/rules";

/** X is dealt slots 0, 2, 4 and O slots 1, 3, 5. */
const deckOf = (x: Card[], o: Card[], rest: Card[] = []) => [
  x[0], o[0], x[1], o[1], x[2], o[2], ...rest,
];
const ALL_X: [Card[], Card[]] = [["bomb", "crab", "anvil"], ["twister", "raccoon", "portal"]];

/** A position from rows of the whole 9x9 grid. */
function position(rows: string[], deck: Card[], rest: Partial<GameState> = {}): GameState {
  const cells = new Int8Array(81);
  rows.forEach((row, r) =>
    [...row].forEach((mark, c) => {
      const cell = (Math.floor(r / 3) * 3 + Math.floor(c / 3)) * 9 + (r % 3) * 3 + (c % 3);
      cells[cell] = mark === "X" ? X : mark === "O" ? O : EMPTY;
    }),
  );
  const boards = Int8Array.from({ length: 9 }, (_, b) => gridOutcome(cells.subarray(b * 9, b * 9 + 9)));
  return { ...newGame(deck), cells, boards, ...rest };
}

function rowsOf(game: GameState): string[] {
  return Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => {
      const v = game.cells[(Math.floor(r / 3) * 3 + Math.floor(c / 3)) * 9 + (r % 3) * 3 + (c % 3)];
      return v === X ? "X" : v === O ? "O" : ".";
    }).join(""),
  );
}

describe("the deck", () => {
  it("holds two of each card, shuffled", () => {
    const deck = createDeck();
    assert.equal(deck.length, DECK_SIZE);
    for (const card of CARDS) assert.equal(deck.filter((c) => c === card).length, 2);
    const orders = new Set(Array.from({ length: 20 }, () => createDeck().join()));
    assert.ok(orders.size > 1);
  });

  it("deals three cards each", () => {
    const { cards } = newGame(createDeck());
    assert.deepEqual(cards?.hands, { x: [0, 2, 4], o: [1, 3, 5] });
  });

  it("numbers cards so they can be saved", () => {
    for (const card of CARDS) {
      assert.deepEqual(parseCardMove(cardMove(card, 7)), { card, target: 7 });
    }
    assert.equal(cardMove("bomb", 0), 100);
    assert.equal(cardMove("portal", 0), 600);
    for (const move of [0, 80, 99, 700, 100.5, NaN]) assert.equal(parseCardMove(move), null);
  });
});

describe("each card", () => {
  it("bomb clears a won board and reopens it", () => {
    const game = position(["XXX......", ".OO......"], deckOf(...ALL_X));
    assert.equal(game.boards[0], X);
    const after = play(game, cardMove("bomb", 0));
    assert.equal(after.boards[0], EMPTY);
    assert.deepEqual(rowsOf(after).slice(0, 2), [".........", "........."]);
  });

  it("crab slides a whole row right, around the edge", () => {
    const after = play(position(["XO......O"], deckOf(...ALL_X)), cardMove("crab", 0));
    assert.equal(rowsOf(after)[0], "OXO......");
  });

  it("anvil pushes a whole column down, around the edge", () => {
    const after = play(
      position(["X", "O", "", "", "", "", "", "", "O"], deckOf(...ALL_X)),
      cardMove("anvil", 0),
    );
    assert.equal(rowsOf(after).map((row) => row[0]).join(""), "OXO......");
  });

  it("twister turns the outer cells clockwise and leaves the center", () => {
    const game = position(["XO.", ".X.", "O.."], deckOf(["twister", "crab", "bomb"], ALL_X[1]));
    const after = play(game, cardMove("twister", 0));
    assert.deepEqual(rowsOf(after).slice(0, 3).map((r) => r.slice(0, 3)), [".XO", "OX.", "..."]);
  });

  it("raccoon turns an enemy mark in an open board", () => {
    const deck = deckOf(["raccoon", "crab", "bomb"], ALL_X[1]);
    const game = position(["XXO...OOO"], deck);
    const after = play(game, cardMove("raccoon", 2));
    assert.equal(after.boards[0], X);
    assert.equal(isLegal(game, cardMove("raccoon", 0)), false, "own mark");
    assert.equal(isLegal(game, cardMove("raccoon", 3)), false, "empty cell");
    assert.equal(isLegal(game, cardMove("raccoon", 18)), false, "won board");
  });

  it("portal lifts the forced board for this turn only", () => {
    const deck = deckOf(["portal", "crab", "bomb"], ALL_X[1]);
    const forced = position([], deck, { next: 4 });
    const after = play(forced, cardMove("portal", 0));
    assert.equal(after.next, -1);
    assert.equal(play(after, 0).next, 0);
    assert.equal(isLegal({ ...forced, next: -1 }, cardMove("portal", 0)), false, "already free");
  });

  it("aims at the cells it affects", () => {
    for (const card of CARDS) {
      for (let cell = 0; cell < 81; cell++) {
        const cells = affectedCells(card, targetAt(card, cell));
        const center = card === "twister" && cell % 9 === 4;
        assert.equal(cells.includes(cell), card !== "portal" && !center);
      }
    }
  });
});

describe("playing cards", () => {
  const deck = deckOf(...ALL_X, ["portal", "bomb"]);

  it("keeps the turn, and allows one card per turn", () => {
    const game = play(replay([40, 36], deck), cardMove("bomb", 4));
    assert.equal(game.turn, X);
    assert.equal(game.next, 0, "still forced");
    assert.equal(isLegal(game, cardMove("crab", 3)), false);
    const next = play(game, 0);
    assert.equal(next.turn, O);
    assert.equal(next.cards?.used, false);
    assert.equal(next.cards?.hands.x.length, 2);
  });

  it("needs the card in hand and a real effect", () => {
    const game = replay([40, 36], deck);
    assert.equal(isLegal(game, cardMove("twister", 4)), false, "opponent's card");
    assert.equal(isLegal(game, cardMove("bomb", 8)), false, "empty board");
    assert.equal(isLegal(game, cardMove("bomb", 9)), false, "no such board");
    assert.equal(isLegal(replay([40, 36]), cardMove("bomb", 4)), false, "classic game");
  });

  it("frees the player when the forced board gets closed", () => {
    const rows = ["XX.......", "...X.....", "........."];
    const game = position(rows, deckOf(["crab", "bomb", "anvil"], ALL_X[1]), { next: 0 });
    const won = position(["XX......X"], deckOf(...ALL_X), { next: 0 });
    assert.equal(play(game, cardMove("crab", 1)).next, 0);
    const after = play(won, cardMove("crab", 0));
    assert.equal(after.boards[0], X);
    assert.equal(after.next, -1);
  });

  it("leaves a board that both players complete with its owner", () => {
    const game = position(["OOO", "XX......X"], deckOf(...ALL_X));
    assert.equal(game.boards[0], O);
    const after = play(game, cardMove("crab", 1));
    assert.equal(rowsOf(after)[1], "XXX......");
    assert.equal(after.boards[0], O);
  });

  it("gives an open board that both players complete to the card's player", () => {
    const rows = ["X.O", ".O......X", "X.O"];
    const deck = deckOf(["crab", "bomb", "anvil"], ["crab", "raccoon", "portal"]);
    for (const turn of [X, O] as const) {
      const game = position(rows, deck, { turn });
      assert.equal(game.boards[0], EMPTY);
      const after = play(game, cardMove("crab", 1));
      assert.equal(rowsOf(after)[1].slice(0, 3), "X.O");
      assert.equal(after.boards[0], turn);
    }
  });

  it("can win the game", () => {
    const rows = ["XXXXXXXXO"];
    const game = position(rows, deckOf(["raccoon", "crab", "bomb"], ALL_X[1]));
    assert.equal(game.outcome, EMPTY);
    const after = play(game, cardMove("raccoon", 20));
    assert.equal(after.outcome, X);
    assert.deepEqual(winningLine(after.boards, X), [0, 1, 2]);
    assert.deepEqual(legalMoves(after), []);
  });

  it("draws a card when the opponent wins a board, until the deck is empty", () => {
    const game = position(["XX.XX.XX."], deckOf(...ALL_X, ["portal"]));
    const one = play(game, 2);
    assert.deepEqual(one.cards?.hands, { x: [0, 2, 4], o: [1, 3, 5, 6] });
    const two = play({ ...one, turn: X, next: -1 }, 11);
    assert.equal(two.cards?.hands.o.length, 4);
  });
});

describe("hidden hands", () => {
  it("replay the same for a player who can't see the other's cards", () => {
    for (let round = 0; round < 60; round++) {
      const deck = createDeck();
      let game = newGame(deck);
      const moves: number[] = [];
      while (game.outcome === EMPTY) {
        const marks = legalMoves(game);
        const cards = CARDS.flatMap((card) => legalCardMoves(game, card));
        assert.ok(marks.length > 0, "a running game always has a cell to mark");
        const from = cards.length && Math.random() < 0.4 ? cards : marks;
        const move = from[Math.floor(Math.random() * from.length)];
        game = play(game, move);
        moves.push(move);
        assert.ok(moves.length < 500, "games end");

        for (const player of [X, O]) {
          const seen = visibleDeck(game.cards!, player);
          const view = replay(moves, seen);
          assert.deepEqual(view.cells, game.cells);
          assert.equal(view.outcome, game.outcome);
          const side = player === X ? "x" : "o";
          const names = (g: GameState) => g.cards!.hands[side].map((slot) => deck[slot]).sort();
          assert.deepEqual(names(view), names(game));
          assert.ok(seen.every((card, slot) => !card || game.cards!.dealt[slot] === player));
        }
      }
      assert.ok([X, O, DRAW].includes(game.outcome as typeof X));
    }
  });
});

describe("the computer with cards", () => {
  const levels: Difficulty[] = ["easy", "medium", "hard", "expert"];

  it("finishes whole games legally", () => {
    for (const level of levels) {
      let game = newGame(createDeck());
      let cards = 0;
      while (game.outcome === EMPTY) {
        const move = chooseAction(game, level, 8);
        assert.ok(isLegal(game, move), `${level}: ${move}`);
        if (move >= 100) cards++;
        game = play(game, move);
      }
      assert.ok(cards <= DECK_SIZE);
    }
  });

  it("uses a card to win on the spot", () => {
    const deck = deckOf(["raccoon", "crab", "bomb"], ALL_X[1]);
    // Forced into the bottom right board, so no mark wins this turn.
    const game = position(["XXXXXXXXO"], deck, { next: 8 });
    for (const level of ["medium", "hard", "expert"] as const) {
      assert.equal(play(game, chooseAction(game, level)).outcome, X, level);
    }
  });

  it("doesn't waste cards on a quiet board", () => {
    assert.ok(chooseAction(replay([40, 36], createDeck()), "expert", 200) < 100);
  });

  it("doesn't look at the opponent's hand", () => {
    const deck = createDeck();
    const game = replay([40], deck);
    const hidden = { ...game, cards: { ...game.cards!, deck: visibleDeck(game.cards!, O) } };
    assert.ok(isLegal(game, chooseAction(hidden, "hard", 50)));
  });
});
