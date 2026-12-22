import { browser } from "./helpers/next-request";
import { SESSION_COOKIE, supabase } from "./helpers/fake-supabase";

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { beforeEach, describe, it } from "node:test";
import { getURLFromRedirectError } from "next/dist/client/components/redirect";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { NextRequest } from "next/server";
import { signIn, signOut } from "../app/auth/actions";
import { GET as authCallback } from "../app/auth/callback/route";
import { getPlayer } from "../lib/auth";
import { proxy } from "../proxy";

const SITE = "https://ttt.test";

beforeEach(() => {
  supabase.reset();
  browser.cookies.clear();
  browser.origin = SITE;
});

/** Where `redirect()` sends the player. */
async function redirectFrom(run: () => Promise<unknown>): Promise<string> {
  try {
    await run();
  } catch (error) {
    if (isRedirectError(error)) return getURLFromRedirectError(error);
    throw error;
  }
  assert.fail("expected a redirect");
}

function clickProvider(provider?: string) {
  const form = new FormData();
  if (provider) form.set("provider", provider);
  return redirectFrom(() => signIn(form));
}

const request = (path: string) =>
  new NextRequest(SITE + path, { headers: { cookie: browser.cookieHeader() } });

/** Path the proxy redirects to, or null if it lets the request through. */
async function visit(path: string) {
  const response = await proxy(request(path));
  response.cookies.getAll().forEach((cookie) => browser.store(cookie));
  const location = response.headers.get("location");
  return { response, redirect: location && location.replace(SITE, "") };
}

async function returnFromProvider(query: string) {
  const response = await authCallback(request(`/auth/callback?${query}`));
  return response.headers.get("location")?.replace(SITE, "");
}

const hasSession = () =>
  [...browser.cookies.keys()].some((name) => name.startsWith(SESSION_COOKIE) && !name.includes("verifier"));

describe("starting sign-in", () => {
  for (const provider of ["google", "github"]) {
    it(`sends the player to ${provider} and back to this site`, async () => {
      const url = new URL(await clickProvider(provider));
      assert.equal(url.origin + url.pathname, "https://supabase.test/auth/v1/authorize");
      assert.equal(url.searchParams.get("provider"), provider);
      assert.equal(url.searchParams.get("redirect_to"), `${SITE}/auth/callback`);
      assert.ok(url.searchParams.get("code_challenge"));
    });
  }

  it("returns to whichever site the player started on", async () => {
    browser.origin = "http://localhost:3000";
    const url = new URL(await clickProvider("github"));
    assert.equal(url.searchParams.get("redirect_to"), "http://localhost:3000/auth/callback");
  });

  it("rejects providers the page doesn't offer", async () => {
    for (const provider of ["discord", "", undefined]) {
      assert.equal(await clickProvider(provider), "/login?error=failed");
    }
  });

  it("rejects a request without an origin", async () => {
    browser.origin = null;
    assert.equal(await clickProvider("google"), "/login?error=failed");
  });
});

describe("returning from the provider", () => {
  it("signs the player in and opens the game", async () => {
    const authorize = new URL(await clickProvider("google"));
    assert.equal(await returnFromProvider("code=good-code"), "/game");
    assert.ok(hasSession());

    // The secret kept in the browser must match the challenge sent earlier.
    const [exchange] = supabase.callsTo("/token");
    const challenge = createHash("sha256")
      .update(exchange.body.code_verifier)
      .digest("base64url");
    assert.equal(challenge, authorize.searchParams.get("code_challenge"));
  });

  it("shows an error when Supabase rejects the code", async (t) => {
    t.mock.method(console, "error", () => {});
    await clickProvider("google");
    assert.equal(await returnFromProvider("code=wrong"), "/login?error=failed");
    assert.equal(hasSession(), false);
  });

  it("rejects a code this browser never asked for", async (t) => {
    t.mock.method(console, "error", () => {});
    assert.equal(await returnFromProvider("code=good-code"), "/login?error=failed");
    assert.equal(hasSession(), false);
  });

  it("tells a cancelled sign-in apart from a failed one", async () => {
    assert.equal(await returnFromProvider("error=access_denied"), "/login?error=cancelled");
    assert.equal(await returnFromProvider("error=server_error"), "/login?error=failed");
    assert.equal(await returnFromProvider(""), "/login?error=failed");
  });
});

