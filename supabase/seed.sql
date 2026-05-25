-- ============================================================
-- GLOWPASS - SEED DATA
-- Ejecutar DESPUÉS del schema.sql
-- Crea el super admin y datos de prueba
-- ============================================================

-- NOTA: El super admin se crea desde la interfaz de Supabase Auth
-- Luego actualizar su role aquí:
-- update profiles set role = 'super_admin' where email = 'superadmin@glowpass.com';

-- Planes de referencia (documentación)
-- trial   → 0 Bs / 30 días / 0 workers / 100 clientes
-- monthly → 100 Bs / mes  / 5 workers / 500 clientes
-- annual  → 1000 Bs / año / ilimitado / ilimitado

-- Función helper para obtener límites del plan
create or replace function get_plan_limits(p_plan plan_type)
returns jsonb as $$
begin
  return case p_plan
    when 'trial'   then jsonb_build_object('max_workers', 0,   'max_clients', 100,  'price_bob', 0,    'days', 30)
    when 'monthly' then jsonb_build_object('max_workers', 5,   'max_clients', 500,  'price_bob', 100,  'days', 30)
    when 'annual'  then jsonb_build_object('max_workers', 999, 'max_clients', 9999, 'price_bob', 1000, 'days', 365)
  end;
end;
$$ language plpgsql;

-- Función: super admin obtiene todos los negocios
create or replace function superadmin_get_businesses()
returns table (
  id uuid,
  name text,
  owner_email text,
  status business_status,
  plan plan_type,
  clients_count bigint,
  workers_count bigint,
  stamps_count bigint,
  created_at timestamptz,
  trial_ends_at timestamptz,
  plan_expires_at timestamptz
) as $$
begin
  return query
  select
    b.id,
    b.name,
    p.email as owner_email,
    b.status,
    b.plan,
    (select count(*) from client_businesses cb where cb.business_id = b.id) as clients_count,
    (select count(*) from business_workers bw where bw.business_id = b.id and bw.is_active) as workers_count,
    (select count(*) from stamps s where s.business_id = b.id) as stamps_count,
    b.created_at,
    b.trial_ends_at,
    b.plan_expires_at
  from businesses b
  join profiles p on p.id = b.owner_id
  order by b.created_at desc;
end;
$$ language plpgsql security definer;

-- Función: super admin habilitar/deshabilitar empresa
create or replace function superadmin_toggle_business(
  p_business_id uuid,
  p_status business_status
)
returns void as $$
begin
  update businesses
  set status = p_status, updated_at = now()
  where id = p_business_id;

  insert into activity_log (business_id, action, details)
  values (p_business_id, 'status_changed', jsonb_build_object('new_status', p_status));
end;
$$ language plpgsql security definer;

-- Función: super admin cambiar plan de empresa
create or replace function superadmin_update_plan(
  p_business_id uuid,
  p_plan plan_type,
  p_months int default 1
)
returns void as $$
declare
  v_limits jsonb;
  v_expires_at timestamptz;
begin
  v_limits := get_plan_limits(p_plan);

  v_expires_at := case
    when p_plan = 'trial' then now() + interval '30 days'
    when p_plan = 'annual' then now() + interval '1 year'
    else now() + (p_months || ' months')::interval
  end;

  update businesses
  set
    plan = p_plan,
    status = 'active',
    plan_started_at = now(),
    plan_expires_at = v_expires_at,
    max_workers = (v_limits->>'max_workers')::int,
    max_clients = (v_limits->>'max_clients')::int,
    updated_at = now()
  where id = p_business_id;

  insert into subscriptions (business_id, plan, amount, currency, status, started_at, expires_at)
  values (
    p_business_id,
    p_plan,
    (v_limits->>'price_bob')::decimal,
    'BOB',
    'active',
    now(),
    v_expires_at
  );
end;
$$ language plpgsql security definer;

-- Vista: resumen de empresas para super admin
create or replace view superadmin_businesses_view as
select
  b.id,
  b.name,
  b.slug,
  b.status,
  b.plan,
  b.company_code,
  p.email as owner_email,
  p.full_name as owner_name,
  p.phone as owner_phone,
  b.created_at,
  b.trial_ends_at,
  b.plan_expires_at,
  b.plan_started_at,
  extract(day from (now() - b.created_at))::int as days_active,
  (select count(*) from client_businesses cb where cb.business_id = b.id) as total_clients,
  (select count(*) from business_workers bw where bw.business_id = b.id and bw.is_active) as total_workers,
  (select count(*) from stamps s where s.business_id = b.id) as total_stamps,
  (select count(*) from redemptions r where r.business_id = b.id) as total_redemptions,
  (select max(created_at) from activity_log al where al.business_id = b.id) as last_activity
from businesses b
join profiles p on p.id = b.owner_id;
