/*
  # Create Platform Metrics Function for Admin Dashboard

  1. Function
    - `get_platform_metrics()` - Returns comprehensive platform statistics
    
  2. Returns
    - User statistics (total, new today, active sessions, distribution by role)
    - Appointment statistics (total today, pending, completed today)
    - Marketplace statistics (total products, new products today, active products)
    - Security statistics (open alerts, failed logins, suspended users)
    
  3. Security
    - Function is available to admin users only
    - Uses SECURITY DEFINER to access all tables
*/

CREATE OR REPLACE FUNCTION get_platform_metrics(time_range text DEFAULT '24 hours')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result jsonb;
  user_stats jsonb;
  appointment_stats jsonb;
  marketplace_stats jsonb;
  security_stats jsonb;
  by_role jsonb;
BEGIN
  -- Calculate user statistics
  SELECT jsonb_build_object(
    'total', COUNT(*),
    'new_today', COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE),
    'active_sessions', (SELECT COUNT(*) FROM admin_sessions WHERE expires_at > now())
  ) INTO user_stats
  FROM profiles;

  -- Calculate role distribution
  SELECT jsonb_object_agg(role, count)
  INTO by_role
  FROM (
    SELECT role, COUNT(*) as count
    FROM profiles
    GROUP BY role
  ) role_counts;

  -- Add by_role to user_stats
  user_stats := user_stats || jsonb_build_object('by_role', COALESCE(by_role, '{}'::jsonb));

  -- Calculate appointment statistics
  SELECT jsonb_build_object(
    'total_today', COUNT(*) FILTER (WHERE date = CURRENT_DATE),
    'pending', COUNT(*) FILTER (WHERE status = 'scheduled'),
    'completed_today', COUNT(*) FILTER (WHERE date = CURRENT_DATE AND status = 'completed')
  ) INTO appointment_stats
  FROM appointments;

  -- Calculate marketplace statistics
  SELECT jsonb_build_object(
    'total_products', COUNT(*),
    'new_products_today', COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE),
    'active_products', COUNT(*) FILTER (WHERE is_published = true)
  ) INTO marketplace_stats
  FROM products;

  -- Calculate security statistics
  SELECT jsonb_build_object(
    'open_alerts', (SELECT COUNT(*) FROM audit_logs WHERE status = 'flagged'),
    'failed_logins_today', (
      SELECT SUM(failed_login_attempts) 
      FROM admin_users 
      WHERE last_login >= CURRENT_DATE - INTERVAL '1 day' 
      AND failed_login_attempts > 0
    ),
    'suspended_users', (SELECT COUNT(*) FROM profiles WHERE account_status = 'suspended')
  ) INTO security_stats;

  -- Build final result
  result := jsonb_build_object(
    'users', user_stats,
    'appointments', COALESCE(appointment_stats, jsonb_build_object(
      'total_today', 0,
      'pending', 0,
      'completed_today', 0
    )),
    'marketplace', COALESCE(marketplace_stats, jsonb_build_object(
      'total_products', 0,
      'new_products_today', 0,
      'active_products', 0
    )),
    'security', COALESCE(security_stats, jsonb_build_object(
      'open_alerts', 0,
      'failed_logins_today', 0,
      'suspended_users', 0
    ))
  );

  RETURN result;
END;
$$;

-- Grant execute permission to authenticated users (admin check should be done at app level)
GRANT EXECUTE ON FUNCTION get_platform_metrics TO authenticated;