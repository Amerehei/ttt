import { CARD_INFO } from "@/components/cards/card-info";
import type { Card } from "@/lib/game/cards";
import type { GameState } from "@/lib/game/rules";

export const BOARD_NAMES = [
  "Top left", "Top middle", "Top right",
  "Middle left", "Center", "Middle right",
  "Bottom left", "Bottom middle", "Bottom right",
];

/** Tells the player where to move, or where to aim the card they picked. */
export const whereToPlay = (game: GameState, card: Card | null) =>
  card && CARD_INFO[card].aim
    ? CARD_INFO[card].aim
    : game.next === -1
    ? "Play in any open board"
    : `Play in the ${BOARD_NAMES[game.next].toLowerCase()} board`;
