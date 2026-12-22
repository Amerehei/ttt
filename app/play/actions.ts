"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getPlayer } from "@/lib/auth";
import { connect } from "@/lib/db/connect";
import { Match, MoveError } from "@/lib/db/match";
import { isMatchId, matchPath } from "@/lib/online/link";
import type { MatchState } from "@/lib/online/match-state";

/** Creates a match and opens it, ready to share. */
export async function hostMatch() {
  const player = await getPlayer();
  await connect();
  const match = await Match.host(player);
  redirect(matchPath(match.id));
}

/** Returns an error message, or shows the match if joining worked. */
export async function joinMatch(id: string): Promise<string | null> {
  const player = await getPlayer();
  if (isMatchId(id)) {
    await connect();
    if (await Match.join(id, player)) {
      refresh();
      return null;
    }
  }
  return "This game already has two players, or the link is wrong.";
}

export type MoveResult = { match: MatchState } | { error: string };

export async function playMove(id: string, move: number): Promise<MoveResult> {
  const player = await getPlayer();
  if (!isMatchId(id)) return { error: "This game doesn't exist." };
  await connect();
  const match = await Match.findForPlayer(id, player.id);
  if (!match) return { error: "This game doesn't exist." };
  try {
    await match.play(player.id, move);
  } catch (error) {
    if (error instanceof MoveError) return { error: error.message };
    throw error;
  }
  return { match: match.toState() };
}
