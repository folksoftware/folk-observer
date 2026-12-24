import postgres from "postgres";

const url = process.env.SUPABASE_CONNECTION_STRING;

if (!url) {
  throw new Error("SUPABASE_CONNECTION_STRING is not set");
}

/**
 * Supabase Postgres, server-side only. The URL must be the session pooler:
 * the direct host is IPv6-only, which Vercel functions cannot reach, and
 * postgres.js pipelines queries, which the transaction pooler can mix up.
 *
 * One connection per process: the pooler allows 15 in all, each build worker is
 * a process, and a suspended function keeps its own because `idle_timeout`
 * cannot fire while it is frozen.
 */
export const sql = postgres(url, {
  ssl: "require",
  max: 1,
  idle_timeout: 20,
  onnotice: () => {},
});
