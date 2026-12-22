"use client";

import { useMemo, useState } from "react";
import { cardMove } from "@/lib/game/cards";
import { legalCardMoves, type GameState } from "@/lib/game/rules";

/** Picking a card from the hand, aiming it at the board, and playing it. */
export function useCardPlay(
  game: GameState,
  canPlay: boolean,
  onPlay: (move: number) => void,
) {
  // Remembers the position it belongs to, so any change to the game drops it.
  const [pick, setPick] = useState<{ game: GameState; slot: number; aim: number | null } | null>(null);
  const current = canPlay && pick?.game === game ? pick : null;
  const card = current ? (game.cards?.deck[current.slot] ?? null) : null;

  const targets = useMemo(
    () => new Set(card ? legalCardMoves(game, card).map((move) => move % 100) : []),
    [game, card],
  );

  return {
    slot: current?.slot ?? null,
    card,
    /** The target picked but not yet confirmed. */
    aim: current?.aim ?? null,
    /** Targets where the card would do something. */
    targets,
    select: (slot: number) =>
      setPick(current?.slot === slot ? null : { game, slot, aim: null }),
    cancel: () => setPick(null),
    aimAt: (target: number) => {
      if (current && targets.has(target)) setPick({ ...current, aim: target });
    },
    play: (target: number) => {
      if (!card || !targets.has(target)) return;
      setPick(null);
      onPlay(cardMove(card, target));
    },
  };
}

export type CardPlay = ReturnType<typeof useCardPlay>;
