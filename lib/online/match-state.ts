/** A match as both the server and the browser see it. */
export type MatchState = {
  id: string;
  /** The host plays X and moves first; the guest plays O. */
  hostId: string;
  hostName: string;
  guestId: string | null;
  guestName: string | null;
  /** Cells in the order played, each board * 9 + cell. */
  moves: number[];
};

/** The columns Realtime and the Supabase API send. */
export type MatchRow = {
  id: string;
  host_id: string;
  host_name: string;
  guest_id: string | null;
  guest_name: string | null;
  moves: number[];
};

export const fromRow = (row: MatchRow): MatchState => ({
  id: row.id,
  hostId: row.host_id,
  hostName: row.host_name,
  guestId: row.guest_id,
  guestName: row.guest_name,
  moves: row.moves,
});

/**
 * The later of two versions. Updates can arrive twice or out of order, but a
 * match only ever gains a guest and then moves.
 */
export function latest(current: MatchState, incoming: MatchState): MatchState {
  const progress = (match: MatchState) => match.moves.length + (match.guestId ? 1 : 0);
  return progress(incoming) > progress(current) ? incoming : current;
}
