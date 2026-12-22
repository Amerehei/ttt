import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const MIGRATIONS = join(__dirname, "../../supabase/migrations");

/** The parts of a Supabase database that our migrations rely on. */
const SUPABASE = `
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.jwt() returns jsonb language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as
    $$ select (auth.jwt() ->> 'sub')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  create publication supabase_realtime;
`;

/**
 * A real Postgres, in memory, with every migration applied. Sets DATABASE_URL
 * so that TypeORM connects to it.
 */
export async function startDatabase(port = 0) {
  const pg = await PGlite.create();
  await pg.exec(SUPABASE);
  for (const file of readdirSync(MIGRATIONS).sort()) {
    await pg.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
  }
  const server = new PGLiteSocketServer({ db: pg, host: "127.0.0.1", port, maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@${server.getServerConn()}/postgres`;

  return {
    pg,
    /** Runs a query with the access a player gets through Supabase's API. */
    async asBrowser<Row>(user: string | null, sql: string, params: unknown[] = []) {
      return pg.transaction(async (tx) => {
        await tx.query("select set_config('request.jwt.claims', $1, true)", [
          user ? JSON.stringify({ sub: user }) : "",
        ]);
        await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
        return (await tx.query<Row>(sql, params)).rows;
      });
    },
    async stop() {
      await server.stop();
      await pg.close();
    },
  };
}
