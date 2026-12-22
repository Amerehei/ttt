import { NextResponse, type NextRequest } from "next/server";
import { RETURN_COOKIE, isMatchPath } from "@/lib/online/link";
import { createClient } from "@/lib/supabase/server";

/** Where Supabase sends the player back after they sign in with a provider. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const returnTo = request.cookies.get(RETURN_COOKIE)?.value;
      const path = isMatchPath(returnTo) ? returnTo : "/game";
      const response = NextResponse.redirect(new URL(path, request.url));
      response.cookies.delete(RETURN_COOKIE);
      return response;
    }
    console.error("OAuth code exchange failed:", error.message);
  }

  const cancelled =
    request.nextUrl.searchParams.get("error") === "access_denied";
  return NextResponse.redirect(
    new URL(`/login?error=${cancelled ? "cancelled" : "failed"}`, request.url),
  );
}
