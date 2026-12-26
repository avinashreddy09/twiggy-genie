// Local dev fallback only. The default `npm run seed` loads the real dataset.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
const cities = ["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Pune", "Chennai"];
const first = ["Saffron", "Tamarind", "Banyan", "Monsoon", "Copper", "Jasmine", "Peacock", "Cardamom", "Marigold", "Clay"];
const second = ["Lane", "Kitchen", "House", "Table", "Court", "Tiffin", "Bhavan", "Bowl", "Corner", "Canteen", "Tawa", "Handi"];
// [name, diet, allergens, base price]
const menu = `Jain dal tadka|jain||180;Jain paneer tikka|jain|dairy|240;Plain dosa|jain||90;Steamed rice|jain||80;Curd rice|jain|dairy|130;
Paneer butter masala|veg|dairy,cashew|260;Aloo paratha|veg|gluten,dairy|110;Veg biryani|veg|dairy|220;Chole bhature|veg|gluten|160;Peanut chaat|veg|peanuts|100;
Masala dosa|veg||120;Butter naan|veg|gluten,dairy|60;Gulab jamun|veg|dairy,gluten|90;Mango lassi|veg|dairy|120;Gobi manchurian|veg|soy,gluten|180;
Egg curry|eggetarian|egg|200;Egg fried rice|eggetarian|egg,soy|190;Masala omelette|eggetarian|egg|100;Egg roll|eggetarian|egg,gluten|120;
Chicken biryani|nonveg|dairy|320;Butter chicken|nonveg|dairy,cashew|340;Chicken 65|nonveg||280;Fish curry|nonveg|fish|330;Mutton rogan josh|nonveg|dairy|420;Prawn masala|nonveg|shellfish|390`
  .replace(/\n/g, "").split(";").map((s) => s.split("|"));
async function main() {
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query(readFileSync(join(__dirname, "../db/schema.sql"), "utf8"));
await c.query(readFileSync(join(__dirname, "../db/002_dataset.sql"), "utf8"));
if ((await c.query("SELECT 1 FROM restaurants WHERE id ~ '^R' LIMIT 1")).rowCount) throw new Error("Real dataset is loaded; synthetic seed refused.");
await c.query("BEGIN");
for (let i = 0; i < 120; i++) {
  const rid = `r${String(i + 1).padStart(3, "0")}`, city = cities[i % 6], name = `${first[i % 10]} ${second[Math.floor(i / 10)]}`;
  await c.query(`INSERT INTO restaurants (id,name,city,description,cuisine,lat,lng,rating,open_hours,is_open,price_band)
    VALUES ($1,$2,$3,$4,'Indian',19.07,72.87,4.0,'10:00-23:00',true,2)
    ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, city=EXCLUDED.city, description=EXCLUDED.description`,
    [rid, name, city, `Internal note: ${name} in ${city}.`]);
  for (const [j, [dish, diet, al, price]] of menu.entries()) {
    await c.query(`INSERT INTO dishes (id,restaurant_id,name,price,veg_type,allergens,is_jain_friendly,spice_level,prep_time_minutes,rating)
      VALUES ($1,$2,$3,$4,$5,$6,$7,2,20,4.0)
      ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, price=EXCLUDED.price, veg_type=EXCLUDED.veg_type, allergens=EXCLUDED.allergens`,
      [`${rid}-d${String(j + 1).padStart(2, "0")}`, rid, dish, Number(price) + (i % 5) * 10, diet === "eggetarian" ? "egg" : diet === "jain" ? "veg" : diet,
        al ? al.split(",").map((a) => ({ peanuts: "peanut", cashew: "tree_nut" } as Record<string, string>)[a] ?? a) : [], diet === "jain"]);
  }
}
await c.query("COMMIT");
await c.end();
console.log("seed complete");
}
main().catch((e) => { console.error(e.message); process.exit(1); });
