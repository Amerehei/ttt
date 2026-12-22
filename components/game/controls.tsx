import { O, X } from "@/lib/game/rules";
import type { Settings } from "@/lib/game/session";
import { HostMatchButton } from "@/components/online/host-match-button";

export function Controls({
  settings, canUndo, onChange, onNewGame, onUndo,
}: {
  settings: Settings;
  canUndo: boolean;
  onChange: (settings: Partial<Settings>) => void;
  onNewGame: () => void;
  onUndo: () => void;
}) {
  const button =
    "h-12 cursor-pointer rounded-lg font-medium transition-colors disabled:cursor-default disabled:opacity-45";
  return (
    <div className="grid gap-5">
      {settings.mode !== "online" && (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onNewGame} className={`${button} bg-fg text-page hover:bg-fg/85`}>
            New game
          </button>
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className={`${button} border border-line bg-panel enabled:hover:border-muted`}
          >
            Undo
          </button>
        </div>
      )}

      <Choice
        label="Opponent"
        value={settings.mode === "computer" ? "computer" : "friend"}
        options={[["computer", "vs Computer"], ["friend", "Two players"]]}
        onChange={(mode) => onChange({ mode })}
      />
      {settings.mode !== "computer" && (
        <Choice
          label="Where"
          value={settings.mode}
          options={[["friend", "This device"], ["online", "Online"]]}
          onChange={(mode) => onChange({ mode })}
        />
      )}
      <Choice
        label="Rules"
        value={settings.cards}
        options={[[true, "Power cards"], [false, "Classic"]]}
        onChange={(cards) => onChange({ cards })}
      />
      {settings.mode === "online" && (
        <HostMatchButton cards={settings.cards}>Create online game</HostMatchButton>
      )}
      {settings.mode === "computer" && (
        <>
          <Choice
            label="Difficulty"
            value={settings.difficulty}
            options={[["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["expert", "Expert"]]}
            onChange={(difficulty) => onChange({ difficulty })}
          />
          <Choice
            label="You play"
            value={settings.human}
            options={[[X, "X, first"], [O, "O, second"]]}
            onChange={(human) => onChange({ human })}
          />
        </>
      )}
    </div>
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
