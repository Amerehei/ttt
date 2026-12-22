"use client";

import { useCallback, useEffect, useReducer } from "react";
import {
  NEW_SESSION, isComputerTurn, sessionReducer, undoTarget, type Settings,
} from "@/lib/game/session";
import { CARD_SHOW_MS } from "@/components/cards/card-effects";
import { createDeck } from "@/lib/game/cards";
import { requestMove } from "./ai-client";

/** Lets the human's move finish animating before the computer answers. */
const MIN_THINKING_MS = 550;
/** After its own card, long enough to see what the card did. */
const AFTER_CARD_MS = CARD_SHOW_MS + 200;

export function useGame() {
  const [session, dispatch] = useReducer(sessionReducer, NEW_SESSION);
  const { game, settings } = session;
  const thinking = isComputerTurn(session);

  useEffect(() => {
    if (!thinking) return;
    const startedAt = performance.now();
    const minimum = game.cards?.used ? AFTER_CARD_MS : MIN_THINKING_MS;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const cancel = requestMove({ game, difficulty: settings.difficulty }, (move) => {
      timer = setTimeout(
        () => dispatch({ type: "computer-move", move, game }),
        Math.max(0, minimum - (performance.now() - startedAt)),
      );
    });

    return () => {
      cancel();
      clearTimeout(timer);
    };
  }, [thinking, game, settings.difficulty]);

  useEffect(() => {
    dispatch({ type: "deal", deck: createDeck() });
    return () => dispatch({ type: "leave-page" });
  }, []);

  // Stable, so memoized cells don't re-render when the game changes.
  const playCell = useCallback(
    (move: number) => dispatch({ type: "human-move", move }),
    [],
  );

  return {
    game,
    settings,
    thinking,
    canUndo: undoTarget(session) !== -1,
    playCell,
    newGame: () => dispatch({ type: "new-game", deck: createDeck() }),
    undo: () => dispatch({ type: "undo" }),
    changeSettings: (changes: Partial<Settings>) =>
      dispatch({ type: "settings", settings: changes, deck: createDeck() }),
  };
}
