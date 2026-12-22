import { chooseMove, type Difficulty } from "./engine";
import type { GameState } from "./rules";

export type AiRequest = { game: GameState; difficulty: Difficulty };

self.onmessage = ({ data }: MessageEvent<AiRequest>) => {
  self.postMessage(chooseMove(data.game, data.difficulty));
};
