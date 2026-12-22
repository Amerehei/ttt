import type { Difficulty } from "./engine";
import { EMPTY, NEW_GAME, X, isLegal, play, type GameState, type Player } from "./rules";

export type Settings = {
  /**
   * "friend" is two people sharing this device. "online" only offers to create
   * an online match, which then runs on its own page.
   */
  mode: "computer" | "friend" | "online";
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
  | { type: "new-game" }
  | { type: "leave-page" }
  | { type: "settings"; settings: Partial<Settings> };

export const NEW_SESSION: Session = {
  settings: { mode: "computer", difficulty: "medium", human: X },
  game: NEW_GAME,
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
      // A fresh object, so late answers about the previous game can't match.
      return { settings, game: { ...NEW_GAME }, history: [] };

    case "leave-page":
      // Next keeps this page's state while it's hidden. Coming back from an
      // online match should show a game to play, not the online option again.
      return settings.mode === "online"
        ? sessionReducer(session, { type: "settings", settings: { mode: "computer" } })
        : session;

    case "settings": {
      const next = { ...settings, ...action.settings };
      // Difficulty can change mid-game; switching mode or side starts over.
      const restart = next.mode !== settings.mode || next.human !== settings.human;
      return restart
        ? { settings: next, game: { ...NEW_GAME }, history: [] }
        : { ...session, settings: next };
    }
  }
}
