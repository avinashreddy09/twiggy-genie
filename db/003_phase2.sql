ALTER TABLE orders ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE orders ALTER COLUMN status SET DEFAULT 'PLACED';
UPDATE orders SET status = upper(status) WHERE status <> upper(status);
ALTER TABLE confirmations ADD COLUMN IF NOT EXISTS is_override boolean NOT NULL DEFAULT false;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'order_items' AND column_name = 'price')
  THEN ALTER TABLE order_items RENAME COLUMN price TO price_at_order; END IF;
END $$;
