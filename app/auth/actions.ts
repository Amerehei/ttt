"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const PROVIDERS = ["google", "github"] as const;
export type Provider = (typeof PROVIDERS)[number];

export async function signIn(formData: FormData) {
  const provider = PROVIDERS.find((p) => p === formData.get("provider"));
  const origin = (await headers()).get("origin");
  if (!provider || !origin) redirect("/login?error=failed");

  const supabase = await createClient();
  // Supabase only honours redirectTo if it's in the project's allow list.
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${origin}/auth/callback` },
  });
  if (error || !data.url) redirect("/login?error=failed");

  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
