import type { CSSProperties } from "react";
import { EMPTY, X, isBoardPlayable, winningLine, type GameState } from "@/lib/game/rules";
import { BOARD_NAMES } from "./board-names";
import { LocalBoard } from "./local-board";

/** The full 3x3 grid of local boards. Keep `onPlay` stable between renders. */
export function Board({
  game, canPlay, idle = false, onPlay,
}: {
  game: GameState;
  /** Whether the person at this screen may move now. */
  canPlay: boolean;
  /** The game hasn't started, so no board is highlighted. */
  idle?: boolean;
  onPlay: (move: number) => void;
}) {
  const over = game.outcome !== EMPTY;
  const line = winningLine(game.boards);

  return (
    <div
      style={{ "--turn": `var(--${game.turn === X ? "x" : "o"})` } as CSSProperties}
      className="mx-auto grid w-full grid-cols-3 gap-2 sm:gap-3 lg:row-span-2 lg:max-w-[calc(100dvh-9rem)]"
    >
      {BOARD_NAMES.map((_, board) => {
        const active = !idle && isBoardPlayable(game, board);
        return (
          <LocalBoard
            key={board}
            board={board}
            cells={game.cells}
            outcome={game.boards[board]}
            active={active}
            playable={active && canPlay}
            dimmed={!active && !over && !idle}
            winning={line?.includes(board) ?? false}
            lastMove={Math.floor(game.lastMove / 9) === board ? game.lastMove : -1}
            onPlay={onPlay}
          />
        );
      })}
    </div>
  );
}
