/*
  # Add Situational Indigent Status to Assessments

  1. Changes
    - Add `is_situational` column to `indigent_status_assessments`
    - Add `situation_description` column for details
    - Add `situation_duration` column for temporary hardship duration
    - Update eligibility function to consider situational factors

  2. Notes
    - Situational indigence: temporary financial hardship due to:
      - Medical emergency
      - Job loss
      - Natural disaster
      - Family crisis
      - Other temporary circumstances
*/

-- Add columns for situational indigent status
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'indigent_status_assessments' 
    AND column_name = 'is_situational'
  ) THEN
    ALTER TABLE indigent_status_assessments 
    ADD COLUMN is_situational boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'indigent_status_assessments' 
    AND column_name = 'situation_description'
  ) THEN
    ALTER TABLE indigent_status_assessments 
    ADD COLUMN situation_description text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'indigent_status_assessments' 
    AND column_name = 'situation_type'
  ) THEN
    ALTER TABLE indigent_status_assessments 
    ADD COLUMN situation_type text CHECK (situation_type IS NULL OR situation_type IN (
      'medical_emergency', 
      'job_loss', 
      'natural_disaster', 
      'family_crisis', 
      'other'
    ));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'indigent_status_assessments' 
    AND column_name = 'situation_duration_months'
  ) THEN
    ALTER TABLE indigent_status_assessments 
    ADD COLUMN situation_duration_months integer CHECK (situation_duration_months IS NULL OR situation_duration_months > 0);
  END IF;
END $$;

-- Update eligibility function to consider situational factors
CREATE OR REPLACE FUNCTION is_eligible_for_indigent_support(
  p_monthly_income numeric,
  p_household_size integer,
  p_is_situational boolean DEFAULT false
)
RETURNS boolean AS $$
DECLARE
  annual_income numeric;
  poverty_threshold numeric;
  eligibility_multiplier numeric;
BEGIN
  annual_income := p_monthly_income * 12;
  poverty_threshold := calculate_poverty_threshold(p_household_size);
  
  -- For situational indigence, use a higher threshold (200% vs 150%)
  IF p_is_situational THEN
    eligibility_multiplier := 2.0;
  ELSE
    eligibility_multiplier := 1.5;
  END IF;
  
  -- Eligible if income is below threshold percentage
  RETURN annual_income < (poverty_threshold * eligibility_multiplier);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Add comment explaining the situational indigence concept
COMMENT ON COLUMN indigent_status_assessments.is_situational IS 
'Indicates temporary financial hardship due to unforeseen circumstances (medical emergency, job loss, etc.)';

COMMENT ON COLUMN indigent_status_assessments.situation_type IS 
'Type of temporary situation causing financial hardship: medical_emergency, job_loss, natural_disaster, family_crisis, other';

COMMENT ON COLUMN indigent_status_assessments.situation_duration_months IS 
'Expected duration of the temporary financial hardship in months';
