import type { Metadata } from "next";
import { Suspense } from "react";
import { signOut } from "@/app/auth/actions";
import { Board } from "@/components/board";
import { getPlayer } from "@/lib/auth";

export const metadata: Metadata = { title: "Game" };

// Placeholder: the playable game will replace this.
export default function GamePage() {
  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
        <span className="font-display text-lg font-bold">
          Ultimate Tic-Tac-Toe
        </span>
        <form action={signOut}>
          <button className="cursor-pointer rounded-lg border border-line px-4 py-2 text-sm whitespace-nowrap transition-colors hover:bg-felt">
            Sign out
          </button>
        </form>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-10 text-center">
        <Board className="w-full max-w-80" />
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-balance wrap-anywhere">
            You&apos;re in
            <Suspense>
              <PlayerName />
            </Suspense>
          </h1>
          <p className="mt-3 text-muted">
            The board is set. The game itself is coming soon.
          </p>
        </div>
      </main>
    </>
  );
}

async function PlayerName() {
  const player = await getPlayer();
  return <>, {player.name}</>;
}
