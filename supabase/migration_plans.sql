-- ============================================================
-- GLOWPASS — Migración: Nuevos planes + solicitudes de cambio
-- Ejecutar en Supabase SQL Editor DESPUÉS del schema.sql original
-- ============================================================

-- 1. Actualizar enum de planes
-- (En Supabase no se puede modificar un enum directamente, se crea uno nuevo)
ALTER TABLE businesses ALTER COLUMN plan TYPE text;
DROP TYPE IF EXISTS plan_type CASCADE;
CREATE TYPE plan_type AS ENUM ('basic', 'pro', 'premium');
ALTER TABLE businesses ALTER COLUMN plan TYPE plan_type USING plan::plan_type;

-- 2. Agregar columnas nuevas a businesses
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS max_loyalty_programs int NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS is_trial boolean NOT NULL DEFAULT true;

-- Actualizar límites según plan actual para empresas existentes
UPDATE businesses SET
  max_loyalty_programs = CASE
    WHEN plan = 'basic'   THEN 1
    WHEN plan = 'pro'     THEN 2
    WHEN plan = 'premium' THEN 999
    ELSE 1
  END,
  max_workers = CASE
    WHEN plan = 'basic'   THEN 2
    WHEN plan = 'pro'     THEN 5
    WHEN plan = 'premium' THEN 999
    ELSE 0
  END,
  max_clients = CASE
    WHEN plan = 'basic'   THEN 100
    WHEN plan = 'pro'     THEN 300
    WHEN plan = 'premium' THEN 9999
    ELSE 100
  END;

-- 3. Actualizar tabla subscriptions con billing_type y approved_by
ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS billing_type text NOT NULL DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS approved_by uuid REFERENCES profiles(id);

