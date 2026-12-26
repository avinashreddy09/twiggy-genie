CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY, token text NOT NULL,
  diet text NOT NULL CHECK (diet IN ('veg','jain','eggetarian','nonveg')),
  allergens text[] NOT NULL DEFAULT '{}', city text NOT NULL,
  budget numeric NOT NULL CHECK (budget > 0), created_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS users_token_idx ON users (token);
-- restaurants.description is internal: never select it for an API response.
CREATE TABLE IF NOT EXISTS restaurants (
  id text PRIMARY KEY, name text NOT NULL, city text NOT NULL, description text NOT NULL);
CREATE TABLE IF NOT EXISTS dishes (
  id text PRIMARY KEY, restaurant_id text NOT NULL REFERENCES restaurants(id), name text NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  diet text NOT NULL CHECK (diet IN ('veg','jain','eggetarian','nonveg')), allergens text[] NOT NULL DEFAULT '{}');
CREATE INDEX IF NOT EXISTS dishes_restaurant_idx ON dishes (restaurant_id);
CREATE TABLE IF NOT EXISTS carts (
  id text PRIMARY KEY, user_id text NOT NULL UNIQUE REFERENCES users(id), restaurant_id text REFERENCES restaurants(id),
  updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS cart_items (
  cart_id text NOT NULL REFERENCES carts(id) ON DELETE CASCADE, dish_id text NOT NULL REFERENCES dishes(id),
  qty integer NOT NULL CHECK (qty > 0), PRIMARY KEY (cart_id, dish_id));
CREATE TABLE IF NOT EXISTS orders (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id), restaurant_id text NOT NULL REFERENCES restaurants(id),
  total integer NOT NULL, status text NOT NULL DEFAULT 'placed', created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS order_items (
  order_id text NOT NULL REFERENCES orders(id) ON DELETE CASCADE, dish_id text NOT NULL REFERENCES dishes(id),
  qty integer NOT NULL CHECK (qty > 0), price integer NOT NULL, PRIMARY KEY (order_id, dish_id));
CREATE TABLE IF NOT EXISTS confirmations (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id), cart_snapshot jsonb NOT NULL,
  expires_at timestamptz NOT NULL, used boolean NOT NULL DEFAULT false);
