import type { CSSProperties } from "react";

/** One move: which small board (0-8), then which cell in it (0-8). */
export type Move = readonly [board: number, cell: number];
type Mark = "X" | "O";

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
const NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const STEP_MS = 130;

const delay = (step: number) =>
  ({ "--d": `${300 + step * STEP_MS}ms` }) as CSSProperties;
const col = (i: number) => i % 3;
const row = (i: number) => Math.floor(i / 3);

/** Decorative board that replays `moves` once. X always starts. */
export function Board({
  moves = [],
  className,
}: {
  moves?: readonly Move[];
  className?: string;
}) {
  const boards = NINE.map(() => Array<Mark | undefined>(9).fill(undefined));
  const wins: ({ mark: Mark; step: number } | undefined)[] = [];
  moves.forEach(([b, c], step) => {
    const mark = step % 2 === 0 ? "X" : "O";
    boards[b][c] = mark;
    if (LINES.some((line) => line.every((i) => boards[b][i] === mark))) {
      wins[b] = { mark, step };
    }
  });
  // The last cell played decides which board is up next.
  const next = moves.at(-1)?.[1];

  return (
    <svg viewBox="-2 -2 316 316" fill="none" aria-hidden className={className}>
      {NINE.map((b) => (
        <g key={b} transform={`translate(${col(b) * 106} ${row(b) * 106})`}>
          <rect width="100" height="100" rx="10" className="fill-ink stroke-line" />
          {b === next && (
            <rect
              width="100"
              height="100"
              rx="10"
              strokeWidth="2.5"
              className="fade fill-chalk/5 stroke-chalk"
              style={delay(moves.length)}
            />
          )}
          <path
            d="M36.5 12V88M63.5 12V88M12 36.5H88M12 63.5H88"
            strokeLinecap="round"
            className="stroke-line"
            strokeWidth="1.5"
          />
          <g opacity={wins[b] ? 0.22 : 1}>
            {moves.map(([board, cell], step) =>
              board === b ? (
                <MarkPath
                  key={step}
                  mark={step % 2 === 0 ? "X" : "O"}
                  step={step}
                  x={23 + col(cell) * 27}
                  y={23 + row(cell) * 27}
                  r={7}
                  width={3.5}
                />
              ) : null,
            )}
          </g>
          {wins[b] && (
            <MarkPath {...wins[b]} step={wins[b].step + 1} x={50} y={50} r={29} width={11} />
          )}
        </g>
      ))}
    </svg>
  );
}

function MarkPath({
  mark, step, x, y, r, width,
}: {
  mark: Mark; step: number; x: number; y: number; r: number; width: number;
}) {
  const d =
    mark === "X"
      ? `M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`
      : `M${x} ${y - r}a${r} ${r} 0 1 1 0 ${2 * r}a${r} ${r} 0 1 1 0 ${-2 * r}`;
  return (
    <path
      d={d}
      pathLength={1}
      strokeWidth={width}
      strokeLinecap="round"
      className={`mark ${mark === "X" ? "stroke-x" : "stroke-o"}`}
      style={delay(step)}
    />
  );
}