-- 4. NUEVA TABLA: plan_change_requests
CREATE TABLE IF NOT EXISTS plan_change_requests (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  business_id uuid REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  requested_by uuid REFERENCES profiles(id) NOT NULL,
  current_plan plan_type NOT NULL,
  requested_plan plan_type NOT NULL,
  billing_type text NOT NULL DEFAULT 'monthly', -- 'monthly' | 'annual'
  status text NOT NULL DEFAULT 'pending',        -- 'pending' | 'approved' | 'rejected'
  admin_notes text,
  reviewed_by uuid REFERENCES profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_plan_requests_business ON plan_change_requests(business_id);
CREATE INDEX IF NOT EXISTS idx_plan_requests_status ON plan_change_requests(status);

-- RLS para plan_change_requests
ALTER TABLE plan_change_requests ENABLE ROW LEVEL SECURITY;

-- Admin puede ver y crear sus propias solicitudes
CREATE POLICY "Admin can view own requests"
  ON plan_change_requests FOR SELECT
  USING (
    business_id IN (
      SELECT id FROM businesses WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Admin can create request"
  ON plan_change_requests FOR INSERT
  WITH CHECK (
    requested_by = auth.uid() AND
    business_id IN (
      SELECT id FROM businesses WHERE owner_id = auth.uid()
    )
  );

-- 5. FUNCIÓN: Admin solicita cambio de plan
CREATE OR REPLACE FUNCTION request_plan_change(
  p_business_id uuid,
  p_requested_plan plan_type,
  p_billing_type text DEFAULT 'monthly'
)
RETURNS jsonb AS $$
DECLARE
  v_biz businesses%rowtype;
  v_pending_count int;
BEGIN
  -- Verificar que el negocio pertenece al usuario
  SELECT * INTO v_biz FROM businesses
  WHERE id = p_business_id AND owner_id = auth.uid();

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Negocio no encontrado');
  END IF;

  -- Verificar que no hay solicitudes pendientes
  SELECT COUNT(*) INTO v_pending_count
  FROM plan_change_requests
  WHERE business_id = p_business_id AND status = 'pending';

  IF v_pending_count > 0 THEN
    RETURN jsonb_build_object('error', 'Ya tienes una solicitud de cambio pendiente');
  END IF;

  -- Crear solicitud
  INSERT INTO plan_change_requests (
    business_id, requested_by, current_plan, requested_plan, billing_type
  ) VALUES (
    p_business_id, auth.uid(), v_biz.plan, p_requested_plan, p_billing_type
  );

  -- Log
  INSERT INTO activity_log (business_id, actor_id, action, details)
  VALUES (
    p_business_id, auth.uid(), 'plan_change_requested',
    jsonb_build_object('from', v_biz.plan, 'to', p_requested_plan, 'billing', p_billing_type)
  );

  RETURN jsonb_build_object('success', true, 'message', 'Solicitud enviada. El equipo GlowPass la revisará pronto.');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. FUNCIÓN: Super admin aprueba o rechaza solicitud
CREATE OR REPLACE FUNCTION superadmin_review_plan_request(
  p_request_id uuid,
  p_action text,   -- 'approve' | 'reject'
  p_notes text DEFAULT NULL
)
RETURNS jsonb AS $$
DECLARE
  v_req plan_change_requests%rowtype;
  v_limits jsonb;
  v_expires_at timestamptz;
  v_amount decimal;
BEGIN
  SELECT * INTO v_req FROM plan_change_requests WHERE id = p_request_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Solicitud no encontrada');
  END IF;

  IF v_req.status != 'pending' THEN
    RETURN jsonb_build_object('error', 'Solicitud ya fue procesada');
  END IF;

  IF p_action = 'approve' THEN
    -- Calcular vencimiento y monto según plan y tipo de facturación
    v_expires_at := CASE
      WHEN v_req.billing_type = 'annual' THEN now() + interval '1 year'
      ELSE now() + interval '30 days'
    END;

    v_amount := CASE
      WHEN v_req.requested_plan = 'basic'   AND v_req.billing_type = 'monthly' THEN 149
      WHEN v_req.requested_plan = 'basic'   AND v_req.billing_type = 'annual'  THEN 1490
      WHEN v_req.requested_plan = 'pro'     AND v_req.billing_type = 'monthly' THEN 299
      WHEN v_req.requested_plan = 'pro'     AND v_req.billing_type = 'annual'  THEN 2990
      WHEN v_req.requested_plan = 'premium' AND v_req.billing_type = 'monthly' THEN 499
      WHEN v_req.requested_plan = 'premium' AND v_req.billing_type = 'annual'  THEN 4990
      ELSE 149
    END;

    -- Actualizar negocio con el nuevo plan
    UPDATE businesses SET
      plan = v_req.requested_plan,
      status = 'active',
      is_trial = false,
      plan_started_at = now(),
      plan_expires_at = v_expires_at,
      trial_ends_at = NULL,
      max_workers = CASE
        WHEN v_req.requested_plan = 'basic'   THEN 2
        WHEN v_req.requested_plan = 'pro'     THEN 5
        WHEN v_req.requested_plan = 'premium' THEN 999
      END,
      max_clients = CASE
        WHEN v_req.requested_plan = 'basic'   THEN 100
        WHEN v_req.requested_plan = 'pro'     THEN 300
        WHEN v_req.requested_plan = 'premium' THEN 9999
      END,
      max_loyalty_programs = CASE
        WHEN v_req.requested_plan = 'basic'   THEN 1
        WHEN v_req.requested_plan = 'pro'     THEN 2
        WHEN v_req.requested_plan = 'premium' THEN 999
      END,
      updated_at = now()
    WHERE id = v_req.business_id;

    -- Crear suscripción
    INSERT INTO subscriptions (business_id, plan, amount, currency, billing_type, status, started_at, expires_at, approved_by)
    VALUES (v_req.business_id, v_req.requested_plan, v_amount, 'BOB', v_req.billing_type, 'active', now(), v_expires_at, auth.uid());

  END IF;

  -- Actualizar estado de la solicitud
  UPDATE plan_change_requests SET
    status = CASE WHEN p_action = 'approve' THEN 'approved' ELSE 'rejected' END,
    admin_notes = p_notes,
    reviewed_by = auth.uid(),
    reviewed_at = now()
  WHERE id = p_request_id;

  -- Log
  INSERT INTO activity_log (business_id, actor_id, action, details)
  VALUES (
    v_req.business_id, auth.uid(),
    CASE WHEN p_action = 'approve' THEN 'plan_approved' ELSE 'plan_rejected' END,
    jsonb_build_object('request_id', p_request_id, 'plan', v_req.requested_plan, 'notes', p_notes)
  );

  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. FUNCIÓN: Verificar límites antes de crear programa de fidelidad
CREATE OR REPLACE FUNCTION check_loyalty_program_limit(p_business_id uuid)
RETURNS jsonb AS $$
DECLARE
  v_biz businesses%rowtype;
  v_count int;
BEGIN
  SELECT * INTO v_biz FROM businesses WHERE id = p_business_id;
  SELECT COUNT(*) INTO v_count FROM loyalty_card_templates
  WHERE business_id = p_business_id AND status != 'archived';

  IF v_count >= v_biz.max_loyalty_programs THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'current', v_count,
      'max', v_biz.max_loyalty_programs,
      'plan', v_biz.plan,
      'message', 'Has alcanzado el límite de programas de tu plan. Solicita un upgrade para crear más.'
    );
  END IF;

  RETURN jsonb_build_object(
    'allowed', true,
    'current', v_count,
    'max', v_biz.max_loyalty_programs,
    'remaining', v_biz.max_loyalty_programs - v_count
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Vista de solicitudes para super admin
CREATE OR REPLACE VIEW superadmin_plan_requests_view AS
SELECT
  pcr.id,
  pcr.status,
  pcr.current_plan,
  pcr.requested_plan,
  pcr.billing_type,
  pcr.admin_notes,
  pcr.created_at,
  pcr.reviewed_at,
  b.id as business_id,
  b.name as business_name,
  b.company_code,
  p.email as owner_email,
  p.full_name as owner_name
FROM plan_change_requests pcr
JOIN businesses b ON b.id = pcr.business_id
JOIN profiles p ON p.id = pcr.requested_by
ORDER BY
  CASE pcr.status WHEN 'pending' THEN 0 ELSE 1 END,
  pcr.created_at DESC;
