import { X, type Player } from "@/lib/game/rules";

/** An X or O that draws itself in when it mounts. The O overlaps to hide its seam. */
export function Mark({ player, className = "" }: { player: Player; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={`size-full ${className}`}>
      <path
        d={player === X ? "M6 6L18 18M18 6L6 18" : "M12 5.5a6.5 6.5 0 1 1 0 13a6.5 6.5 0 1 1 0-13a6.5 6.5 0 0 1 1 .077"}
        pathLength={1}
        strokeWidth={3.4}
        strokeLinecap="round"
        className={`mark ${player === X ? "stroke-x" : "stroke-o"}`}
      />
    </svg>
  );
}
