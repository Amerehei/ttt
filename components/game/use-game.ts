"use client";

import { useCallback, useEffect, useReducer } from "react";
import {
  NEW_SESSION, isComputerTurn, sessionReducer, undoTarget,
} from "@/lib/game/session";
import { requestMove } from "./ai-client";

/** Lets the human's move finish animating before the computer answers. */
const MIN_THINKING_MS = 550;

export function useGame() {
  const [session, dispatch] = useReducer(sessionReducer, NEW_SESSION);
  const { game, settings } = session;
  const thinking = isComputerTurn(session);

  useEffect(() => {
    if (!thinking) return;
    const startedAt = performance.now();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const cancel = requestMove({ game, difficulty: settings.difficulty }, (move) => {
      timer = setTimeout(
        () => dispatch({ type: "computer-move", move, game }),
        Math.max(0, MIN_THINKING_MS - (performance.now() - startedAt)),
      );
    });

    return () => {
      cancel();
      clearTimeout(timer);
    };
  }, [thinking, game, settings.difficulty]);

  useEffect(() => () => dispatch({ type: "leave-page" }), []);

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
    dispatch,
  };
}
