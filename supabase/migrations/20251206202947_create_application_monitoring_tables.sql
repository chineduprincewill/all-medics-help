/*
  # Create Application Monitoring Tables
  
  1. New Tables
    - `system_metrics` - Store application performance metrics
    - `system_alerts` - Store system alerts and warnings
  
  2. Security
    - Enable RLS on all tables
    - Policies will be added for admin access only
*/

-- System Metrics Table
CREATE TABLE IF NOT EXISTS system_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_name TEXT NOT NULL,
  metric_value NUMERIC NOT NULL,
  metric_unit TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'healthy' CHECK (status IN ('healthy', 'warning', 'critical')),
  threshold_warning NUMERIC,
  threshold_critical NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE system_metrics ENABLE ROW LEVEL SECURITY;

-- System Alerts Table
CREATE TABLE IF NOT EXISTS system_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL CHECK (alert_type IN ('performance', 'security', 'error', 'warning')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE system_alerts ENABLE ROW LEVEL SECURITY;

-- Function to calculate and update application metrics
CREATE OR REPLACE FUNCTION update_application_metrics()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_total_users INTEGER;
  v_active_users INTEGER;
  v_total_appointments INTEGER;
  v_total_products INTEGER;
  v_error_rate NUMERIC;
BEGIN
  -- Get user metrics
  SELECT COUNT(*) INTO v_total_users FROM profiles;
  SELECT COUNT(*) INTO v_active_users 
  FROM profiles 
  WHERE last_login > now() - INTERVAL '1 hour';
  
  -- Get appointment metrics
  SELECT COUNT(*) INTO v_total_appointments FROM appointments;
  
  -- Get product metrics
  SELECT COUNT(*) INTO v_total_products FROM products;
  
  -- Calculate error rate (based on audit logs with pending status)
  SELECT 
    CASE 
      WHEN COUNT(*) > 0 THEN 
        (COUNT(*) FILTER (WHERE status = 'flagged')::NUMERIC / COUNT(*) * 100)
      ELSE 0 
    END
  INTO v_error_rate
  FROM audit_logs
  WHERE timestamp > now() - INTERVAL '1 hour';
  
  -- Update or insert metrics
  INSERT INTO system_metrics (metric_name, metric_value, metric_unit, threshold_warning, threshold_critical)
  VALUES 
    ('Active Users', v_active_users, 'users', 500, 900),
    ('Total Appointments', v_total_appointments, 'count', 1000, 5000),
    ('Total Products', v_total_products, 'count', 10000, 50000),
    ('Error Rate', COALESCE(v_error_rate, 0), '%', 2, 5)
  ON CONFLICT (metric_name) 
  DO UPDATE SET 
    metric_value = EXCLUDED.metric_value,
    status = CASE 
      WHEN EXCLUDED.metric_value >= system_metrics.threshold_critical THEN 'critical'
      WHEN EXCLUDED.metric_value >= system_metrics.threshold_warning THEN 'warning'
      ELSE 'healthy'
    END,
    updated_at = now();
END;
$$;

-- Add unique constraint for metric_name if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'system_metrics_metric_name_key'
  ) THEN
    ALTER TABLE system_metrics ADD CONSTRAINT system_metrics_metric_name_key UNIQUE (metric_name);
  END IF;
END $$;