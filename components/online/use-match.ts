"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadMatch, playMove } from "@/app/play/actions";
import { EMPTY, O, X, handOf, isLegal, replay, type Player } from "@/lib/game/rules";
import { fromRow, latest, type MatchRow, type MatchState, type MatchUpdate } from "@/lib/online/match-state";
import { createClient } from "@/lib/supabase/client";

const COLUMNS = "id, host_id, host_name, guest_id, guest_name, moves";

/** An online match, kept in step with the other player through Realtime. */
export function useMatch(initial: MatchState, playerId: string) {
  const [match, setMatch] = useState(initial);
  const [connection, setConnection] = useState<"connecting" | "live" | "lost">("connecting");
  const [error, setError] = useState("");
  /** Our own move, shown straight away while the server confirms it. */
  const [pending, setPending] = useState<{ after: number; move: number } | null>(null);
  const { id } = initial;

  const receive = useCallback(
    (incoming: MatchUpdate) => setMatch((current) => latest(current, incoming)),
    [],
  );

  const load = useCallback(async () => {
    const { data } = await createClient()
      .from("matches")
      .select(COLUMNS)
      .eq("id", id)
      .maybeSingle<MatchRow>();
    if (data) receive(fromRow(data));
  }, [id, receive]);

  useEffect(() => {
    const supabase = createClient();
    let stopped = false;
    const channel = supabase
      .channel(`match:${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "matches", filter: `id=eq.${id}` },
        (change) => receive(fromRow(change.new as MatchRow)),
      )
      // Sent once changes are really flowing. Catch up on anything before that.
      .on("system", {}, ({ extension, status }) => {
        if (extension === "postgres_changes" && status === "ok") void load();
      });

    // Row security needs the player's token before the channel opens.
    void supabase.realtime.setAuth().then(() => {
      if (stopped) return;
      channel.subscribe((status) => {
        if (stopped) return;
        setConnection(status === "SUBSCRIBED" ? "live" : "lost");
        if (status === "SUBSCRIBED") void load();
      });
    });

    // Phones suspend the connection in the background.
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [id, load, receive]);

  const played = match.moves.length;
  const game = useMemo(
    () =>
      replay(
        pending?.after === played ? [...match.moves, pending.move] : match.moves,
        match.deck,
      ),
    [match.moves, match.deck, pending, played],
  );
  const side: Player = playerId === match.hostId ? X : O;
  // After a card it's still our turn, so wait for the server to confirm it.
  const confirming = pending?.after === played;
  const canPlay =
    match.guestId !== null && game.outcome === EMPTY && game.turn === side && !confirming;

  // Realtime can't tell us which card we drew, only that we did.
  const drewCard = game.cards
    ? handOf(game.cards, side).some((slot) => !game.cards?.deck[slot])
    : false;
  useEffect(() => {
    if (!drewCard) return;
    let stopped = false;
    loadMatch(id).then(
      (incoming) => {
        if (incoming && !stopped) receive(incoming);
      },
      () => {}, // The next move tries again.
    );
    return () => {
      stopped = true;
    };
  }, [drewCard, id, played, receive]);

  async function submit(move: number) {
    if (!canPlay || !isLegal(game, move)) return;
    setError("");
    setPending({ after: played, move });
    try {
      const result = await playMove(id, move);
      if ("match" in result) return receive(result.match);
      setError(result.error);
    } catch {
      setError("That move didn't go through. Check your connection and try again.");
    }
    setPending(null);
    void load();
  }

  // A stable callback, so memoized cells don't re-render on every move.
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  });
  const playCell = useCallback((move: number) => void submitRef.current(move), []);

  return { match, game, side, canPlay, connection, error, playCell };
}
