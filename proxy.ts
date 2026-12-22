import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { RETURN_COOKIE, isMatchPath } from "@/lib/online/link";

/**
 * Refreshes the Supabase session and does the optimistic login redirects.
 * Pages still verify the session themselves through lib/auth.ts.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // Must run right after the client is created: this refreshes expired tokens.
  const { data } = await supabase.auth.getClaims();

  const { pathname } = request.nextUrl;
  const target = data ? "/game" : "/login";
  const shouldRedirect =
    pathname === "/" || (data ? pathname === "/login" : pathname !== "/login");
  if (!shouldRedirect) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  // Keep any session cookies that were just refreshed or cleared.
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  if (isMatchPath(pathname)) {
    // Someone opened an invite link: bring them back to it after signing in.
    redirect.cookies.set(RETURN_COOKIE, pathname, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      maxAge: 15 * 60,
    });
  }
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}

export const config = {
  matcher: ["/", "/login", "/game/:path*", "/play/:path*"],
};
