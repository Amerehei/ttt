import "server-only";
import * as pg from "pg";
import { DataSource } from "typeorm";
import { Match } from "./match";
import { SUPABASE_CA } from "./supabase-ca";

let connection: Promise<DataSource> | undefined;

/** Connects the entities to the database. Cheap to call on every request. */
export function connect(): Promise<DataSource> {
  connection ??= open().catch((error) => {
    connection = undefined; // Let the next request try again.
    throw error;
  });
  return connection;
}

async function open(): Promise<DataSource> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set; see .env.example");
  const { hostname } = new URL(url);

  return new DataSource({
    type: "postgres",
    driver: pg,
    url,
    ssl: hostname === "127.0.0.1" ? false : { ca: SUPABASE_CA },
    entities: [Match],
    // The schema belongs to supabase/migrations; TypeORM never changes it.
    synchronize: false,
    installExtensions: false,
    uuidExtension: "pgcrypto",
    // Each serverless instance has its own pool, so keep it small.
    extra: { max: 3 },
  }).initialize();
}
