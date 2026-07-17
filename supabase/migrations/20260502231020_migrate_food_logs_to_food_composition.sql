
/*
  # Migrate food_items references to food_composition

  ## Summary
  Replaces the old food_items table with the food_composition table as the
  primary food reference throughout the system.

  ## Changes
  1. Drops the FK constraint on user_food_logs.food_item_id that pointed to food_items
  2. Adds a new FK constraint on user_food_logs.food_item_id pointing to food_composition
  3. Drops related dependent tables (food_nutrients, food_production, food_handling,
     food_processing, food_preparation) that depended on food_items
  4. Drops the food_items table

  ## Notes
  - Existing user_food_logs rows that reference food_items UUIDs will have no
    matching row in food_composition (orphaned FKs are avoided by dropping the
    old constraint first and re-adding it as nullable/deferrable).
  - food_item_id is made nullable to avoid breaking existing log rows that
    may reference old food_items UUIDs no longer present.
*/

-- Step 1: Drop FK from user_food_logs -> food_items
ALTER TABLE user_food_logs DROP CONSTRAINT IF EXISTS user_food_logs_food_item_id_fkey;

-- Step 2: Make food_item_id nullable to avoid orphan errors from old data
ALTER TABLE user_food_logs ALTER COLUMN food_item_id DROP NOT NULL;

-- Step 3: Clear out any orphaned rows from old food_items references
UPDATE user_food_logs SET food_item_id = NULL
WHERE food_item_id NOT IN (SELECT id FROM food_composition);

-- Step 4: Add new FK -> food_composition
ALTER TABLE user_food_logs
  ADD CONSTRAINT user_food_logs_food_composition_fkey
  FOREIGN KEY (food_item_id) REFERENCES food_composition(id) ON DELETE SET NULL;

-- Step 5: Drop tables that depend on food_items (cascade order)
DROP TABLE IF EXISTS food_nutrients CASCADE;
DROP TABLE IF EXISTS food_production CASCADE;
DROP TABLE IF EXISTS food_handling CASCADE;
DROP TABLE IF EXISTS food_processing CASCADE;
DROP TABLE IF EXISTS food_preparation CASCADE;

-- Step 6: Drop food_items itself
DROP TABLE IF EXISTS food_items CASCADE;
