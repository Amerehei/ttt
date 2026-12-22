import { createBrowserClient } from "@supabase/ssr";

/** The browser's client, signed in through the session cookie. One per page. */
export const createClient = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
