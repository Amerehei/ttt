"use client";

import { useState } from "react";
import { matchPath } from "@/lib/online/link";

export function ShareLink({ matchId }: { matchId: string }) {
  const [status, setStatus] = useState("");

  async function share() {
    const url = window.location.origin + matchPath(matchId);
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "Ultimate Tic-Tac-Toe", url });
      } else {
        await navigator.clipboard.writeText(url);
        setStatus("Link copied. Send it to your friend.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setStatus("Couldn't copy it. Copy the address from your browser instead.");
    }
  }

  return (
    <div className="grid gap-3">
      <button
        type="button"
        onClick={share}
        className="h-12 cursor-pointer rounded-lg bg-fg font-medium text-page transition-colors hover:bg-fg/85"
      >
        Share invite link
      </button>
      <p role="status" className="text-sm text-muted">
        {status || "The first person to join with the link becomes your opponent."}
      </p>
    </div>
  );
}
