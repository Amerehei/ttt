import { CardArt } from "@/components/cards/card-art";
import { CARD_INFO } from "@/components/cards/card-info";
import { CARDS } from "@/lib/game/cards";

export function HowToPlay({ cards }: { cards: boolean }) {
  return (
    <details className="rounded-lg border border-line bg-panel px-4">
      <summary className="cursor-pointer py-3 font-medium">How to play</summary>
      <ul className="grid list-disc gap-2 pb-4 pl-5 text-sm leading-relaxed text-muted">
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
        <div className="border-t border-line py-4 text-sm leading-relaxed text-muted">
          <h3 className="font-medium text-fg">Power cards</h3>
          <p className="mt-1">
            You start with three cards. On your turn you can play one, then place
            your mark. When your opponent wins a small board, you draw another.
          </p>
          <ul className="mt-3 grid gap-3">
            {CARDS.map((card) => (
              <li key={card} className="flex items-center gap-3">
                <CardArt card={card} className="w-14 shrink-0 rounded-md" />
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
    </details>
  );
}
