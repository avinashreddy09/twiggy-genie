-- Remove synthetic rows (lowercase ids). Fails safely if an order references them.
DELETE FROM cart_items WHERE dish_id ~ '^r[0-9]{3}-d';
UPDATE carts SET restaurant_id = NULL WHERE restaurant_id ~ '^r[0-9]{3}$';
DELETE FROM dishes WHERE restaurant_id ~ '^r[0-9]{3}$';
DELETE FROM restaurants WHERE id ~ '^r[0-9]{3}$';
ALTER TABLE restaurants
  ADD COLUMN IF NOT EXISTS cuisine text NOT NULL,
  ADD COLUMN IF NOT EXISTS lat double precision NOT NULL,
  ADD COLUMN IF NOT EXISTS lng double precision NOT NULL,
  ADD COLUMN IF NOT EXISTS rating numeric(2,1) NOT NULL,
  ADD COLUMN IF NOT EXISTS open_hours text NOT NULL,
  ADD COLUMN IF NOT EXISTS is_open boolean NOT NULL,
  ADD COLUMN IF NOT EXISTS price_band smallint NOT NULL CHECK (price_band BETWEEN 1 AND 4);
ALTER TABLE dishes
  DROP COLUMN IF EXISTS diet,
  ADD COLUMN IF NOT EXISTS veg_type text NOT NULL CHECK (veg_type IN ('veg','egg','nonveg')),
  ADD COLUMN IF NOT EXISTS is_jain_friendly boolean NOT NULL,
  ADD COLUMN IF NOT EXISTS spice_level smallint NOT NULL CHECK (spice_level BETWEEN 0 AND 5),
  ADD COLUMN IF NOT EXISTS prep_time_minutes integer NOT NULL CHECK (prep_time_minutes > 0),
  ADD COLUMN IF NOT EXISTS rating numeric(2,1) NOT NULL;
