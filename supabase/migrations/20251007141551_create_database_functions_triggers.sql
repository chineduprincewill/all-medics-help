/*
  # Create Database Functions and Triggers

  1. Functions
    - `update_updated_at_column()` - Updates updated_at timestamp
    - `update_hmo_subscription_timestamp()` - Updates HMO subscription timestamp
    - `update_conversation_timestamp()` - Updates conversation timestamp
    - `update_product_stock_status()` - Updates product stock status based on inventory
    - `log_inventory_change()` - Logs inventory changes
    - `create_audit_log()` - Creates audit log entries for sensitive operations
    - `create_hmo_audit_log()` - Creates audit log specifically for HMO operations
    - `notify_hmo_provider()` - Notifies HMO provider of new subscriptions
    - `calculate_profile_completion_percentage()` - Calculates profile completion
    - `validate_emergency_contact()` - Validates emergency contact data

  2. Triggers
    - Apply update_updated_at_column to relevant tables
    - Apply audit logging to sensitive tables
    - Apply stock status updates to product_inventory
    - Apply HMO notifications
    - Apply profile completion calculation
*/

-- Function: Update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function: Update HMO subscription timestamp
CREATE OR REPLACE FUNCTION update_hmo_subscription_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function: Update conversation timestamp
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations
  SET updated_at = now()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function: Update product stock status
CREATE OR REPLACE FUNCTION update_product_stock_status()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE products
  SET stock_status = CASE
    WHEN NEW.quantity = 0 THEN 'out_of_stock'
    WHEN NEW.quantity <= NEW.low_stock_threshold THEN 'low_stock'
    ELSE 'in_stock'
  END
  WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function: Log inventory change
CREATE OR REPLACE FUNCTION log_inventory_change()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.quantity <> NEW.quantity THEN
    INSERT INTO audit_logs (
      action,
      entity_type,
      entity_id,
      user_id,
      user_role,
      details
    )
    SELECT
      'update',
      'product_inventory',
      NEW.id,
      auth.uid(),
      p.role,
      jsonb_build_object(
        'old_quantity', OLD.quantity,
        'new_quantity', NEW.quantity,
        'product_id', NEW.product_id
      )
    FROM profiles p
    WHERE p.id = auth.uid();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Create audit log
CREATE OR REPLACE FUNCTION create_audit_log()
RETURNS TRIGGER AS $$
DECLARE
  v_action text;
  v_details jsonb;
BEGIN
  -- Determine action type
  IF TG_OP = 'INSERT' THEN
    v_action := 'create';
    v_details := to_jsonb(NEW);
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := 'update';
    v_details := jsonb_build_object(
      'old', to_jsonb(OLD),
      'new', to_jsonb(NEW)
    );
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'delete';
    v_details := to_jsonb(OLD);
  END IF;

  -- Insert audit log
  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details
  )
  SELECT
    v_action,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    auth.uid(),
    p.role,
    v_details
  FROM profiles p
  WHERE p.id = auth.uid();

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Create HMO audit log
CREATE OR REPLACE FUNCTION create_hmo_audit_log()
RETURNS TRIGGER AS $$
DECLARE
  v_action text;
  v_details jsonb;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'create';
    v_details := to_jsonb(NEW);
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := 'update';
    v_details := jsonb_build_object(
      'old', to_jsonb(OLD),
      'new', to_jsonb(NEW),
      'status_changed', OLD.subscription_status <> NEW.subscription_status
    );
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'delete';
    v_details := to_jsonb(OLD);
  END IF;

  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details,
    status
  )
  SELECT
    v_action,
    'hmo_subscription',
    COALESCE(NEW.id, OLD.id),
    auth.uid(),
    p.role,
    v_details,
    'pending'
  FROM profiles p
  WHERE p.id = auth.uid();

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Notify HMO provider
CREATE OR REPLACE FUNCTION notify_hmo_provider()
RETURNS TRIGGER AS $$
BEGIN
  -- This function would typically send a notification
  -- For now, it's a placeholder for future implementation
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function: Calculate profile completion percentage
CREATE OR REPLACE FUNCTION calculate_profile_completion_percentage()
RETURNS TRIGGER AS $$
DECLARE
  v_total_fields integer := 0;
  v_completed_fields integer := 0;
