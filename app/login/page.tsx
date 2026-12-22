import type { Metadata } from "next";
import { Suspense } from "react";
import { signIn } from "@/app/auth/actions";
import { LoginBoard } from "@/components/login-board";
import { DEMO_MOVES } from "@/components/demo-moves";
import { ProviderButtons } from "./provider-buttons";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="grid flex-1 lg:grid-cols-[1.15fr_1fr]">
      <div className="flex items-center justify-center px-6 pt-8 lg:bg-panel lg:p-12">
        <LoginBoard
          moves={DEMO_MOVES}
          className="w-full max-w-56 sm:max-w-72 lg:max-w-[min(38rem,80vh)]"
        />
      </div>

      <div className="flex items-start justify-center px-6 py-8 lg:items-center lg:p-12">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight text-balance sm:text-6xl">
            Ultimate Tic-Tac-Toe
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-pretty text-muted">
            Nine boards, one winner. Every move you make picks the board your
            opponent has to play next.
          </p>

          <Suspense>
            <LoginError searchParams={searchParams} />
          </Suspense>

          <form action={signIn} className="mt-8 grid gap-3">
            <ProviderButtons />
          </form>
          <p className="mt-5 text-sm text-muted">
            New here? Signing in creates your account.
          </p>
        </div>
      </div>
    </main>
  );
}

async function LoginError({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { error } = await searchParams;
  if (!error) return null;

  return (
    <p
      role="alert"
      className="mt-6 rounded-lg border border-x/50 bg-x/10 px-4 py-3 text-sm"
    >
      {error === "cancelled"
        ? "Sign-in was cancelled. Pick an account to try again."
        : "We couldn't sign you in. Please try again."}
    </p>
  );
}
