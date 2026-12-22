/** Stands in for Supabase Auth's HTTP API, so the real client library runs. */
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase.test";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-key";

// The client needs a WebSocket class to exist. Next adds one on Node 20; auth
// never opens it.
globalThis.WebSocket ??= class {} as unknown as typeof WebSocket;

export const SESSION_COOKIE = "sb-supabase-auth-token";

type User = { id: string; email: string; user_metadata: Record<string, string> };
type Call = { path: string; params: URLSearchParams; body: Record<string, string> };

const PLAYER: User = {
  id: "player-1",
  email: "ada@example.com",
  user_metadata: { full_name: "Ada Lovelace" },
};

export const supabase = {
  user: PLAYER,
  validCode: "good-code",
  /** Whether Supabase still recognises the player's tokens. */
  acceptsTokens: true,
  calls: [] as Call[],

  reset() {
    this.user = PLAYER;
    this.acceptsTokens = true;
    this.calls = [];
  },

  callsTo(path: string) {
    return this.calls.filter((call) => call.path === path);
  },

  session(expiresIn = 3600) {
    const now = Math.floor(Date.now() / 1000);
    const encode = (value: object) =>
      Buffer.from(JSON.stringify(value)).toString("base64url");
    const claims = {
      sub: this.user.id,
      email: this.user.email,
      user_metadata: this.user.user_metadata,
      iat: now - 3600,
      exp: now + expiresIn,
    };
    return {
      // HS256, so the client asks Supabase to verify it instead of a key set.
      access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}.${encode({})}`,
      refresh_token: "refresh-token",
      token_type: "bearer",
      expires_in: expiresIn,
      expires_at: now + expiresIn,
      user: this.user,
    };
  },

  /** The session cookie as @supabase/ssr stores it. */
  sessionCookie(expiresIn?: number) {
    const json = JSON.stringify(this.session(expiresIn));
    return `base64-${Buffer.from(json).toString("base64url")}`;
  },
};

const failure = (status: number, code: string) =>
  Response.json({ code, error_code: code, msg: code }, { status });

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  const path = url.pathname.replace("/auth/v1", "");
  const body = init?.body ? JSON.parse(String(init.body)) : {};
  supabase.calls.push({ path, params: url.searchParams, body });

  switch (path) {
    case "/token": {
      const ok =
        url.searchParams.get("grant_type") === "pkce"
          ? body.auth_code === supabase.validCode && Boolean(body.code_verifier)
          : supabase.acceptsTokens && body.refresh_token === "refresh-token";
      return ok ? Response.json(supabase.session()) : failure(400, "bad_grant");
    }
    case "/user":
      return supabase.acceptsTokens
        ? Response.json(supabase.user)
        : failure(403, "bad_jwt");
    case "/logout":
      return new Response(null, { status: 204 });
    default:
      throw new Error(`Unexpected request to ${url}`);
  }
};
