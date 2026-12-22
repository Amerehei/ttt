import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "./supabase/server";

export type Player = { id: string; name: string };

/** The signed-in player. Sends anyone without a verified session to /login. */
export async function getPlayer(): Promise<Player> {
  // Verifying the session needs the clock and network, so never prerender it.
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/login");

  const { sub, email, user_metadata: meta } = data.claims;
  const name =
    meta?.full_name || meta?.name || meta?.user_name || email?.split("@")[0];
  return { id: sub, name: name || "Player" };
}
