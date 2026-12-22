export function HowToPlay() {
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
    </details>
  );
}
