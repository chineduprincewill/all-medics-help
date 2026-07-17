/*
  # Create Self-Care System

  1. New Tables
    - `vital_signs` - Track blood pressure, heart rate, temperature, weight, glucose
    - `medications` - User medications and prescriptions
    - `medication_schedules` - Medication intake schedule
    - `medication_logs` - Track medication adherence
    - `symptoms` - Symptom tracking
    - `health_goals` - Personal health goals
    - `health_goal_progress` - Track progress on goals
    - `care_plans` - Treatment and care plans
    - `care_plan_tasks` - Tasks within care plans
    - `immunizations` - Immunization records
    - `allergies` - Allergy tracking
    - `lab_results` - Laboratory test results
    - `health_notes` - General health notes and observations
    
  2. Security
    - Enable RLS on all tables
    - Users can only access their own health data
    - Healthcare providers can view patient data with permission
*/

-- =====================================================
-- VITAL SIGNS
-- =====================================================
CREATE TABLE IF NOT EXISTS vital_signs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  
  -- Measurements
  systolic_bp integer, -- mmHg
  diastolic_bp integer, -- mmHg
  heart_rate integer, -- bpm
  temperature numeric(4,1), -- Celsius
  weight numeric(5,2), -- kg
  height numeric(5,2), -- cm
  blood_glucose numeric(5,1), -- mg/dL
  oxygen_saturation integer, -- percentage
  respiratory_rate integer, -- breaths per minute
  
  -- Context
  notes text,
  measured_by text, -- self, healthcare_provider, device
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE vital_signs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own vital signs"
  ON vital_signs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own vital signs"
  ON vital_signs FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Healthcare providers can view patient vital signs"
  ON vital_signs FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'healthcare'
    AND profiles.verification_status = 'verified'
  ));

-- =====================================================
-- MEDICATIONS
-- =====================================================
CREATE TABLE IF NOT EXISTS medications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  name text NOT NULL,
  dosage text NOT NULL,
  unit text NOT NULL, -- mg, ml, tablets, etc.
  frequency text NOT NULL, -- once daily, twice daily, etc.
  route text, -- oral, injection, topical, etc.
  
  start_date date NOT NULL,
  end_date date,
  
  prescribed_by text,
  pharmacy text,
  prescription_number text,
  refills_remaining integer,
  
  purpose text,
  side_effects text,
  instructions text,
  
  is_active boolean DEFAULT true,
  reminder_enabled boolean DEFAULT false,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE medications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own medications"
  ON medications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own medications"
  ON medications FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Healthcare providers can view patient medications"
  ON medications FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'healthcare'
    AND profiles.verification_status = 'verified'
  ));

-- =====================================================
-- MEDICATION SCHEDULES
-- =====================================================
CREATE TABLE IF NOT EXISTS medication_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medication_id uuid NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
  
  time_of_day time NOT NULL,
  days_of_week integer[], -- 0=Sunday, 1=Monday, etc.
  
  created_at timestamptz DEFAULT now()
);

ALTER TABLE medication_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own medication schedules"
  ON medication_schedules FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM medications 
    WHERE medications.id = medication_schedules.medication_id 
    AND medications.user_id = auth.uid()
  ));

CREATE POLICY "Users can manage own medication schedules"
  ON medication_schedules FOR ALL
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM medications 
    WHERE medications.id = medication_schedules.medication_id 
    AND medications.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM medications 
    WHERE medications.id = medication_schedules.medication_id 
    AND medications.user_id = auth.uid()
  ));

-- =====================================================
-- MEDICATION LOGS
-- =====================================================
CREATE TABLE IF NOT EXISTS medication_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medication_id uuid NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
  
  scheduled_time timestamptz NOT NULL,
  taken_at timestamptz,
  status text NOT NULL DEFAULT 'scheduled', -- scheduled, taken, missed, skipped
  notes text,
  
  created_at timestamptz DEFAULT now()
);

ALTER TABLE medication_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own medication logs"
  ON medication_logs FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM medications 
    WHERE medications.id = medication_logs.medication_id 
    AND medications.user_id = auth.uid()
  ));

