ALTER TABLE products ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'NGN';
ALTER TABLE product_hmo_coverage ADD COLUMN IF NOT EXISTS logo_url text;
