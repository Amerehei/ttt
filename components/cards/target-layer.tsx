import { TARGETS, columnOf, rowOf, targetAt, type Card } from "@/lib/game/cards";
import { BOARD_NAMES } from "@/components/game/board-names";
import type { CardPlay } from "./use-card-play";

const NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8];

function targetName(card: Card, cell: number): string {
  switch (TARGETS[card]) {
    case "board": return `${BOARD_NAMES[Math.floor(cell / 9)]} board`;
    case "row": return `Row ${rowOf(cell) + 1}`;
    case "column": return `Column ${columnOf(cell) + 1}`;
    default: return `${BOARD_NAMES[Math.floor(cell / 9)]} board, cell ${(cell % 9) + 1}`;
  }
}

/**
 * Covers the board while a card is being aimed. A mouse aims by hovering and
 * plays with one click; touch and keyboard aim first, then play on a second
 * press. Its spacing has to match Board and LocalBoard.
 */
export function TargetLayer({ card, play }: { card: Card; play: CardPlay }) {
  const seen = new Set<number>();
  return (
    <div className="absolute inset-0 z-20 grid grid-cols-3 gap-2 sm:gap-3">
      {NINE.map((board) => (
        <div key={board} className="rounded-lg border border-transparent p-1 sm:p-2">
          <div className="grid grid-cols-3 gap-px">
            {NINE.map((c) => {
              const cell = board * 9 + c;
              const target = targetAt(card, cell);
              const legal = play.targets.has(target);
              const aimed = play.aim === target;
              // One stop per target for the keyboard, not one per cell.
              const first = !seen.has(target);
              seen.add(target);
              return (
                <button
                  key={cell}
                  type="button"
                  disabled={!legal}
                  tabIndex={first ? 0 : -1}
                  aria-label={targetName(card, cell)}
                  aria-pressed={aimed}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") play.aimAt(target);
                  }}
                  onClick={() => (aimed ? play.play(target) : play.aimAt(target))}
                  className={`aspect-square touch-manipulation enabled:cursor-pointer ${
                    aimed ? "bg-fg/45" : legal ? "bg-fg/10" : "bg-page/60"
                  }`}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
