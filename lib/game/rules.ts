import {
  HAND_SIZE, TARGETS, TARGET_COUNT, applyCard, cardMove, isCardMove, parseCardMove,
  type Card, type Deck,
} from "./cards";

/** X is 1 and O is -1, so the opponent is always `-player`. */
export type Player = 1 | -1;
export const X: Player = 1;
export const O: Player = -1;
export const EMPTY = 0;
export const DRAW = 2;
export type Outcome = Player | typeof EMPTY | typeof DRAW;

/** The power cards in a game. Hands hold slots of the deck, not cards. */
export type CardState = {
  readonly deck: Deck;
  /** Who was dealt each slot so far, in deck order. */
  readonly dealt: readonly Player[];
  readonly hands: { readonly x: readonly number[]; readonly o: readonly number[] };
  /** Whether the player to move has already played a card this turn. */
  readonly used: boolean;
  /** The latest card played. `id` counts the cards played so far. */
  readonly last: { id: number; card: Card; target: number; by: Player } | null;
};

export type GameState = {
  /** 81 cells, indexed board * 9 + cell. Never mutated after creation. */
  readonly cells: Int8Array;
  /** An Outcome for each local board; EMPTY means still open. */
  readonly boards: Int8Array;
  /** The local board that must be played, or -1 for any open board. */
  readonly next: number;
  readonly turn: Player;
  /** The cell marked last, or -1 if a card has been played since. */
  readonly lastMove: number;
  readonly outcome: Outcome;
  /** Null in a classic game. */
  readonly cards: CardState | null;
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
  cards: null,
};

/** A new game: with power cards if there's a deck, classic if it's null. */
export function newGame(deck: Deck | null): GameState {
  if (!deck) return { ...NEW_GAME };
  const dealt = Array.from({ length: HAND_SIZE * 2 }, (_, i) => (i % 2 === 0 ? X : O));
  const slots = (player: Player) => dealt.flatMap((p, slot) => (p === player ? [slot] : []));
  return {
    ...NEW_GAME,
    cards: { deck, dealt, hands: { x: slots(X), o: slots(O) }, used: false, last: null },
  };
}

/** Result of any 3x3 grid. A drawn local board counts as filled, owned by nobody. */
export function gridOutcome(grid: ArrayLike<number>): Outcome {
  const line = winningLine(grid);
  if (line) return grid[line[0]] as Player;
  for (let i = 0; i < 9; i++) if (grid[i] === EMPTY) return EMPTY;
  return DRAW;
}

/** A completed line, of `player` if given. */
export function winningLine(grid: ArrayLike<number>, player?: number) {
  return LINES.find(([a, b, c]) => {
    const v = grid[a];
    return (
      v !== EMPTY && v !== DRAW && v === grid[b] && v === grid[c] &&
      (player === undefined || v === player)
    );
  });
}

/** Like gridOutcome, but cards can give both players a line; `first` decides. */
function contestedOutcome(grid: ArrayLike<number>, first: number): Outcome {
  return winningLine(grid, first) ? (first as Player) : gridOutcome(grid);
}

export function isBoardPlayable(game: GameState, board: number): boolean {
  return (
    game.outcome === EMPTY &&
    game.boards[board] === EMPTY &&
    (game.next === -1 || game.next === board)
  );
}

/** Whether the player to move may make `move`, which can be a mark or a card. */
export function isLegal(game: GameState, move: number): boolean {
  if (isCardMove(move)) return isLegalCard(game, move);
  return (
    Number.isInteger(move) &&
    move >= 0 &&
    move < 81 &&
    game.cells[move] === EMPTY &&
    isBoardPlayable(game, Math.floor(move / 9))
  );
}

export const handOf = (cards: CardState, player: Player) =>
  player === X ? cards.hands.x : cards.hands.o;

/** The slot a card is played from. Unknown cards could be any card. */
function slotFor(cards: CardState, player: Player, card: Card): number | undefined {
  const hand = handOf(cards, player);
  return (
    hand.find((slot) => cards.deck[slot] === card) ??
    hand.find((slot) => cards.deck[slot] === null)
  );
}

