import type { Card } from "@/lib/game/cards";

type CardInfo = {
  name: string;
  /** What it does, in one short sentence. */
  text: string;
  /** What to pick on the board, or empty if there's nothing to aim at. */
  aim: string;
  /** Background of the picture. */
  color: string;
};

export const CARD_INFO: Record<Card, CardInfo> = {
  bomb: {
    name: "Kaboom",
    text: "Clears any small board, even one that's already won.",
    aim: "Pick a board to blow up",
    color: "#ffc83d",
  },
  crab: {
    name: "Crab walk",
    text: "Slides a full row one step right. The last mark wraps around.",
    aim: "Pick a row to slide",
    color: "#7fd0e8",
  },
  anvil: {
    name: "Anvil",
    text: "Pushes a full column one step down. The last mark wraps around.",
    aim: "Pick a column to push",
    color: "#c5b5f2",
  },
  twister: {
    name: "Twister",
    text: "Turns a small board's outer marks one step clockwise.",
    aim: "Pick a board to spin",
    color: "#a9d99a",
  },
  raccoon: {
    name: "Raccoon",
    text: "Steals an enemy mark in an open board and makes it yours.",
    aim: "Pick a mark to steal",
    color: "#f5a27f",
  },
  portal: {
    name: "Portal",
    text: "Lets you play in any open board this turn.",
    aim: "",
    color: "#3a2f74",
  },
};
