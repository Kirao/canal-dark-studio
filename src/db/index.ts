import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type DB = PostgresJsDatabase<typeof schema>;
const g = globalThis as unknown as { __db?: DB };

function getDb(): DB {
  if (!g.__db) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL não configurada. Veja o README.");
    }
    const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 5 });
    g.__db = drizzle(sql, { schema });
  }
  return g.__db;
}

/** Conexão preguiçosa: só conecta quando usada (evita erro no build sem DATABASE_URL). */
export const db = new Proxy({} as DB, {
  get(_t, prop) {
    const real = getDb();
    const v = Reflect.get(real, prop, real);
    return typeof v === "function" ? v.bind(real) : v;
  },
});
export * from "./schema";
