import type { GameState } from "@/lib/game/rules";

export const BOARD_NAMES = [
  "Top left", "Top middle", "Top right",
  "Middle left", "Center", "Middle right",
  "Bottom left", "Bottom middle", "Bottom right",
];

/** Tells the player to move where they can play. */
export const whereToPlay = (game: GameState) =>
  game.next === -1
    ? "Play in any open board"
    : `Play in the ${BOARD_NAMES[game.next].toLowerCase()} board`;
