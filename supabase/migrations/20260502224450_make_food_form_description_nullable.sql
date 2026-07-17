
/*
  # Make food_form and description nullable in food_composition

  - Alters `food_form` column to remove NOT NULL constraint
  - Alters `description` column to remove NOT NULL constraint
*/

ALTER TABLE food_composition ALTER COLUMN food_form DROP NOT NULL;
ALTER TABLE food_composition ALTER COLUMN description DROP NOT NULL;
