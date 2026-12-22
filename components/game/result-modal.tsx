import { useEffect, useRef, type ReactNode } from "react";
import { DRAW, type Outcome, type Player } from "@/lib/game/rules";
import { CARD_SHOW_MS } from "@/components/cards/card-effects";
import { Mark } from "./mark";

/** Leaves time to see the winning move and line first. */
const OPEN_DELAY_MS = 1300;

/** Mount when a game ends and unmount when the next one starts. */
export function ResultModal({
  outcome, title, afterCard = false, children,
}: {
  outcome: Outcome;
  title: string;
  /** A card ended the game, which takes longer to show. */
  afterCard?: boolean;
  /** The button that starts another game. */
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    const timer = setTimeout(() => {
      // Don't cover the new game options if they've been opened meanwhile.
      if (!document.querySelector("dialog[open]")) element?.showModal();
    }, OPEN_DELAY_MS + (afterCard ? CARD_SHOW_MS : 0));
    return () => {
      clearTimeout(timer);
      // Next keeps pages you leave, hidden. An open modal would still block
      // the page you went to.
      element?.close();
    };
  }, [afterCard]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="result-title"
      className="modal m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-line bg-panel p-6 text-center text-fg"
    >
      {outcome !== DRAW && (
        <div className="mx-auto size-24">
          <Mark player={outcome as Player} />
        </div>
      )}
      <h2 id="result-title" className="font-display text-4xl font-extrabold tracking-tight">
        {title}
      </h2>
      <div className="mt-6 grid gap-3">
        {children}
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="h-12 cursor-pointer rounded-lg border border-line font-medium transition-colors hover:border-muted"
        >
          View board
        </button>
      </div>
    </dialog>
  );
}
