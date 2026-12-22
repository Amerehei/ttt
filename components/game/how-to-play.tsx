import { useEffect, useRef } from "react";
import { CardArt } from "@/components/cards/card-art";
import { CARD_INFO } from "@/components/cards/card-info";
import { CARDS } from "@/lib/game/cards";

/** A button that opens the rules. */
export function HowToPlay({ cards }: { cards: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    // Next keeps pages you leave, hidden. An open modal would still block the
    // page you went to.
    return () => element?.close();
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="h-12 cursor-pointer rounded-lg border border-line bg-panel font-medium transition-colors hover:border-muted"
      >
        How to play
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="how-to-play-title"
        className="modal m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overscroll-contain rounded-2xl border border-line bg-page px-5 text-fg sm:px-6"
      >
        <div className="sticky top-0 z-1 flex items-center justify-between gap-3 bg-page py-4">
          <h2 id="how-to-play-title" className="font-display text-2xl font-bold tracking-tight">
            How to play
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="h-10 cursor-pointer rounded-lg border border-line bg-panel px-4 text-sm font-medium transition-colors hover:border-muted"
          >
            Close
          </button>
        </div>
        <Rules cards={cards} />
      </dialog>
    </>
  );
}

function Rules({ cards }: { cards: boolean }) {
  return (
    <>
      <ul className="grid list-disc gap-2 pb-5 pl-5 text-sm leading-relaxed text-muted">
        <li>
          The cell you pick decides where your opponent plays next. Play a top
          right cell, and they must play in the top right board.
        </li>
        <li>If that board is already won or full, they can play in any open board.</li>
        <li>Get three in a row in a small board to win it.</li>
        <li>Win three small boards in a row to win the game.</li>
        <li>A full board with no winner is a draw and counts for nobody.</li>
      </ul>
      {cards && (
        <div className="border-t border-line py-5 text-sm leading-relaxed text-muted">
          <h3 className="font-medium text-fg">Power cards</h3>
          <p className="mt-1">
            You start with three cards. On your turn you can play one, then place
            your mark. When your opponent wins a small board, you draw another.
          </p>
          <ul className="mt-3 grid gap-3">
            {CARDS.map((card) => (
              <li key={card} className="flex items-center gap-3">
                <CardArt card={card} className="w-20 shrink-0 rounded-md" />
                <p>
                  <span className="font-medium text-fg">{CARD_INFO[card].name}.</span>{" "}
                  {CARD_INFO[card].text}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-3">
            If a card gives both players a line in one board, its owner keeps it.
            An open board goes to whoever played the card.
          </p>
        </div>
      )}
    </>
  );
}