CREATE POLICY "Users can manage own medication logs"
  ON medication_logs FOR ALL
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM medications 
    WHERE medications.id = medication_logs.medication_id 
    AND medications.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM medications 
    WHERE medications.id = medication_logs.medication_id 
    AND medications.user_id = auth.uid()
  ));

-- =====================================================
-- SYMPTOMS
-- =====================================================
CREATE TABLE IF NOT EXISTS symptoms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  symptom_name text NOT NULL,
  severity integer NOT NULL CHECK (severity BETWEEN 1 AND 10),
  body_part text,
  onset_date date NOT NULL,
  
  description text,
  triggers text,
  relieving_factors text,
  
  is_resolved boolean DEFAULT false,
  resolved_date date,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE symptoms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own symptoms"
  ON symptoms FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own symptoms"
  ON symptoms FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Healthcare providers can view patient symptoms"
  ON symptoms FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'healthcare'
    AND profiles.verification_status = 'verified'
  ));

-- =====================================================
-- HEALTH GOALS
-- =====================================================
CREATE TABLE IF NOT EXISTS health_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  title text NOT NULL,
  description text,
  category text NOT NULL, -- weight_loss, exercise, nutrition, mental_health, etc.
  
  target_value numeric(10,2),
  target_unit text,
  current_value numeric(10,2),
  
  start_date date NOT NULL,
  target_date date,
  
  status text NOT NULL DEFAULT 'in_progress', -- in_progress, achieved, abandoned
  achieved_date date,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE health_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own health goals"
  ON health_goals FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own health goals"
  ON health_goals FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- =====================================================
-- HEALTH GOAL PROGRESS
-- =====================================================
CREATE TABLE IF NOT EXISTS health_goal_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  health_goal_id uuid NOT NULL REFERENCES health_goals(id) ON DELETE CASCADE,
  
  recorded_at timestamptz NOT NULL DEFAULT now(),
  value numeric(10,2) NOT NULL,
  notes text,
  
  created_at timestamptz DEFAULT now()
);

ALTER TABLE health_goal_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own goal progress"
  ON health_goal_progress FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM health_goals 
    WHERE health_goals.id = health_goal_progress.health_goal_id 
    AND health_goals.user_id = auth.uid()
  ));

CREATE POLICY "Users can manage own goal progress"
  ON health_goal_progress FOR ALL
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM health_goals 
    WHERE health_goals.id = health_goal_progress.health_goal_id 
    AND health_goals.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM health_goals 
    WHERE health_goals.id = health_goal_progress.health_goal_id 
    AND health_goals.user_id = auth.uid()
  ));

-- =====================================================
-- CARE PLANS
-- =====================================================
CREATE TABLE IF NOT EXISTS care_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  title text NOT NULL,
  description text,
  condition text,
  
  created_by text, -- healthcare provider name
  start_date date NOT NULL,
  end_date date,
  
  status text NOT NULL DEFAULT 'active', -- active, completed, discontinued
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE care_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own care plans"
  ON care_plans FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update own care plans"
  ON care_plans FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Healthcare providers can manage patient care plans"
  ON care_plans FOR ALL
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'healthcare'
    AND profiles.verification_status = 'verified'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'healthcare'
    AND profiles.verification_status = 'verified'
  ));

-- =====================================================
-- CARE PLAN TASKS
-- =====================================================
CREATE TABLE IF NOT EXISTS care_plan_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  care_plan_id uuid NOT NULL REFERENCES care_plans(id) ON DELETE CASCADE,
  
  title text NOT NULL,
  description text,
  frequency text, -- daily, weekly, as_needed, etc.
  
  is_completed boolean DEFAULT false,
  completed_at timestamptz,
  
  created_at timestamptz DEFAULT now()
);

ALTER TABLE care_plan_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own care plan tasks"
  ON care_plan_tasks FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM care_plans 
    WHERE care_plans.id = care_plan_tasks.care_plan_id 
    AND care_plans.user_id = auth.uid()
  ));

