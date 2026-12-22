import { useEffect, useState, type RefObject } from "react";
import { HostMatchButton } from "@/components/online/host-match-button";
import { O, X } from "@/lib/game/rules";
import type { Settings } from "@/lib/game/session";

/** Online games run on their own page, so "online" is only a choice in here. */
type Draft = Omit<Settings, "mode"> & { mode: Settings["mode"] | "online" };

/**
 * Asks what to play next. Opens by itself on every visit to the page. The
 * current game carries on untouched unless a new one is started.
 */
export function NewGameModal({
  dialog, settings, onStart,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  settings: Settings;
  onStart: (settings: Settings) => void;
}) {
  const [draft, setDraft] = useState<Draft>(settings);
  const { mode, ...rest } = draft;
  const change = (changes: Partial<Draft>) => setDraft({ ...draft, ...changes });

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // Next keeps pages you leave, hidden, and runs effects again when you come
    // back. An open modal would still block the page you went to.
    return () => element?.close();
  }, [dialog]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="new-game-title"
      // Next time, start from the game being played, not from cancelled choices.
      onClose={() => setDraft(settings)}
      className="modal m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-page p-5 text-fg sm:p-6"
    >
      <h2 id="new-game-title" className="font-display text-2xl font-bold tracking-tight">
        New game
      </h2>
      <div className="mt-5 grid gap-5">
        <Choice
          label="Opponent"
          value={mode === "computer" ? "computer" : "friend"}
          options={[["computer", "vs Computer"], ["friend", "Two players"]]}
          onChange={(mode) => change({ mode })}
        />
        {mode === "computer" ? (
          <>
            <Choice
              label="Difficulty"
              value={draft.difficulty}
              options={[["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["expert", "Expert"]]}
              onChange={(difficulty) => change({ difficulty })}
            />
            <Choice
              label="You play"
              value={draft.human}
              options={[[X, "X, first"], [O, "O, second"]]}
              onChange={(human) => change({ human })}
            />
          </>
        ) : (
          <Choice
            label="Where"
            value={mode}
            options={[["friend", "This device"], ["online", "Online"]]}
            onChange={(mode) => change({ mode })}
          />
        )}
        <Choice
          label="Rules"
          value={draft.cards}
          options={[[true, "Power cards"], [false, "Classic"]]}
          onChange={(cards) => change({ cards })}
        />
      </div>
      <div className="mt-7 grid gap-3">
        {mode === "online" ? (
          <HostMatchButton cards={draft.cards}>Create online game</HostMatchButton>
        ) : (
          <button
            type="button"
            onClick={() => {
              onStart({ ...rest, mode });
              dialog.current?.close();
            }}
            className="h-12 cursor-pointer rounded-lg bg-fg font-medium text-page transition-colors hover:bg-fg/85"
          >
            Start game
          </button>
        )}
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="h-12 cursor-pointer rounded-lg border border-line bg-panel font-medium transition-colors hover:border-muted"
        >
          Cancel
        </button>
      </div>
    </dialog>
  );
}

function Choice<T extends string | number | boolean>({
  label, value, options, onChange,
}: {
  label: string;
  value: T;
  options: [value: T, label: string][];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-muted">{label}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg border border-line bg-panel p-1">
        {options.map(([option, text]) => (
          <label
            key={String(option)}
            className="grid h-10 cursor-pointer place-items-center rounded-md text-sm font-medium whitespace-nowrap text-muted transition-colors hover:text-fg has-checked:bg-fg has-checked:text-page has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg"
          >
            <input
              type="radio"
              name={label}
              checked={option === value}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
