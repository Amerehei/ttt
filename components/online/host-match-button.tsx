"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { hostMatch } from "@/app/play/actions";

/** Creates an online match and goes to it. */
export function HostMatchButton({ cards, children }: { cards: boolean; children: ReactNode }) {
  return (
    <form action={hostMatch.bind(null, cards)} className="grid">
      <Submit>{children}</Submit>
    </form>
  );
}

function Submit({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="h-12 cursor-pointer rounded-lg bg-fg px-4 font-medium text-page transition-colors hover:bg-fg/85 disabled:cursor-wait disabled:opacity-60"
    >
      {pending ? "Creating game…" : children}
    </button>
  );
}
