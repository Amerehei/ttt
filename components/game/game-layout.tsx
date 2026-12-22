import type { ReactNode } from "react";

/** Status, board and side panel: stacked on phones, two columns on desktop. */
export function GameLayout({
  title, hint, busy = false, board, children,
}: {
  title: string;
  hint?: string;
  /** Shows a spinner next to the title. */
  busy?: boolean;
  board: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto grid w-full max-w-md flex-1 content-start gap-6 px-3 py-5 sm:max-w-xl sm:px-6 lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_22rem] lg:content-center lg:gap-x-14 lg:py-8">
      <div className="lg:col-start-2 lg:row-start-1 lg:self-end">
        <div role="status" className="min-h-15">
          <p className="flex items-center gap-3 font-display text-2xl font-bold tracking-tight wrap-anywhere lg:text-3xl">
            {title}
            {busy && (
              <span
                aria-hidden
                className="size-5 shrink-0 rounded-full border-2 border-line border-t-fg motion-safe:animate-spin"
              />
            )}
          </p>
          <p className="mt-1 text-muted">{hint}</p>
        </div>
      </div>
      {board}
      <div className="grid content-start gap-6 lg:col-start-2">{children}</div>
    </main>
  );
}