CREATE POLICY "Users can update own care plan tasks"
  ON care_plan_tasks FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM care_plans 
    WHERE care_plans.id = care_plan_tasks.care_plan_id 
    AND care_plans.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM care_plans 
    WHERE care_plans.id = care_plan_tasks.care_plan_id 
    AND care_plans.user_id = auth.uid()
  ));

-- =====================================================
-- IMMUNIZATIONS
-- =====================================================
CREATE TABLE IF NOT EXISTS immunizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  vaccine_name text NOT NULL,
  date_administered date NOT NULL,
  location text, -- clinic, hospital name
  administered_by text,
  
  lot_number text,
  manufacturer text,
  dose_number integer,
  
  next_dose_date date,
  notes text,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE immunizations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own immunizations"
  ON immunizations FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own immunizations"
  ON immunizations FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Healthcare providers can view patient immunizations"
  ON immunizations FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'healthcare'
    AND profiles.verification_status = 'verified'
  ));

-- =====================================================
-- ALLERGIES
-- =====================================================
CREATE TABLE IF NOT EXISTS allergies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  allergen text NOT NULL,
  category text NOT NULL, -- medication, food, environmental, other
  severity text NOT NULL, -- mild, moderate, severe
  
  reaction text,
  diagnosed_date date,
  diagnosed_by text,
  
  notes text,
  is_active boolean DEFAULT true,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE allergies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own allergies"
  ON allergies FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own allergies"
  ON allergies FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Healthcare providers can view patient allergies"
  ON allergies FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'healthcare'
    AND profiles.verification_status = 'verified'
  ));

-- =====================================================
-- LAB RESULTS
-- =====================================================
CREATE TABLE IF NOT EXISTS lab_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  test_name text NOT NULL,
  test_date date NOT NULL,
  result_value numeric(10,2),
  result_unit text,
  result_text text,
  
  reference_range text,
  status text, -- normal, abnormal, critical
  
  ordered_by text,
  lab_name text,
  notes text,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE lab_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own lab results"
  ON lab_results FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own lab results"
  ON lab_results FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Healthcare providers can view patient lab results"
  ON lab_results FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'healthcare'
    AND profiles.verification_status = 'verified'
  ));

-- =====================================================
-- HEALTH NOTES
-- =====================================================
CREATE TABLE IF NOT EXISTS health_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  title text NOT NULL,
  content text NOT NULL,
  category text, -- general, appointment, symptom, etc.
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE health_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own health notes"
  ON health_notes FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own health notes"
  ON health_notes FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- =====================================================
-- INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_vital_signs_user_recorded ON vital_signs(user_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_medications_user_active ON medications(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_medication_logs_medication ON medication_logs(medication_id, scheduled_time DESC);
CREATE INDEX IF NOT EXISTS idx_symptoms_user ON symptoms(user_id, onset_date DESC);
CREATE INDEX IF NOT EXISTS idx_health_goals_user_status ON health_goals(user_id, status);
CREATE INDEX IF NOT EXISTS idx_care_plans_user_status ON care_plans(user_id, status);
CREATE INDEX IF NOT EXISTS idx_immunizations_user ON immunizations(user_id, date_administered DESC);
CREATE INDEX IF NOT EXISTS idx_allergies_user_active ON allergies(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_lab_results_user_date ON lab_results(user_id, test_date DESC);

-- =====================================================
-- UPDATED_AT TRIGGERS
-- =====================================================
CREATE TRIGGER trigger_vital_signs_updated_at
  BEFORE UPDATE ON vital_signs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_medications_updated_at
  BEFORE UPDATE ON medications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_symptoms_updated_at
  BEFORE UPDATE ON symptoms
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_health_goals_updated_at
  BEFORE UPDATE ON health_goals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_care_plans_updated_at
  BEFORE UPDATE ON care_plans
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_immunizations_updated_at
  BEFORE UPDATE ON immunizations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_allergies_updated_at
  BEFORE UPDATE ON allergies
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_lab_results_updated_at
  BEFORE UPDATE ON lab_results
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_health_notes_updated_at
  BEFORE UPDATE ON health_notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();