CREATE TABLE IF NOT EXISTS shop_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  price_cents integer NOT NULL,
  measure text NOT NULL,
  summary text NOT NULL,
  description text NOT NULL,
  used_in_shop boolean NOT NULL DEFAULT false,
  shop_use text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT shop_products_slug_unique UNIQUE (slug),
  CONSTRAINT shop_products_category CHECK (category IN ('banho', 'brinquedo', 'comestivel', 'acessorio', 'higiene')),
  CONSTRAINT shop_products_price CHECK (price_cents > 0),
  CONSTRAINT shop_products_used CHECK (used_in_shop = false OR shop_use IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS shop_product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES shop_products(id) ON DELETE CASCADE,
  position integer NOT NULL,
  mime text NOT NULL,
  bytes bytea NOT NULL,
  is_card boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT shop_product_images_mime CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
  CONSTRAINT shop_product_images_position CHECK (position >= 0),
  CONSTRAINT shop_product_images_bytes CHECK (octet_length(bytes) BETWEEN 1 AND 3145728)
);

CREATE UNIQUE INDEX IF NOT EXISTS shop_product_images_one_card
  ON shop_product_images (product_id)
  WHERE is_card;
