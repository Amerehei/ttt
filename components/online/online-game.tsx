"use client";

import Link from "next/link";
import { Hand } from "@/components/cards/hand";
import { useCardPlay } from "@/components/cards/use-card-play";
import { Board } from "@/components/game/board";
import { whereToPlay } from "@/components/game/board-names";
import { GameLayout } from "@/components/game/game-layout";
import { HowToPlay } from "@/components/game/how-to-play";
import { ResultModal } from "@/components/game/result-modal";
import { DRAW, EMPTY, X } from "@/lib/game/rules";
import type { MatchState } from "@/lib/online/match-state";
import { HostMatchButton } from "./host-match-button";
import { ShareLink } from "./share-link";
import { useMatch } from "./use-match";

export function OnlineGame({
  initial, playerId,
}: {
  initial: MatchState;
  playerId: string;
}) {
  const { match, game, side, canPlay, connection, error, playCell } = useMatch(initial, playerId);
  const cardPlay = useCardPlay(game, canPlay, playCell);
  const withCards = match.deck !== null;
  const waiting = match.guestId === null;
  const over = game.outcome !== EMPTY;
  const opponent = (side === X ? match.guestName : match.hostName) ?? "Your opponent";

  let title: string;
  let hint = "";
  if (waiting) {
    title = "Waiting for your friend";
    hint = "The game starts as soon as they join.";
  } else if (game.outcome === DRAW) {
    title = "It's a draw";
  } else if (over) {
    title = game.outcome === side ? "You win!" : `${opponent} wins`;
  } else if (canPlay) {
    title = `Your turn (${side === X ? "X" : "O"})`;
    hint = whereToPlay(game, cardPlay.card);
  } else {
    title = `${opponent}'s turn`;
    hint = "Their move will show up here.";
  }

  return (
    <GameLayout
      title={title}
      hint={hint}
      busy={waiting}
      board={<Board game={game} canPlay={canPlay} idle={waiting} onPlay={playCell} cardPlay={cardPlay} nameOf={(player) => (player === side ? "You" : opponent)} />}
    >
      {waiting && <ShareLink matchId={match.id} />}
      {(error || connection === "lost") && (
        <p role="alert" className="rounded-lg border border-x/50 bg-x/10 px-4 py-3 text-sm">
          {error || "Connection lost. Reconnecting…"}
        </p>
      )}
      {game.cards && !waiting && (
        <Hand
          game={game}
          cards={game.cards}
          player={side}
          title="Your cards"
          opponent={opponent}
          canPlay={canPlay}
          play={cardPlay}
        />
      )}
      {!waiting && (
        <dl className="grid gap-px overflow-hidden rounded-lg border border-line bg-line">
          <PlayerRow mark="X" name={match.hostName} you={side === X} />
          <PlayerRow mark="O" name={match.guestName ?? ""} you={side !== X} />
        </dl>
      )}
      <Link
        href="/game"
        className="grid h-12 place-items-center rounded-lg border border-line bg-panel font-medium transition-colors hover:border-muted"
      >
        Back to normal game
      </Link>
      <HowToPlay cards={withCards} />
      {over && (
        <ResultModal outcome={game.outcome} title={title} afterCard={game.cards?.used}>
          <HostMatchButton cards={withCards}>New online game</HostMatchButton>
        </ResultModal>
      )}
    </GameLayout>
  );
}

function PlayerRow({ mark, name, you }: { mark: "X" | "O"; name: string; you: boolean }) {
  return (
    <div className="flex items-center gap-3 bg-panel px-4 py-3">
      <dt className={`font-display text-xl font-extrabold ${mark === "X" ? "text-x" : "text-o"}`}>
        {mark}
      </dt>
      <dd className="truncate">
        {name}
        {you && <span className="text-muted"> (you)</span>}
      </dd>
    </div>
  );
}
