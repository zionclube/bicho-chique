ALTER TABLE "pets" ADD COLUMN IF NOT EXISTS "photo_mime" text;
ALTER TABLE "pets" ADD COLUMN IF NOT EXISTS "photo_bytes" bytea;

DO $$ BEGIN
  ALTER TABLE "pets" ADD CONSTRAINT "pets_photo_pair" CHECK (("photo_mime" IS NULL) = ("photo_bytes" IS NULL));
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "pets" ADD CONSTRAINT "pets_photo_mime" CHECK ("photo_mime" IS NULL OR "photo_mime" IN ('image/jpeg', 'image/png', 'image/webp'));
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "pets" ADD CONSTRAINT "pets_photo_size" CHECK ("photo_bytes" IS NULL OR octet_length("photo_bytes") BETWEEN 1 AND 3145728);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
