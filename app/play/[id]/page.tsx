import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Invitation } from "@/components/online/invitation";
import { OnlineGame } from "@/components/online/online-game";
import { SiteHeader } from "@/components/site-header";
import { getPlayer } from "@/lib/auth";
import { connect } from "@/lib/db/connect";
import { Match } from "@/lib/db/match";
import { isMatchId } from "@/lib/online/link";

export const metadata: Metadata = { title: "Online game" };

export default function PlayPage({ params }: PageProps<"/play/[id]">) {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<p className="m-auto text-muted">Loading game…</p>}>
        <MatchView params={params} />
      </Suspense>
    </>
  );
}

async function MatchView({ params }: Pick<PageProps<"/play/[id]">, "params">) {
  const player = await getPlayer();
  const { id } = await params;
  if (!isMatchId(id)) notFound();

  await connect();
  const match = await Match.findForPlayer(id, player.id);
  if (!match) return <Invitation matchId={id} />;
  return <OnlineGame key={id} initial={match.toState(player.id)} playerId={player.id} />;
}
