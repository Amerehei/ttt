import { useRef, type CSSProperties } from "react";
import { CardEffects } from "@/components/cards/card-effects";
import { TargetLayer } from "@/components/cards/target-layer";
import type { CardPlay } from "@/components/cards/use-card-play";
import { CARD_INFO } from "@/components/cards/card-info";
import { EMPTY, X, isBoardPlayable, winningLine, type GameState, type Player } from "@/lib/game/rules";
import { BOARD_NAMES } from "./board-names";
import { LocalBoard } from "./local-board";

/** The full 3x3 grid of local boards. Keep `onPlay` stable between renders. */
export function Board({
  game, canPlay, idle = false, onPlay, cardPlay, nameOf,
}: {
  game: GameState;
  /** Whether the person at this screen may move now. */
  canPlay: boolean;
  /** The game hasn't started, so no board is highlighted. */
  idle?: boolean;
  onPlay: (move: number) => void;
  cardPlay: CardPlay;
  /** What to call a player when they play a card. */
  nameOf: (player: Player) => string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const over = game.outcome !== EMPTY;
  const line = winningLine(game.boards, game.outcome);
  const aiming = cardPlay.card !== null && CARD_INFO[cardPlay.card].aim !== "";
  const quiet = idle || aiming;

  return (
    <div
      ref={root}
      style={{ "--turn": `var(--${game.turn === X ? "x" : "o"})` } as CSSProperties}
      className="relative mx-auto grid w-full grid-cols-3 gap-2 self-start sm:gap-3 lg:row-span-2 lg:max-w-[calc(100dvh-9rem)]"
    >
      {BOARD_NAMES.map((_, board) => {
        const active = !quiet && isBoardPlayable(game, board);
        return (
          <LocalBoard
            key={board}
            board={board}
            cells={game.cells}
            outcome={game.boards[board]}
            active={active}
            playable={active && canPlay}
            dimmed={!active && !over && !quiet}
            winning={line?.includes(board) ?? false}
            lastMove={Math.floor(game.lastMove / 9) === board ? game.lastMove : -1}
            onPlay={onPlay}
          />
        );
      })}
      {aiming && <TargetLayer card={cardPlay.card!} play={cardPlay} />}
      <CardEffects game={game} nameOf={nameOf} board={root} />
    </div>
  );
}
