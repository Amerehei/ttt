import type { Difficulty } from "@/lib/game/engine";
import type { GameState } from "@/lib/game/rules";
import type { AiRequest } from "@/lib/game/worker";

/** Longest the engine may block the page if the worker is unavailable. */
const MAIN_THREAD_MS = 150;
/** Well past the slowest preset, so only a stuck worker gets here. */
const WORKER_TIMEOUT_MS = 6000;

let worker: Worker | null = null;
let workerBroken = false;

/**
 * Asks the engine for a move, off the main thread when possible. Returns a
 * cancel function; `onMove` is never called after cancelling.
 */
export function requestMove(
  request: AiRequest,
  onMove: (move: number) => void,
): () => void {
  let settled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const settle = (move: number) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    onMove(move);
  };

  const fallBack = () => {
    if (settled) return;
    workerBroken = true;
    stopWorker();
    clearTimeout(timer);
    void chooseOnMainThread(request.game, request.difficulty).then(settle);
  };

  if (workerBroken) {
    fallBack();
  } else {
    try {
      worker ??= new Worker(new URL("../../lib/game/worker.ts", import.meta.url));
      worker.onmessage = ({ data }: MessageEvent<number>) => settle(data);
      worker.onerror = fallBack;
      timer = setTimeout(fallBack, WORKER_TIMEOUT_MS);
      worker.postMessage(request);
    } catch {
      fallBack();
    }
  }

  return () => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    // It's still searching a position nobody needs; don't make the next wait.
    stopWorker();
  };
}

function stopWorker() {
  worker?.terminate();
  worker = null;
}

async function chooseOnMainThread(game: GameState, difficulty: Difficulty) {
  const { chooseAction } = await import("@/lib/game/engine");
  return chooseAction(game, difficulty, MAIN_THREAD_MS);
}
