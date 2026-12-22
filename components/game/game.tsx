"use client";

import { useRef } from "react";
import { Hand } from "@/components/cards/hand";
import { useCardPlay } from "@/components/cards/use-card-play";
import { DRAW, EMPTY, X } from "@/lib/game/rules";
import { Board } from "./board";
import { whereToPlay } from "./board-names";
import { GameLayout } from "./game-layout";
import { HowToPlay } from "./how-to-play";
import { NewGameModal } from "./new-game-modal";
import { ResultModal } from "./result-modal";
import { useGame } from "./use-game";

/** A game on one device: against the computer, or two people sharing it. */
export function Game() {
  const { game, settings, thinking, canUndo, playCell, newGame, undo } = useGame();
  const newGameModal = useRef<HTMLDialogElement>(null);
  const vsComputer = settings.mode === "computer";
  const over = game.outcome !== EMPTY;

  const canPlay = !thinking && !over;
  const cardPlay = useCardPlay(game, canPlay, playCell);
  const { cards } = game;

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
    hint = whereToPlay(game, cardPlay.card);
  }

  const { difficulty } = settings;
  const summary = [
    vsComputer
      ? `${difficulty[0].toUpperCase()}${difficulty.slice(1)} computer`
      : "Two players on this device",
    settings.cards ? "Power cards" : "Classic rules",
  ].join(" · ");

  return (
    <GameLayout
      title={title}
      hint={hint}
      busy={thinking}
      board={<Board game={game} canPlay={canPlay} onPlay={playCell} cardPlay={cardPlay} nameOf={(player) => !vsComputer ? name(player) : player === settings.human ? "You" : "Computer"} />}
    >
      {cards && (
        <Hand
          game={game}
          cards={cards}
          player={vsComputer ? settings.human : game.turn}
          title={vsComputer ? "Your cards" : `${name(game.turn)}'s cards`}
          opponent={vsComputer ? "Computer" : name(-game.turn)}
          canPlay={canPlay}
          play={cardPlay}
        />
      )}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => newGameModal.current?.showModal()}
          className="h-12 cursor-pointer rounded-lg bg-fg font-medium text-page transition-colors hover:bg-fg/85"
        >
          New game
        </button>
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          className="h-12 cursor-pointer rounded-lg border border-line bg-panel font-medium transition-colors enabled:hover:border-muted disabled:cursor-default disabled:opacity-45"
        >
          Undo
        </button>
        <p className="col-span-2 text-center text-sm text-muted">{summary}</p>
      </div>
      <HowToPlay cards={settings.cards} />
      {over && (
        <ResultModal outcome={game.outcome} title={title} afterCard={game.cards?.used}>
          <button
            type="button"
            onClick={() => newGame()}
            className="h-12 cursor-pointer rounded-lg bg-fg font-medium text-page transition-colors hover:bg-fg/85"
          >
            Play again
          </button>
        </ResultModal>
      )}
      <NewGameModal dialog={newGameModal} settings={settings} onStart={newGame} />
    </GameLayout>
  );
}
