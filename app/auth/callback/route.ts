import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Where Supabase sends the player back after they sign in with a provider. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/game", request.url));
    console.error("OAuth code exchange failed:", error.message);
  }

  const cancelled =
    request.nextUrl.searchParams.get("error") === "access_denied";
  return NextResponse.redirect(
    new URL(`/login?error=${cancelled ? "cancelled" : "failed"}`, request.url),
  );
}
