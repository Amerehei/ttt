import { useEffect, useRef } from "react";
import { DRAW, type Outcome, type Player } from "@/lib/game/rules";
import { Mark } from "./mark";

/** Leaves time to see the winning move and line first. */
const OPEN_DELAY_MS = 1300;

/** Mount when a game ends and unmount when the next one starts. */
export function ResultModal({
  outcome, title, onPlayAgain,
}: {
  outcome: Outcome;
  title: string;
  onPlayAgain: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => dialog.current?.showModal(), OPEN_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="result-title"
      className="result-modal m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-line bg-panel p-6 text-center text-fg"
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
        <button
          type="button"
          onClick={onPlayAgain}
          className="h-12 cursor-pointer rounded-lg bg-fg font-medium text-page transition-colors hover:bg-fg/85"
        >
          Play again
        </button>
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
