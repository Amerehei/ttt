import type { ReactNode } from "react";
import type { Card } from "@/lib/game/cards";
import { CARD_INFO } from "./card-info";

const INK = "#14211f";
const X_COLOR = "#ff6f43";
const O_COLOR = "#2fb3a3";

/** Googly eyes at two points. */
function Eyes({ x, y, gap, r = 6, look = [0, 0] }: {
  x: number; y: number; gap: number; r?: number; look?: [number, number];
}) {
  return [x - gap / 2, x + gap / 2].map((cx) => (
    <g key={cx}>
      <circle cx={cx} cy={y} r={r} fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx={cx + look[0]} cy={y + look[1]} r={r * 0.45} fill={INK} />
    </g>
  ));
}

const ART: Record<Card, ReactNode> = {
  bomb: (
    <>
      <path d="M60 2l9 21 20-13-6 23 27-1-20 18 24 12-26 5 11 23-24-9-3 23-14-18-16 18-1-24-25 9 12-22-26-5 24-12L6 31l27 2-6-23 21 13z" fill="#ff8a3c" />
      <circle cx="58" cy="60" r="28" fill={INK} />
      <path d="M38 52a22 22 0 0 1 12-13" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".55" />
      <rect x="67" y="26" width="16" height="12" rx="3" transform="rotate(35 75 32)" fill={INK} />
      <path d="M79 27c5-9 14-9 17-3" stroke="#8a5a2b" strokeWidth="4" strokeLinecap="round" />
      <path className="card-spark" d="M98 12l2.500 7 7 2.500-7 2.500-2.500 7-2.500-7-7-2.500 7-2.500z" fill="#fff36b" stroke="#ff5a2b" strokeWidth="2" />
      <Eyes x={58} y={57} gap={20} r={7} look={[2, -3]} />
      <path d="M50 74q8-7 16 0" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  crab: (
    <>
      <path d="M0 78q30-8 60 0t60 0v22H0z" fill="#f6dc9c" />
      <path d="M6 44h16M2 56h16M8 68h12" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <g stroke={INK} strokeWidth="2.500" strokeLinejoin="round">
        <path d="M38 72l-10 12M48 76l-6 12M82 72l10 12M72 76l6 12" stroke="#c93c1f" strokeWidth="5" strokeLinecap="round" />
        <path d="M34 58q-14-6-10-20M86 58q14-6 10-20" stroke="#c93c1f" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M24 40a12 12 0 1 1 12-14l-10 3 6 8a12 12 0 0 1-8 3z" fill="#ef5a36" />
        <path d="M96 40a12 12 0 1 0-12-14l10 3-6 8a12 12 0 0 0 8 3z" fill="#ef5a36" />
        <path d="M52 48V34M68 48V34" stroke="#c93c1f" strokeWidth="4" />
        <ellipse cx="60" cy="62" rx="30" ry="19" fill="#ef5a36" />
      </g>
      <Eyes x={60} y={32} gap={18} r={7} look={[3, 0]} />
      <path d="M50 65q10 9 20 0" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  anvil: (
    <>
      <path d="M40 0v16M60 0v10M80 0v16" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M22 24h70q-2 16-20 18v10l12 10H38l12-10V42Q26 42 22 24z" fill="#414b5e" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" />
      <path d="M32 30h48" stroke="#8b97ad" strokeWidth="4" strokeLinecap="round" />
      <rect x="28" y="64" width="64" height="24" rx="10" fill="#fff" stroke={INK} strokeWidth="2.500" />
      <Eyes x={60} y={73} gap={26} r={6} look={[0, 2]} />
      <path d="M54 82h12" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M20 70L8 64M20 82L6 86M100 70l12-6M100 82l14 4" stroke={INK} strokeWidth="3.500" strokeLinecap="round" />
    </>
  ),
  twister: (
    <>
      <path d="M0 86q60-12 120 0v14H0z" fill="#6fae62" />
      <g stroke={INK} strokeWidth="2.500">
        <ellipse cx="60" cy="84" rx="9" ry="4.500" fill="#4c7391" />
        <ellipse cx="65" cy="72" rx="15" ry="7" fill="#5d87a6" />
        <ellipse cx="57" cy="57" rx="23" ry="9" fill="#749dba" />
        <ellipse cx="63" cy="40" rx="32" ry="11" fill="#8fb5cf" />
        <ellipse cx="58" cy="21" rx="42" ry="13" fill="#b2d0e3" />
      </g>
      <Eyes x={60} y={41} gap={22} r={7} look={[2, 2]} />
      <path d="M50 58q9 6 18-1" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M12 44l11 11M23 44L12 55" stroke={X_COLOR} strokeWidth="5" strokeLinecap="round" />
      <circle cx="104" cy="62" r="7" stroke={O_COLOR} strokeWidth="5" />
    </>
  ),
  raccoon: (
    <>
      <path d="M22 100q2-26 38-26t38 26z" fill="#7b8491" stroke={INK} strokeWidth="2.500" />
      <g stroke={INK} strokeWidth="2.500" strokeLinejoin="round">
        <path d="M30 32L28 8l20 10zM90 32L92 8 72 18z" fill="#7b8491" />
        <path d="M60 14c26 0 38 16 36 34-2 15-18 30-36 30S26 63 24 48c-2-18 10-34 36-34z" fill="#a9b1bc" />
      </g>
      <path d="M27 44c8-10 24-8 33 2 9-10 25-12 33-2 1 12-8 20-18 18-7-1-12-6-15-10-3 4-8 9-15 10-10 2-19-6-18-18z" fill="#2c343d" />
      <Eyes x={60} y={47} gap={30} r={7} look={[-2, 3]} />
      <path d="M50 60q10-8 20 0 0 12-10 14-10-2-10-14z" fill="#f1ede4" />
      <ellipse cx="60" cy="61" rx="5" ry="3.500" fill={INK} />
      <path d="M54 68q6 5 12 0" stroke={INK} strokeWidth="2.500" strokeLinecap="round" />
      <g transform="rotate(-12 26 82)">
        <rect x="12" y="68" width="28" height="28" rx="5" fill="#fff" stroke={INK} strokeWidth="2.500" />
        <circle cx="26" cy="82" r="7" stroke={O_COLOR} strokeWidth="5" />
      </g>
      <path d="M36 86q8-2 9 5" stroke="#7b8491" strokeWidth="8" strokeLinecap="round" />
    </>
  ),
  portal: (
    <>
      <g fill="#fff" opacity=".8">
        <circle cx="14" cy="20" r="1.800" /><circle cx="104" cy="14" r="2.200" />
        <circle cx="110" cy="70" r="1.600" /><circle cx="18" cy="82" r="2.200" />
        <circle cx="30" cy="48" r="1.400" /><circle cx="92" cy="42" r="1.400" />
      </g>
      <g className="card-portal">
        <ellipse cx="60" cy="52" rx="33" ry="43" fill="#7a4df0" />
        <ellipse cx="60" cy="52" rx="26" ry="35" fill="#b07bff" />
        <ellipse cx="60" cy="52" rx="19" ry="27" fill="#e7c6ff" />
        <ellipse cx="60" cy="52" rx="12" ry="18" fill="#1a1440" />
      </g>
      <path d="M50 42l34 34M84 42L50 76" stroke={INK} strokeWidth="17" strokeLinecap="round" />
      <path d="M50 42l34 34M84 42L50 76" stroke={X_COLOR} strokeWidth="12" strokeLinecap="round" />
      <Eyes x={67} y={57} gap={15} r={6} look={[2, 0]} />
    </>
  ),
};

export function CardArt({ card, className = "" }: { card: Card; className?: string }) {
  return (
    <svg
      viewBox="0 0 120 100"
      fill="none"
      aria-hidden
      className={className}
      style={{ background: CARD_INFO[card].color }}
    >
      {ART[card]}
    </svg>
  );
}
