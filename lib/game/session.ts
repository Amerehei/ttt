import type { Difficulty } from "./engine";
import type { Deck } from "./cards";
import { EMPTY, X, isLegal, newGame, play, type GameState, type Player } from "./rules";

export type Settings = {
  /** "friend" is two people sharing this device. */
  mode: "computer" | "friend";
  /** Play with power cards. */
  cards: boolean;
  difficulty: Difficulty;
  /** The human's side in computer mode. */
  human: Player;
};

export type Session = {
  settings: Settings;
  game: GameState;
  /** Every earlier state of this game, oldest first. */
  history: readonly GameState[];
};

export type Action =
  | { type: "human-move"; move: number }
  /** `game` is the position the computer was asked about. */
  | { type: "computer-move"; move: number; game: GameState }
  | { type: "undo" }
  /** `deck` is freshly shuffled; it's only used if the game has cards. */
  | { type: "new-game"; settings: Settings; deck: Deck }
  /** Deals the first cards, once the page is running in a browser. */
  | { type: "deal"; deck: Deck };

export const NEW_SESSION: Session = {
  settings: { mode: "computer", cards: true, difficulty: "medium", human: X },
  // Without cards until "deal": shuffling while prerendering would give every
  // visitor the same deck.
  game: newGame(null),
  history: [],
};

export function isComputerTurn({ settings, game }: Session): boolean {
  return (
    settings.mode === "computer" &&
    game.outcome === EMPTY &&
    game.turn !== settings.human
  );
}

/** Index in `history` that Undo returns to, or -1 if there's nothing to undo. */
export function undoTarget({ settings, history }: Session): number {
  return settings.mode === "friend"
    ? history.length - 1
    : history.findLastIndex((past) => past.turn === settings.human);
}

export function sessionReducer(session: Session, action: Action): Session {
  const { settings, game, history } = session;
  switch (action.type) {
    case "human-move":
      if (isComputerTurn(session) || !isLegal(game, action.move)) return session;
      return { settings, game: play(game, action.move), history: [...history, game] };

    case "computer-move":
      // Drop answers about a position that Undo or New game has replaced.
      if (action.game !== game || !isComputerTurn(session)) return session;
      return { settings, game: play(game, action.move), history: [...history, game] };

    case "undo": {
      const target = undoTarget(session);
      if (target === -1) return session;
      return { settings, game: history[target], history: history.slice(0, target) };
    }

    case "new-game":
      return start(action.settings, action.deck);

    case "deal":
      return settings.cards && !game.cards ? start(settings, action.deck) : session;
  }
}

/** Always a new game object, so late answers about the last game can't match. */
function start(settings: Settings, deck: Deck | null): Session {
  return { settings, game: newGame(settings.cards ? deck : null), history: [] };
}
