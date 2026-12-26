import { readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
// Restaurant text is untrusted data: stored as-is through query parameters, never interpreted.
async function main() {
  const restaurants = read("data/restaurants.json"), dishes = read("data/dishes.json");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    await c.query("BEGIN");
    await c.query(read("db/schema.sql"));
    await c.query(read("db/002_dataset.sql"));
    await c.query(read("db/003_phase2.sql"));
    const upsert = async (table: string, cols: [string, string, string?][], json: string) => {
      const names = cols.map(([n]) => n);
      await c.query(`INSERT INTO ${table} (${names}) SELECT ${cols.map(([n, , src]) => src ?? n)}
        FROM jsonb_to_recordset($1::jsonb) AS x(${cols.map(([n, type, src]) => `${src ?? n} ${type}`)})
        ON CONFLICT (id) DO UPDATE SET ${names.slice(1).map((n) => `${n}=EXCLUDED.${n}`)}`, [json]);
    };
    await upsert("restaurants", [["id", "text"], ["name", "text"], ["city", "text"], ["description", "text"], ["cuisine", "text"], ["lat", "float8"], ["lng", "float8"],
      ["rating", "numeric"], ["open_hours", "text"], ["is_open", "boolean"], ["price_band", "int"]], restaurants);
    await upsert("dishes", [["id", "text"], ["restaurant_id", "text"], ["name", "text"], ["price", "int"], ["veg_type", "text"], ["allergens", "text[]"],
      ["is_jain_friendly", "boolean", "jain_friendly"], ["spice_level", "int"], ["prep_time_minutes", "int", "prep_minutes"], ["rating", "numeric"]], dishes);
    await c.query("COMMIT");
    console.log(`seed complete: ${JSON.parse(restaurants).length} restaurants, ${JSON.parse(dishes).length} dishes read`);
  } catch (e) { await c.query("ROLLBACK"); throw e; } finally { await c.end(); }
}
main().catch((e) => { console.error(e); process.exit(1); });
