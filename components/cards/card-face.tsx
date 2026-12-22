import type { Card } from "@/lib/game/cards";
import { CardArt } from "./card-art";
import { CARD_INFO } from "./card-info";

/*
 * Cards are objects on the table, so they look the same in light and dark mode.
 * They fill their container's width, and everything on them scales with it.
 */
const SHAPE = "@container relative block aspect-[5/7] w-full overflow-hidden rounded-[9%/6.5%]";

export function CardFace({ card, showText = false }: { card: Card; showText?: boolean }) {
  const { name, text } = CARD_INFO[card];
  return (
    <span className={`${SHAPE} border border-black/25 bg-[#fffdf7] text-[#14211f]`}>
      <span className="flex h-full flex-col p-[6cqw]">
        <CardArt card={card} className="w-full rounded-[5cqw]" />
        <span className="grid flex-1 place-content-center gap-[3cqw] text-center">
          <span className="font-display text-[15cqw] leading-none font-extrabold tracking-tight">
            {name}
          </span>
          {showText && <span className="text-[8.5cqw] leading-tight text-balance">{text}</span>}
        </span>
      </span>
    </span>
  );
}

export function CardBack() {
  return (
    <span className={`${SHAPE} border border-black/25 bg-[#fffdf7]`}>
      <svg viewBox="0 0 50 70" fill="none" aria-hidden className="size-full p-[6%]">
        <rect width="50" height="70" rx="4" fill="#14211f" />
        <path d="M20 21v28M30 21v28M11 30h28M11 40h28" stroke="#f4efe3" strokeWidth="1.500" strokeLinecap="round" />
        <path d="M12.500 22.500l5 5M17.500 22.500l-5 5" stroke="#ff6f43" strokeWidth="2.500" strokeLinecap="round" />
        <circle cx="35" cy="45" r="2.800" stroke="#83e6d8" strokeWidth="2.500" />
      </svg>
    </span>
  );
}
