import type { Deck } from "@/lib/game/cards";

/** A match as both the server and the browser see it. */
export type MatchState = {
  id: string;
  /** The host plays X and moves first; the guest plays O. */
  hostId: string;
  hostName: string;
  guestId: string | null;
  guestName: string | null;
  /** Marks and cards in the order played, as numbered in lib/game/cards.ts. */
  moves: number[];
  /** The deck with only this player's own cards showing, or null without cards. */
  deck: Deck | null;
};

/** A match without its deck, which only the server can read. */
export type MatchUpdate = Omit<MatchState, "deck"> & { deck?: Deck | null };

/** The columns Realtime and the Supabase API send. */
export type MatchRow = {
  id: string;
  host_id: string;
  host_name: string;
  guest_id: string | null;
  guest_name: string | null;
  moves: number[];
};

export const fromRow = (row: MatchRow): MatchUpdate => ({
  id: row.id,
  hostId: row.host_id,
  hostName: row.host_name,
  guestId: row.guest_id,
  guestName: row.guest_name,
  moves: row.moves,
});

/**
 * Combines two versions of a match. Updates can arrive twice or out of order,
 * but a match only ever gains a guest, then moves, and cards we may see.
 */
export function latest(current: MatchState, incoming: MatchUpdate): MatchState {
  const progress = (match: MatchUpdate) => match.moves.length + (match.guestId ? 1 : 0);
  const ahead = progress(incoming) > progress(current);
  const revealed = current.deck?.some((card, i) => !card && incoming.deck?.[i]) ?? false;
  if (!ahead && !revealed) return current;

  const deck = revealed
    ? current.deck!.map((card, i) => card ?? incoming.deck![i])
    : current.deck;
  return { ...(ahead ? incoming : current), deck };
}