BEGIN
  -- Count basic required fields
  v_total_fields := 10;
  
  IF NEW.first_name IS NOT NULL AND length(trim(NEW.first_name)) > 0 THEN
    v_completed_fields := v_completed_fields + 1;
  END IF;
  
  IF NEW.last_name IS NOT NULL AND length(trim(NEW.last_name)) > 0 THEN
    v_completed_fields := v_completed_fields + 1;
  END IF;
  
  IF NEW.phone_number IS NOT NULL AND length(trim(NEW.phone_number)) > 0 THEN
    v_completed_fields := v_completed_fields + 1;
  END IF;
  
  IF NEW.date_of_birth IS NOT NULL THEN
    v_completed_fields := v_completed_fields + 1;
  END IF;
  
  IF NEW.gender IS NOT NULL THEN
    v_completed_fields := v_completed_fields + 1;
  END IF;
  
  IF NEW.address IS NOT NULL AND length(trim(NEW.address)) > 0 THEN
    v_completed_fields := v_completed_fields + 1;
  END IF;
  
  IF NEW.city_id IS NOT NULL THEN
    v_completed_fields := v_completed_fields + 1;
  END IF;
  
  IF NEW.avatar_url IS NOT NULL AND length(trim(NEW.avatar_url)) > 0 THEN
    v_completed_fields := v_completed_fields + 1;
  END IF;
  
  IF NEW.emergency_contact IS NOT NULL AND NEW.emergency_contact != '{}'::jsonb THEN
    v_completed_fields := v_completed_fields + 1;
  END IF;
  
  IF NEW.terms_accepted = true THEN
    v_completed_fields := v_completed_fields + 1;
  END IF;
  
  -- Add role-specific fields for healthcare providers
  IF NEW.role = 'healthcare' THEN
    v_total_fields := v_total_fields + 3;
    
    IF NEW.specialization_id IS NOT NULL THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.license_number IS NOT NULL AND length(trim(NEW.license_number)) > 0 THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
    
    IF NEW.verification_status = 'verified' THEN
      v_completed_fields := v_completed_fields + 1;
    END IF;
  END IF;
  
  -- Calculate percentage
  NEW.profile_completion_percentage := (v_completed_fields * 100) / v_total_fields;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function: Validate emergency contact
CREATE OR REPLACE FUNCTION validate_emergency_contact()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.emergency_contact IS NOT NULL AND NEW.emergency_contact != '{}'::jsonb THEN
    IF NOT (NEW.emergency_contact ? 'name' AND NEW.emergency_contact ? 'phone') THEN
      RAISE EXCEPTION 'Emergency contact must have name and phone fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to tables

-- Update timestamps
DROP TRIGGER IF EXISTS update_products_timestamp ON products;
CREATE TRIGGER update_products_timestamp
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_product_categories_timestamp ON product_categories;
CREATE TRIGGER update_product_categories_timestamp
  BEFORE UPDATE ON product_categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_product_inventory_timestamp ON product_inventory;
CREATE TRIGGER update_product_inventory_timestamp
  BEFORE UPDATE ON product_inventory
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_hmo_subscription_timestamp ON hmo_subscriptions;
CREATE TRIGGER update_hmo_subscription_timestamp
  BEFORE UPDATE ON hmo_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_hmo_subscription_timestamp();

-- Conversation updates
DROP TRIGGER IF EXISTS update_conversation_timestamp ON messages;
CREATE TRIGGER update_conversation_timestamp
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_timestamp();

-- Stock status updates
DROP TRIGGER IF EXISTS update_stock_status ON product_inventory;
CREATE TRIGGER update_stock_status
  AFTER INSERT OR UPDATE ON product_inventory
  FOR EACH ROW
  EXECUTE FUNCTION update_product_stock_status();

-- Inventory logging
DROP TRIGGER IF EXISTS log_inventory_changes ON product_inventory;
CREATE TRIGGER log_inventory_changes
  AFTER INSERT OR UPDATE OR DELETE ON product_inventory
  FOR EACH ROW
  EXECUTE FUNCTION log_inventory_change();

-- Audit logging
DROP TRIGGER IF EXISTS audit_appointments ON appointments;
CREATE TRIGGER audit_appointments
  AFTER INSERT OR UPDATE OR DELETE ON appointments
  FOR EACH ROW
  EXECUTE FUNCTION create_audit_log();

DROP TRIGGER IF EXISTS audit_medical_records ON medical_records;
CREATE TRIGGER audit_medical_records
  AFTER INSERT OR UPDATE OR DELETE ON medical_records
  FOR EACH ROW
  EXECUTE FUNCTION create_audit_log();

DROP TRIGGER IF EXISTS audit_prescriptions ON prescriptions;
CREATE TRIGGER audit_prescriptions
  AFTER INSERT OR UPDATE OR DELETE ON prescriptions
  FOR EACH ROW
  EXECUTE FUNCTION create_audit_log();

DROP TRIGGER IF EXISTS audit_hmo_subscriptions ON hmo_subscriptions;
CREATE TRIGGER audit_hmo_subscriptions
  AFTER INSERT OR UPDATE OR DELETE ON hmo_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION create_hmo_audit_log();

-- HMO notifications
DROP TRIGGER IF EXISTS notify_hmo_provider_trigger ON hmo_subscriptions;
CREATE TRIGGER notify_hmo_provider_trigger
  AFTER INSERT OR UPDATE ON hmo_subscriptions
  FOR EACH ROW
  WHEN (NEW.subscription_status = 'pending_verification')
  EXECUTE FUNCTION notify_hmo_provider();

-- Profile completion
DROP TRIGGER IF EXISTS update_profile_completion_percentage ON profiles;
CREATE TRIGGER update_profile_completion_percentage
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION calculate_profile_completion_percentage();

-- Emergency contact validation
DROP TRIGGER IF EXISTS validate_emergency_contact_trigger ON profiles;
CREATE TRIGGER validate_emergency_contact_trigger
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION validate_emergency_contact();