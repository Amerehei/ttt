import type { Metadata } from "next";
import { Suspense } from "react";
import { signOut } from "@/app/auth/actions";
import { Game } from "@/components/game/game";
import { getPlayer } from "@/lib/auth";

export const metadata: Metadata = { title: "Game" };

export default function GamePage() {
  return (
    <>
      <header className="flex h-16 items-center gap-4 border-b border-line px-4 sm:px-6">
        <h1 className="mr-auto font-display text-lg font-bold whitespace-nowrap">
          Ultimate Tic-Tac-Toe
        </h1>
        <Suspense>
          <PlayerName />
        </Suspense>
        <form action={signOut}>
          <button className="h-10 cursor-pointer rounded-lg border border-line px-4 text-sm whitespace-nowrap transition-colors hover:border-muted">
            Sign out
          </button>
        </form>
      </header>
      <Game />
    </>
  );
}

async function PlayerName() {
  const player = await getPlayer();
  return <span className="truncate text-sm text-muted max-sm:hidden">{player.name}</span>;
}