function isLegalCard({ cells, boards, next, turn, outcome, cards }: GameState, move: number) {
  const played = parseCardMove(move);
  if (!cards || !played || cards.used || outcome !== EMPTY) return false;
  const { card, target } = played;
  if (target >= TARGET_COUNT[TARGETS[card]]) return false;
  if (slotFor(cards, turn, card) === undefined) return false;

  // A card has to do something.
  if (card === "portal") return next !== -1;
  if (card === "raccoon") {
    return cells[target] === -turn && boards[Math.floor(target / 9)] === EMPTY;
  }
  return applyCard(cells, card, target, turn).some((v, i) => v !== cells[i]);
}

/** The cells the player to move can mark. */
export function legalMoves(game: GameState): number[] {
  const moves: number[] = [];
  for (let m = 0; m < 81; m++) if (isLegal(game, m)) moves.push(m);
  return moves;
}

/** Every way the player to move can play `card`. */
export function legalCardMoves(game: GameState, card: Card): number[] {
  return Array.from({ length: TARGET_COUNT[TARGETS[card]] }, (_, target) =>
    cardMove(card, target),
  ).filter((move) => isLegal(game, move));
}

/** The state after playing `moves` from the start. */
export function replay(moves: readonly number[], deck: Deck | null = null): GameState {
  return moves.reduce(play, newGame(deck));
}

/** Returns the state after `move`. Throws if the move is illegal. */
export function play(game: GameState, move: number): GameState {
  if (!isLegal(game, move)) throw new Error(`Illegal move: ${move}`);
  if (isCardMove(move)) return playCard(game, move);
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
    cards: game.cards && { ...drawCards(game.cards, game.boards, boards), used: false },
  };
}

/** Playing a card doesn't end the turn: the same player still has to mark. */
function playCard(game: GameState, move: number): GameState {
  const { card, target } = parseCardMove(move)!;
  const { turn } = game;
  const held = game.cards!;
  const slot = slotFor(held, turn, card);
  const without = (hand: readonly number[]) => hand.filter((s) => s !== slot);

  const cells = applyCard(game.cells, card, target, turn);
  // Marks may have moved in and out of any board. If that leaves both players
  // with a line, the board stays with its owner, or goes to the card's player.
  const boards = game.boards.map((owner, b) =>
    contestedOutcome(
      cells.subarray(b * 9, b * 9 + 9),
      owner === X || owner === O ? owner : turn,
    ),
  );
  const cards: CardState = {
    ...held,
    hands: { x: without(held.hands.x), o: without(held.hands.o) },
    used: true,
    last: { id: (held.last?.id ?? 0) + 1, card, target, by: turn },
  };
  const stuck = game.next === -1 || boards[game.next] !== EMPTY;

  return {
    cells,
    boards,
    next: card === "portal" || stuck ? -1 : game.next,
    turn,
    lastMove: -1,
    outcome: contestedOutcome(boards, turn),
    cards: drawCards(cards, game.boards, boards),
  };
}

/** Whoever's opponent just won a local board draws a card, while any are left. */
function drawCards(cards: CardState, before: Int8Array, after: Int8Array): CardState {
  let { dealt, hands } = cards;
  after.forEach((owner, b) => {
    if ((owner !== X && owner !== O) || owner === before[b]) return;
    const slot = dealt.length;
    if (slot >= cards.deck.length) return;
    dealt = [...dealt, owner === X ? O : X];
    hands = owner === X ? { ...hands, o: [...hands.o, slot] } : { ...hands, x: [...hands.x, slot] };
  });
  return { ...cards, dealt, hands };
}

/** The deck as `player` may see it: only the cards they were dealt. */
export function visibleDeck({ deck, dealt }: CardState, player: Player): Deck {
  return deck.map((card, slot) => (dealt[slot] === player ? card : null));
}
