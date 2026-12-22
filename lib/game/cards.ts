/**
 * Power cards: what's in the deck and what each card does to the 81 cells.
 * Who may play what, and when, is in rules.ts.
 */
export const CARDS = ["bomb", "crab", "anvil", "twister", "raccoon", "portal"] as const;
export type Card = (typeof CARDS)[number];

/** Two of each. Slots 0-5 are dealt in turn, X first; the rest are drawn. */
export const DECK_SIZE = CARDS.length * 2;
export const HAND_SIZE = 3;

/** A card is null where the viewer isn't allowed to know it. */
export type Deck = readonly (Card | null)[];

export function createDeck(): Card[] {
  const deck: Card[] = [...CARDS, ...CARDS];
  for (let i = deck.length - 1; i > 0; i--) {
    const [random] = crypto.getRandomValues(new Uint32Array(1));
    const j = random % (i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/*
 * A turn is stored as numbers: 0-80 marks a cell, and a card is
 * 100 * (its place in CARDS + 1) + target. The order of CARDS is therefore part
 * of saved matches: only ever add to the end.
 */
export const isCardMove = (move: number) => move >= 100;

export const cardMove = (card: Card, target: number) =>
  100 * (CARDS.indexOf(card) + 1) + target;

export function parseCardMove(move: number): { card: Card; target: number } | null {
  const card = CARDS[Math.floor(move / 100) - 1];
  return Number.isInteger(move) && card ? { card, target: move % 100 } : null;
}

/** What a card is aimed at. Rows and columns run across the whole 9x9 grid. */
export const TARGETS: Record<Card, "board" | "row" | "column" | "cell" | "none"> = {
  bomb: "board",
  crab: "row",
  anvil: "column",
  twister: "board",
  raccoon: "cell",
  portal: "none",
};

export const TARGET_COUNT = { board: 9, row: 9, column: 9, cell: 81, none: 1 };

const NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
export const rowOf = (cell: number) => Math.floor(cell / 27) * 3 + Math.floor((cell % 9) / 3);
export const columnOf = (cell: number) => (Math.floor(cell / 9) % 3) * 3 + (cell % 3);
const cellAt = (row: number, column: number) =>
  (Math.floor(row / 3) * 3 + Math.floor(column / 3)) * 9 + (row % 3) * 3 + (column % 3);

/** The outer cells of a board, clockwise. */
const RING = [0, 1, 2, 5, 8, 7, 6, 3];

/** The target that `cell` belongs to, for aiming a card. */
export function targetAt(card: Card, cell: number): number {
  switch (TARGETS[card]) {
    case "board": return Math.floor(cell / 9);
    case "row": return rowOf(cell);
    case "column": return columnOf(cell);
    case "cell": return cell;
    case "none": return 0;
  }
}

/** The cells a card touches. Cards that move marks list them in travel order. */
export function affectedCells(card: Card, target: number): number[] {
  switch (card) {
    case "bomb": return NINE.map((c) => target * 9 + c);
    case "crab": return NINE.map((column) => cellAt(target, column));
    case "anvil": return NINE.map((row) => cellAt(row, target));
    case "twister": return RING.map((c) => target * 9 + c);
    case "raccoon": return [target];
    case "portal": return [];
  }
}

/** The cells after playing a card, as a copy. */
export function applyCard(cells: Int8Array, card: Card, target: number, player: number): Int8Array {
  const next = cells.slice();
  const path = affectedCells(card, target);
  switch (card) {
    case "bomb":
      path.forEach((cell) => (next[cell] = 0));
      break;
    case "raccoon":
      next[target] = player;
      break;
    case "crab":
    case "anvil":
    case "twister":
      path.forEach((cell, i) => (next[path[(i + 1) % path.length]] = cells[cell]));
      break;
  }
  return next;
}
