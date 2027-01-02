import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { openPool } from "../src/db/pool";
import * as schema from "../src/db/schema";
import { seed } from "../src/db/seed";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL before running the migration.");
  const client = openPool(url, 1);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "drizzle", migrationsSchema: "esg" });
  await seed(db);
  await client.end();
  console.log("Database is up to date.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
