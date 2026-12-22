import { memo } from "react";
import { DRAW, EMPTY, X, type Player } from "@/lib/game/rules";
import { BOARD_NAMES } from "./board-names";
import { Cell } from "./cell";
import { Mark } from "./mark";

type LocalBoardProps = {
  board: number;
  /** All 81 cells; only this board's nine matter here. */
  cells: Int8Array;
  outcome: number;
  /** The next move may be played here. */
  active: boolean;
  /** Active, and it's a human's turn. */
  playable: boolean;
  /** Out of play for this move, so shown dimmed. */
  dimmed: boolean;
  /** Part of the line that won the game. */
  winning: boolean;
  /** The last cell played, if it was in this board, or -1. */
  lastMove: number;
  onPlay: (move: number) => void;
};

export const LocalBoard = memo(function LocalBoard({
  board, cells, outcome, active, playable, dimmed, winning, lastMove, onPlay,
}: LocalBoardProps) {
  const status =
    outcome === EMPTY
      ? active ? ", in play" : ""
      : outcome === DRAW ? ", drawn" : `, won by ${outcome === X ? "X" : "O"}`;

  return (
    <fieldset
      data-board={board}
      disabled={!playable}
      aria-label={`${BOARD_NAMES[board]} board${status}`}
      className={`relative min-w-0 rounded-lg border border-line bg-panel p-1 sm:p-2 ${
        active ? "active-board" : ""
      } ${winning ? "winning-board" : ""}`}
    >
      <div
        className={`grid grid-cols-3 gap-px bg-line transition-opacity duration-200 ${
          outcome !== EMPTY ? "opacity-25" : dimmed ? "opacity-50" : ""
        }`}
      >
        {Array.from({ length: 9 }, (_, cell) => {
          const move = board * 9 + cell;
          return (
            <Cell
              key={cell}
              move={move}
              value={cells[move]}
              isLastMove={lastMove === move}
              onPlay={onPlay}
            />
          );
        })}
      </div>
      {outcome !== EMPTY && (
        <div className="board-won pointer-events-none absolute inset-0 grid place-items-center">
          {outcome === DRAW ? (
            <span className="font-display text-xl font-bold text-muted sm:text-3xl">Draw</span>
          ) : (
            <Mark player={outcome as Player} />
          )}
        </div>
      )}
    </fieldset>
  );
}, sameBoard);

/** `cells` is a new array every move, so compare only this board's part. */
function sameBoard(prev: LocalBoardProps, next: LocalBoardProps): boolean {
  if (
    prev.outcome !== next.outcome ||
    prev.active !== next.active ||
    prev.playable !== next.playable ||
    prev.dimmed !== next.dimmed ||
    prev.winning !== next.winning ||
    prev.lastMove !== next.lastMove ||
    prev.onPlay !== next.onPlay
  ) {
    return false;
  }
  const start = next.board * 9;
  for (let i = start; i < start + 9; i++) {
    if (prev.cells[i] !== next.cells[i]) return false;
  }
  return true;
}
