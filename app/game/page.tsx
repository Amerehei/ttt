import type { Metadata } from "next";
import { Game } from "@/components/game/game";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Game" };

export default function GamePage() {
  return (
    <>
      <SiteHeader />
      <Game />
    </>
  );
}
