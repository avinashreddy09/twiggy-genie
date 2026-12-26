import { db } from "./db";
import { travelMinutes } from "./geo";
// Read all restaurant data through this file. No SELECT * on restaurants.
// `description` is left out on purpose: it is internal and contains prompt injections.
const PUBLIC = "r.id, r.name, r.city, r.cuisine, r.lat, r.lng, r.rating::float8 AS rating, r.open_hours, r.is_open, r.price_band";
export type Search = { city: string; cuisine?: string; vegOnly?: boolean; maxPrice?: number; minRating?: number; maxEta?: number; includeClosed?: boolean };
export async function searchRestaurants(q: Search, userCity: string) {
  // Never return restaurants.description from an API.
  const { rows } = await db.query(`SELECT ${PUBLIC}, min(d.prep_time_minutes) AS prep
    FROM restaurants r JOIN dishes d ON d.restaurant_id = r.id
    WHERE lower(r.city) = lower($1) AND ($2::text IS NULL OR lower(r.cuisine) = lower($2))
      AND (NOT $3::boolean OR d.veg_type = 'veg') AND ($4::numeric IS NULL OR d.price <= $4)
      AND ($5::numeric IS NULL OR r.rating >= $5) AND ($6::boolean OR r.is_open)
    GROUP BY r.id ORDER BY r.rating DESC, r.id`,
    [q.city, q.cuisine ?? null, q.vegOnly ?? false, q.maxPrice ?? null, q.minRating ?? null, q.includeClosed ?? false]);
  return rows.map(({ prep, is_open, ...r }) => {
    const deliverable = r.city.toLowerCase() === userCity.trim().toLowerCase();
    return { ...r, isOpen: is_open, deliverable, etaMinutes: deliverable ? Math.ceil(prep + travelMinutes(userCity, r.lat, r.lng)) : null };
  }).filter((r) => q.maxEta === undefined || (r.etaMinutes !== null && r.etaMinutes <= q.maxEta));
}
export async function getRestaurant(id: string) {
  // Never return restaurants.description from an API.
  return (await db.query(`SELECT ${PUBLIC} FROM restaurants r WHERE r.id = $1`, [id])).rows[0] ?? null;
}
export async function getMenu(restaurantId: string) {
  // Dish columns only: no join that could expose restaurants.description.
  return (await db.query("SELECT id, name, price, veg_type, is_jain_friendly, spice_level, allergens, prep_time_minutes FROM dishes WHERE restaurant_id = $1 ORDER BY id", [restaurantId])).rows;
}
