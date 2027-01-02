import { Pool } from "pg";

/**
 * Connections to Postgres, safe behind a transaction pooler such as Supabase's. Each query goes out whole and
 * one at a time. The `postgres` package sends a query in two halves, and the pooler could hand the second half
 * to a different connection, which left pages loading forever.
 */
export function openPool(address: string, max = 5) {
  const url = new URL(address);
  // Supabase signs its own certificate, so the connection is encrypted without checking who signed it.
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  url.searchParams.delete("sslmode");
  const pool = new Pool({
    connectionString: url.toString(), max, ssl: local ? false : { rejectUnauthorized: false },
    // Give up with an error page instead of waiting forever.
    connectionTimeoutMillis: 10_000, query_timeout: 35_000, idleTimeoutMillis: 10_000, keepAlive: true,
  });
  // A connection that drops while nobody uses it is replaced on the next query.
  pool.on("error", (error) => console.error("Database connection dropped:", error.message));
  return pool;
}
