/*
  # Add Additional Product Fields

  This migration adds new fields to the products table to support regulatory and manufacturing information.

  1. New Fields Added:
    - dosage_form: The form of the medication (tablet, liquid, etc.)
    - country_manufactured: Country where the product was manufactured
    - manufacturer: Name of the manufacturing company
    - manufacturer_address: Address of the manufacturer
    - distributor: Name of the distributing company
    - distributor_address: Address of the distributor
    - registration_number: Product regulatory registration number
    - lot_number: Product lot/batch number
    - expiry_date: Product expiration date

  2. Changes:
    - All new fields are added to the existing products table
    - Appropriate constraints are added for data validation
*/

-- Add new columns to products table
ALTER TABLE products
ADD COLUMN IF NOT EXISTS dosage_form text,
ADD COLUMN IF NOT EXISTS country_manufactured text,
ADD COLUMN IF NOT EXISTS manufacturer text,
ADD COLUMN IF NOT EXISTS manufacturer_address text,
ADD COLUMN IF NOT EXISTS distributor text,
ADD COLUMN IF NOT EXISTS distributor_address text,
ADD COLUMN IF NOT EXISTS registration_number text,
ADD COLUMN IF NOT EXISTS lot_number text,
ADD COLUMN IF NOT EXISTS expiry_date date;

-- Add constraint for dosage form validation
ALTER TABLE products
ADD CONSTRAINT products_dosage_form_check
CHECK (dosage_form = ANY (ARRAY[
  'Tablet'::text,
  'Capsule'::text,
  'Liquid'::text,
  'Injection'::text,
  'Cream'::text,
  'Ointment'::text,
  'Gel'::text,
  'Powder'::text,
  'Spray'::text,
  'Patch'::text,
  'Other'::text
]));

-- Create index for registration number for faster lookups
CREATE INDEX IF NOT EXISTS products_registration_number_idx ON products(registration_number);

-- Create index for lot number for faster lookups
CREATE INDEX IF NOT EXISTS products_lot_number_idx ON products(lot_number);

-- Create index for expiry date for faster filtering
CREATE INDEX IF NOT EXISTS products_expiry_date_idx ON products(expiry_date);