describe("page access", () => {
  it("sends signed-out visitors to the login page", async () => {
    assert.equal((await visit("/")).redirect, "/login");
    assert.equal((await visit("/game")).redirect, "/login");
    assert.equal((await visit("/login")).redirect, null);
  });

  it("sends signed-in players to the game", async () => {
    browser.cookies.set(SESSION_COOKIE, supabase.sessionCookie());
    assert.equal((await visit("/")).redirect, "/game");
    assert.equal((await visit("/login")).redirect, "/game");
    assert.equal((await visit("/game")).redirect, null);
  });

  it("doesn't trust a session cookie that Supabase rejects", async () => {
    browser.cookies.set(SESSION_COOKIE, supabase.sessionCookie());
    supabase.acceptsTokens = false;
    assert.equal((await visit("/game")).redirect, "/login");
  });

  it("renews an expired session and keeps it through a redirect", async () => {
    const expired = supabase.sessionCookie(-60);
    browser.cookies.set(SESSION_COOKIE, expired);
    const { response, redirect } = await visit("/");
    assert.equal(redirect, "/game");
    assert.equal(supabase.callsTo("/token")[0].params.get("grant_type"), "refresh_token");
    assert.ok(hasSession());
    assert.notEqual(browser.cookies.get(SESSION_COOKIE), expired);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  });

  it("signs out a player whose expired session can't be renewed", async () => {
    browser.cookies.set(SESSION_COOKIE, supabase.sessionCookie(-60));
    supabase.acceptsTokens = false;
    assert.equal((await visit("/game")).redirect, "/login");
    assert.equal(hasSession(), false);
  });
});

describe("invite links", () => {
  const INVITE = "/play/0b54ad0c-7d8e-4c1f-9a51-3c8f1d6e2b7a";

  it("bring the player back after signing in, once", async () => {
    assert.equal((await visit(INVITE)).redirect, "/login");
    await clickProvider("github");
    const response = await authCallback(request("/auth/callback?code=good-code"));
    assert.equal(response.headers.get("location"), SITE + INVITE);
    assert.equal(response.cookies.get("return_to")?.value, "");
    assert.equal((await visit(INVITE)).redirect, null);
  });

  it("can't be used to send players anywhere else", async () => {
    for (const path of ["https://evil.test", "//evil.test", "/play/../../evil", `${INVITE}/x`]) {
      browser.cookies.clear();
      browser.cookies.set("return_to", encodeURIComponent(path));
      await clickProvider("github");
      assert.equal(await returnFromProvider("code=good-code"), "/game", path);
    }
  });
});

describe("the signed-in player", () => {
  const playerNamed = (user_metadata: Record<string, string>) => {
    supabase.user = { id: "player-1", email: "ada@example.com", user_metadata };
    browser.cookies.set(SESSION_COOKIE, supabase.sessionCookie());
    return getPlayer();
  };

  it("uses the best name the provider gave", async () => {
    assert.deepEqual(await playerNamed({ full_name: "Ada Lovelace", user_name: "ada" }), {
      id: "player-1",
      name: "Ada Lovelace",
    });
    assert.equal((await playerNamed({ user_name: "ada-l" })).name, "ada-l");
    // Not "ada", from the email address: opponents see this name.
    assert.equal((await playerNamed({})).name, "Player");
  });

  it("is sent to the login page without a valid session", async () => {
    assert.equal(await redirectFrom(getPlayer), "/login");
    browser.cookies.set(SESSION_COOKIE, supabase.sessionCookie());
    supabase.acceptsTokens = false;
    assert.equal(await redirectFrom(getPlayer), "/login");
  });
});

describe("signing out", () => {
  it("ends this session only and locks the game again", async () => {
    await clickProvider("github");
    await returnFromProvider("code=good-code");
    assert.equal((await visit("/game")).redirect, null);

    assert.equal(await redirectFrom(signOut), "/login");
    assert.equal(supabase.callsTo("/logout")[0].params.get("scope"), "local");
    assert.equal(hasSession(), false);
    assert.equal((await visit("/game")).redirect, "/login");
  });
});
