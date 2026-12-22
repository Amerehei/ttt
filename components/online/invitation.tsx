"use client";

import { useActionState } from "react";
import { joinMatch } from "@/app/play/actions";

/** What someone sees when they open a link to a match they haven't joined. */
export function Invitation({ matchId }: { matchId: string }) {
  const [error, join, pending] = useActionState(() => joinMatch(matchId), null);

  return (
    <main className="m-auto grid w-full max-w-sm gap-6 px-6 py-10 text-center">
      <div>
        <h2 className="font-display text-4xl font-extrabold tracking-tight text-balance">
          You&apos;re invited to play
        </h2>
        <p className="mt-3 text-muted">
          You&apos;ll be O, and your friend moves first. They&apos;ll see your name.
        </p>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-x/50 bg-x/10 px-4 py-3 text-sm">
          {error}
        </p>
      )}
      <form action={join} className="grid">
        <button
          disabled={pending}
          className="h-13 cursor-pointer rounded-lg bg-fg font-medium text-page transition-colors hover:bg-fg/85 disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Joining…" : "Join game"}
        </button>
      </form>
    </main>
  );
}
