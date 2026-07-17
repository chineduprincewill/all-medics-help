/*
  # Provider Reviews and Indigent Support System

  1. New Tables
    - `provider_reviews`
      - `id` (uuid, primary key)
      - `reviewer_id` (uuid, references profiles)
      - `provider_id` (uuid, references profiles - healthcare providers)
      - `rating` (integer, 1-5)
      - `review_text` (text)
      - `visit_date` (date)
      - `would_recommend` (boolean)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      - `is_verified` (boolean) - verified by admin
      
    - `indigent_status_assessments`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `monthly_income` (numeric)
      - `household_size` (integer)
      - `employment_status` (text)
      - `has_health_insurance` (boolean)
      - `housing_status` (text)
      - `dependents_count` (integer)
      - `assessment_date` (date)
      - `status` (text) - pending, approved, denied, under_review
      - `admin_notes` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      
    - `indigent_support_requests`
      - `id` (uuid, primary key)
      - `assessment_id` (uuid, references indigent_status_assessments)
      - `user_id` (uuid, references profiles)
      - `request_type` (text) - medication_assistance, consultation_subsidy, lab_work_subsidy
      - `amount_requested` (numeric)
      - `justification` (text)
      - `supporting_documents` (jsonb)
      - `status` (text) - pending, approved, denied, fulfilled
      - `approved_amount` (numeric)
      - `admin_review_notes` (text)
      - `reviewed_by` (uuid, references admin_users)
      - `reviewed_at` (timestamptz)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Reviews: Users can create/read own reviews, providers can read reviews about them
    - Indigent assessments: Users can create/read own assessments, admins can manage all
    - Support requests: Users can create/read own requests, admins can manage all
*/

-- Provider Reviews Table
CREATE TABLE IF NOT EXISTS provider_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text text NOT NULL,
  visit_date date,
  would_recommend boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  is_verified boolean DEFAULT false,
  CONSTRAINT different_users CHECK (reviewer_id != provider_id)
);

CREATE INDEX IF NOT EXISTS idx_provider_reviews_provider ON provider_reviews(provider_id);
CREATE INDEX IF NOT EXISTS idx_provider_reviews_reviewer ON provider_reviews(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_provider_reviews_created ON provider_reviews(created_at DESC);

ALTER TABLE provider_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create reviews"
  ON provider_reviews FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reviewer_id);

CREATE POLICY "Users can read all reviews"
  ON provider_reviews FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own reviews"
  ON provider_reviews FOR UPDATE
  TO authenticated
  USING (auth.uid() = reviewer_id)
  WITH CHECK (auth.uid() = reviewer_id);

CREATE POLICY "Users can delete own reviews"
  ON provider_reviews FOR DELETE
  TO authenticated
  USING (auth.uid() = reviewer_id);

-- Indigent Status Assessments Table
CREATE TABLE IF NOT EXISTS indigent_status_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  monthly_income numeric(10,2) NOT NULL,
  household_size integer NOT NULL CHECK (household_size > 0),
  employment_status text NOT NULL CHECK (employment_status IN ('employed', 'unemployed', 'self_employed', 'student', 'retired', 'disabled')),
  has_health_insurance boolean DEFAULT false,
  housing_status text NOT NULL CHECK (housing_status IN ('owned', 'rented', 'family', 'homeless', 'subsidized')),
  dependents_count integer DEFAULT 0 CHECK (dependents_count >= 0),
  assessment_date date DEFAULT CURRENT_DATE,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied', 'under_review')),
  admin_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_indigent_assessments_user ON indigent_status_assessments(user_id);
CREATE INDEX IF NOT EXISTS idx_indigent_assessments_status ON indigent_status_assessments(status);
CREATE INDEX IF NOT EXISTS idx_indigent_assessments_date ON indigent_status_assessments(assessment_date DESC);

ALTER TABLE indigent_status_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create own assessments"
  ON indigent_status_assessments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read own assessments"
  ON indigent_status_assessments FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own pending assessments"
  ON indigent_status_assessments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND status = 'pending')
  WITH CHECK (auth.uid() = user_id);

-- Indigent Support Requests Table
CREATE TABLE IF NOT EXISTS indigent_support_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES indigent_status_assessments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  request_type text NOT NULL CHECK (request_type IN ('medication_assistance', 'consultation_subsidy', 'lab_work_subsidy', 'emergency_care', 'medical_supplies')),
  amount_requested numeric(10,2) NOT NULL CHECK (amount_requested > 0),
  justification text NOT NULL,
  supporting_documents jsonb DEFAULT '[]'::jsonb,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied', 'fulfilled')),
  approved_amount numeric(10,2),
  admin_review_notes text,
  reviewed_by uuid REFERENCES admin_users(id),
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_requests_user ON indigent_support_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_support_requests_assessment ON indigent_support_requests(assessment_id);
CREATE INDEX IF NOT EXISTS idx_support_requests_status ON indigent_support_requests(status);
CREATE INDEX IF NOT EXISTS idx_support_requests_created ON indigent_support_requests(created_at DESC);

ALTER TABLE indigent_support_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create own support requests"
  ON indigent_support_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read own support requests"
  ON indigent_support_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own pending requests"
  ON indigent_support_requests FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND status = 'pending')
  WITH CHECK (auth.uid() = user_id);

-- Functions to calculate poverty threshold and eligibility
CREATE OR REPLACE FUNCTION calculate_poverty_threshold(household_size integer)
RETURNS numeric AS $$
BEGIN
  -- Simple poverty threshold calculation (base + per person)
  -- Base for single person: 15000, add 5000 per additional person
  RETURN 15000 + ((household_size - 1) * 5000);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION is_eligible_for_indigent_support(
  p_monthly_income numeric,
  p_household_size integer
)
RETURNS boolean AS $$
DECLARE
  annual_income numeric;
  poverty_threshold numeric;
BEGIN
  annual_income := p_monthly_income * 12;
  poverty_threshold := calculate_poverty_threshold(p_household_size);
  
  -- Eligible if income is below 150% of poverty threshold
  RETURN annual_income < (poverty_threshold * 1.5);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to get provider average rating
CREATE OR REPLACE FUNCTION get_provider_rating(provider_uuid uuid)
RETURNS jsonb AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'average_rating', COALESCE(AVG(rating), 0),
    'total_reviews', COUNT(*),
    'five_star', COUNT(*) FILTER (WHERE rating = 5),
    'four_star', COUNT(*) FILTER (WHERE rating = 4),
    'three_star', COUNT(*) FILTER (WHERE rating = 3),
    'two_star', COUNT(*) FILTER (WHERE rating = 2),
    'one_star', COUNT(*) FILTER (WHERE rating = 1),
    'would_recommend_percentage', 
      CASE WHEN COUNT(*) > 0 
        THEN (COUNT(*) FILTER (WHERE would_recommend = true)::numeric / COUNT(*)::numeric * 100)
        ELSE 0 
      END
  ) INTO result
  FROM provider_reviews
  WHERE provider_id = provider_uuid;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql STABLE;

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_provider_reviews_updated_at
  BEFORE UPDATE ON provider_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_indigent_assessments_updated_at
  BEFORE UPDATE ON indigent_status_assessments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_support_requests_updated_at
  BEFORE UPDATE ON indigent_support_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
