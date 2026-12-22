"use client";

import { DRAW, EMPTY, X } from "@/lib/game/rules";
import { Board } from "./board";
import { whereToPlay } from "./board-names";
import { Controls } from "./controls";
import { GameLayout } from "./game-layout";
import { HowToPlay } from "./how-to-play";
import { ResultModal } from "./result-modal";
import { useGame } from "./use-game";

/** A game on one device: against the computer, or two people sharing it. */
export function Game() {
  const { game, settings, thinking, canUndo, playCell, dispatch } = useGame();
  const vsComputer = settings.mode === "computer";
  const online = settings.mode === "online";
  const over = game.outcome !== EMPTY;

  const name = (player: number) => (player === X ? "X" : "O");
  let title: string;
  let hint = "";
  if (online) {
    title = "Play a friend online";
    hint = "Create a game, then send them the link.";
  } else if (game.outcome === DRAW) {
    title = "It's a draw";
  } else if (over) {
    title = !vsComputer
      ? `${name(game.outcome)} wins!`
      : game.outcome === settings.human ? "You win!" : "Computer wins";
  } else if (thinking) {
    title = "Computer is thinking…";
  } else {
    title = vsComputer ? `Your turn (${name(game.turn)})` : `${name(game.turn)}'s turn`;
    hint = whereToPlay(game);
  }

  return (
    <GameLayout
      title={title}
      hint={hint}
      busy={thinking}
      board={<Board game={game} canPlay={!thinking && !online} idle={online} onPlay={playCell} />}
    >
      <Controls
        settings={settings}
        canUndo={canUndo}
        onChange={(changes) => dispatch({ type: "settings", settings: changes })}
        onNewGame={() => dispatch({ type: "new-game" })}
        onUndo={() => dispatch({ type: "undo" })}
      />
      <HowToPlay />
      {over && (
        <ResultModal outcome={game.outcome} title={title}>
          <button
            type="button"
            onClick={() => dispatch({ type: "new-game" })}
            className="h-12 cursor-pointer rounded-lg bg-fg font-medium text-page transition-colors hover:bg-fg/85"
          >
            Play again
          </button>
        </ResultModal>
      )}
    </GameLayout>
  );
}
