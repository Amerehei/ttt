/**
 * Lets server code run outside Next. `cookies()`, `headers()` and
 * `connection()` normally need a live request, so they read from here instead.
 * Import this before anything from the app.
 */
import Module, { createRequire } from "node:module";

const load = createRequire(__filename);

type Cookie = { name: string; value: string };

/** The browser's cookies, shared by every step of a test. */
export const browser = {
  cookies: new Map<string, string>(),
  origin: "https://ttt.test" as string | null,

  store(cookie: Cookie) {
    if (cookie.value === "") this.cookies.delete(cookie.name);
    else this.cookies.set(cookie.name, cookie.value);
  },

  cookieHeader() {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
  },
};

function stub(id: string, exports: Record<string, unknown>) {
  const actual = load(id) as object;
  load.cache[load.resolve(id)]!.exports = { ...actual, ...exports };
}

stub("next/headers", {
  cookies: async () => ({
    getAll: () => [...browser.cookies].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string) => browser.store({ name, value }),
  }),
  headers: async () => new Headers(browser.origin ? { origin: browser.origin } : {}),
});
stub("next/server", { connection: async () => {} });

// Next provides "server-only" itself, and it throws outside a server bundle.
const resolver = Module as unknown as {
  _resolveFilename: (id: string, ...rest: unknown[]) => string;
};
const resolve = resolver._resolveFilename;
resolver._resolveFilename = (id, ...rest) =>
  resolve(id === "server-only" ? "next/dist/compiled/server-only/empty" : id, ...rest);
