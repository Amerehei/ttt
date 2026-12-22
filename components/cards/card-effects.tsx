"use client";

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { affectedCells } from "@/lib/game/cards";
import { Mark } from "@/components/game/mark";
import { EMPTY, O, X, type CardState, type GameState, type Player } from "@/lib/game/rules";
import { CARD_INFO } from "./card-info";
import { CardFace } from "./card-face";

type PlayedCard = NonNullable<CardState["last"]>;

/** How long the played card is shown, and when its effect hits the board. */
export const CARD_SHOW_MS = 1700;
const HIT_MS = 900;

/** Shows each newly played card over the board and animates what it did. */
export function CardEffects({
  game, nameOf, board,
}: {
  game: GameState;
  nameOf: (player: Player) => string;
  board: RefObject<HTMLElement | null>;
}) {
  // Only react to a card played while watching: not to loading or undoing.
  const [seen, setSeen] = useState(game);
  const [shown, setShown] = useState<
    (PlayedCard & { playedBy: string; before: GameState }) | null
  >(null);
  if (game !== seen) {
    setSeen(game);
    const last = game.cards?.last ?? null;
    const lastId = last?.id ?? 0;
    const seenId = seen.cards?.last?.id ?? 0;
    if (last && lastId > seenId) {
      setShown({ ...last, playedBy: nameOf(last.by), before: seen });
    } else if (lastId < seenId) {
      setShown(null);
    }
  }

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), CARD_SHOW_MS);
    return () => clearTimeout(timer);
  }, [shown]);

  useLayoutEffect(() => {
    if (shown && board.current) animateEffect(board.current, shown);
  }, [shown, board]);

  return (
    <>
      <p role="status" className="sr-only">
        {shown && `${shown.playedBy} played ${CARD_INFO[shown.card].name}. ${CARD_INFO[shown.card].text}`}
      </p>
      {shown && (
        <div key={shown.id} aria-hidden className="pointer-events-none absolute inset-0 z-30">
          {shown.card === "bomb" && <Explosion target={shown.target} before={shown.before} />}
          <div className="absolute inset-0 grid place-items-center perspective-[60rem]">
            <div className="card-show w-40 sm:w-52">
              <p className="mx-auto mb-2 w-fit max-w-full truncate rounded-md bg-fg px-3 py-1 text-sm font-medium text-page">
                {shown.playedBy} played
              </p>
              <CardFace card={shown.card} showText />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Explosion({ target, before }: { target: number; before: GameState }) {
  const place = { gridColumn: (target % 3) + 1, gridRow: Math.floor(target / 3) + 1 };
  const owner = before.boards[target];
  return (
    <div className="grid size-full grid-cols-3 grid-rows-3 gap-2 sm:gap-3">
      {/* The board is already empty, so keep its old marks up until the blast. */}
      <div style={place} className="blown-up relative hidden p-1 motion-safe:block sm:p-2 [&_.mark]:animate-none!">
        <div className={`grid grid-cols-3 gap-px ${owner === EMPTY ? "" : "opacity-25"}`}>
          {Array.from(before.cells.subarray(target * 9, target * 9 + 9), (value, cell) => (
            <span key={cell} className="aspect-square p-[8%]">
              {value !== EMPTY && <Mark player={value as Player} />}
            </span>
          ))}
        </div>
        {(owner === X || owner === O) && (
          <span className="absolute inset-0"><Mark player={owner} /></span>
        )}
      </div>
      <svg viewBox="0 0 100 100" className="explosion size-full overflow-visible" style={place}>
        <path d="M50-8l13 28 26-17-7 30 31-1-24 23 24 19-32 4 9 30-28-16-12 26-14-26-27 16 9-30-32-4 24-19-24-23 31 1-7-30 26 17z" fill="#ff6f43" />
        <path d="M50 16l8 17 16-10-4 18 19 0-15 13 15 12-20 2 5 18-17-9-7 15-8-15-17 9 6-18-20-2 14-12-14-13 18 0-4-18 17 10z" fill="#ffd34d" />
      </svg>
    </div>
  );
}

/**
 * Animates the marks a card moved, from where they were. It uses the Web
 * Animations API because the cells have already re-rendered in their new state,
 * and doing it here keeps effects out of the memoized cells' props.
 */
function animateEffect(root: HTMLElement, { card, target }: PlayedCard) {
  if (!matchMedia("(prefers-reduced-motion: no-preference)").matches) return;

  if (card === "bomb") {
    root.querySelector(`[data-board="${target}"]`)?.animate(
      [0, -6, 6, -5, 5, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 420, delay: HIT_MS },
    );
    return;
  }

  const cells = affectedCells(card, target).map((cell) =>
    root.querySelector<HTMLElement>(`[data-cell="${cell}"]`),
  );
  const places = cells.map((cell) => cell?.getBoundingClientRect());

  cells.forEach((cell, i) => {
    const mark = cell?.querySelector<HTMLElement>("[data-mark]");
    const to = places[i];
    if (!mark || !to) return;
    // These marks moved here; they shouldn't also be drawn as if new.
    mark.getAnimations({ subtree: true }).forEach((animation) => animation.finish());

    let from: string;
    if (card === "raccoon") {
      from = "scale(0) rotate(-200deg)";
    } else {
      const previous = i > 0 ? places[i - 1] : places.at(-1);
      let dx = (previous?.left ?? to.left) - to.left;
      let dy = (previous?.top ?? to.top) - to.top;
      // The mark that wraps around comes in from just outside the edge.
      if (i === 0 && card === "crab") [dx, dy] = [-to.width, 0];
      if (i === 0 && card === "anvil") [dx, dy] = [0, -to.height];
      from = `translate(${dx}px, ${dy}px)`;
    }
    mark.animate([{ transform: from }, { transform: "none" }], {
      duration: 550,
      delay: HIT_MS,
      easing: "cubic-bezier(0.34, 1.4, 0.64, 1)",
      fill: "backwards",
    });
    // Until then, don't leave the wrapped mark waiting outside the board.
    if (i === 0 && (card === "crab" || card === "anvil")) {
      mark.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 250, delay: HIT_MS, fill: "backwards",
      });
    }
  });
}
