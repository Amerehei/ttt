import { memo } from "react";
import { EMPTY, X, type Player } from "@/lib/game/rules";
import { Mark } from "./mark";

type CellProps = {
  move: number;
  value: number;
  isLastMove: boolean;
  onPlay: (move: number) => void;
};

export const Cell = memo(function Cell({
  move, value, isLastMove, onPlay,
}: CellProps) {
  const content = value === EMPTY ? "empty" : value === X ? "X" : "O";
  return (
    // The local board's fieldset disables every cell when it's out of play.
    <button
      type="button"
      data-cell={move}
      onClick={() => onPlay(move)}
      disabled={value !== EMPTY}
      aria-label={`Cell ${(move % 9) + 1}, ${content}${isLastMove ? ", last move" : ""}`}
      className="relative aspect-square touch-manipulation bg-panel focus-visible:z-10 enabled:cursor-pointer enabled:hover:bg-page"
    >
      {isLastMove && (
        <span className={`absolute inset-0 ${value === X ? "bg-x/25" : "bg-o/25"}`} />
      )}
      {value !== EMPTY && (
        <span data-mark className="pop absolute inset-0 z-1 p-[8%]">
          <Mark player={value as Player} />
        </span>
      )}
    </button>
  );
});
