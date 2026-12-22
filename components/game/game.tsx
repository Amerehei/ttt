"use client";

import { DRAW, EMPTY, X, isBoardPlayable, winningLine } from "@/lib/game/rules";
import { BOARD_NAMES } from "./board-names";
import { Controls } from "./controls";
import { LocalBoard } from "./local-board";
import { ResultModal } from "./result-modal";
import { useGame } from "./use-game";

export function Game() {
  const { game, settings, thinking, canUndo, playCell, dispatch } = useGame();
  const vsComputer = settings.mode === "computer";
  const over = game.outcome !== EMPTY;
  const line = winningLine(game.boards);

  const name = (player: number) => (player === X ? "X" : "O");
  let title: string;
  let hint = "";
  if (game.outcome === DRAW) {
    title = "It's a draw";
  } else if (over) {
    title = !vsComputer
      ? `${name(game.outcome)} wins!`
      : game.outcome === settings.human ? "You win!" : "Computer wins";
  } else if (thinking) {
    title = "Computer is thinking…";
  } else {
    title = vsComputer ? `Your turn (${name(game.turn)})` : `${name(game.turn)}'s turn`;
    hint =
      game.next === -1
        ? "Play in any open board"
        : `Play in the ${BOARD_NAMES[game.next].toLowerCase()} board`;
  }

  return (
    <main className="mx-auto grid w-full max-w-md flex-1 content-start gap-6 px-3 py-5 sm:max-w-xl sm:px-6 lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_22rem] lg:content-center lg:gap-x-14 lg:py-8">
      <div className="lg:col-start-2 lg:row-start-1 lg:self-end">
        <div role="status" className="min-h-15">
          <p className="flex items-center gap-3 font-display text-2xl font-bold tracking-tight lg:text-3xl">
            {title}
            {thinking && (
              <span
                aria-hidden
                className="size-5 rounded-full border-2 border-line border-t-fg motion-safe:animate-spin"
              />
            )}
          </p>
          <p className="mt-1 text-muted">{hint}</p>
        </div>
      </div>

      <div
        style={{ "--turn": `var(--${game.turn === X ? "x" : "o"})` } as React.CSSProperties}
        className="mx-auto grid w-full grid-cols-3 gap-2 sm:gap-3 lg:row-span-2 lg:max-w-[calc(100dvh-9rem)]"
      >
        {BOARD_NAMES.map((_, board) => {
          const active = isBoardPlayable(game, board);
          return (
            <LocalBoard
              key={board}
              board={board}
              cells={game.cells}
              outcome={game.boards[board]}
              active={active}
              playable={active && !thinking}
              dimmed={!active && !over}
              winning={line?.includes(board) ?? false}
              lastMove={Math.floor(game.lastMove / 9) === board ? game.lastMove : -1}
              onPlay={playCell}
            />
          );
        })}
      </div>

      <div className="grid content-start gap-6 lg:col-start-2">
        <Controls
          settings={settings}
          canUndo={canUndo}
          onChange={(changes) => dispatch({ type: "settings", settings: changes })}
          onNewGame={() => dispatch({ type: "new-game" })}
          onUndo={() => dispatch({ type: "undo" })}
        />
        <details className="rounded-lg border border-line bg-panel px-4">
          <summary className="cursor-pointer py-3 font-medium">How to play</summary>
          <ul className="grid list-disc gap-2 pb-4 pl-5 text-sm leading-relaxed text-muted">
            <li>
              The cell you pick decides where your opponent plays next. Play a
              top right cell, and they must play in the top right board.
            </li>
            <li>If that board is already won or full, they can play in any open board.</li>
            <li>Get three in a row in a small board to win it.</li>
            <li>Win three small boards in a row to win the game.</li>
            <li>A full board with no winner is a draw and counts for nobody.</li>
          </ul>
        </details>
      </div>

      {over && (
        <ResultModal
          outcome={game.outcome}
          title={title}
          onPlayAgain={() => dispatch({ type: "new-game" })}
        />
      )}
    </main>
  );
}
