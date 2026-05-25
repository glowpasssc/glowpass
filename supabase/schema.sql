-- ============================================================
-- GLOWPASS - SCHEMA COMPLETO
-- Ejecutar en Supabase SQL Editor en orden
-- ============================================================

-- Extensiones necesarias
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================

create type user_role as enum ('super_admin', 'admin', 'worker', 'client');
create type plan_type as enum ('trial', 'monthly', 'annual');
create type business_status as enum ('active', 'inactive', 'suspended', 'trial');
create type subscription_status as enum ('active', 'expired', 'cancelled', 'trial');

-- ============================================================
-- TABLA: profiles (extiende auth.users de Supabase)
-- ============================================================

create table profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text unique not null,
  full_name text,
  avatar_url text,
  phone text,
  birth_date date,
  role user_role not null default 'client',
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- TABLA: businesses
-- ============================================================

create table businesses (
  id uuid default uuid_generate_v4() primary key,
  owner_id uuid references profiles(id) on delete cascade not null,
  name text not null,
  slug text unique not null,
  category text,
  description text,
  logo_url text,
  -- Personalización visual
  primary_color text default '#C4A0A0',
  secondary_color text default '#F5E6E6',
  accent_color text default '#8B5E5E',
  -- Configuración tarjeta
  stamp_icon text default 'sparkles',
  card_background_color text default '#FDF6F6',
  -- Info de contacto
  address text,
  phone text,
  email text,
  website text,
  instagram text,
  facebook text,
  tiktok text,
  -- Estado y plan
  status business_status default 'trial',
  plan plan_type default 'trial',
  -- Código de empresa para login de trabajadores
  company_code text unique not null,
  -- Límites según plan
  max_workers int default 0,
  max_clients int default 100,
  -- Timestamps de plan
  plan_started_at timestamptz default now(),
  plan_expires_at timestamptz,
  trial_ends_at timestamptz default (now() + interval '30 days'),
  -- Meta
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- TABLA: subscriptions (historial de pagos/planes)
-- ============================================================

create table subscriptions (
  id uuid default uuid_generate_v4() primary key,
  business_id uuid references businesses(id) on delete cascade not null,
  plan plan_type not null,
  amount decimal(10,2) not null,
  currency text default 'BOB',
  status subscription_status default 'active',
  started_at timestamptz default now(),
  expires_at timestamptz,
  notes text,
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- ============================================================
-- TABLA: business_workers (relación empresa-trabajador)
-- ============================================================

create table business_workers (
  id uuid default uuid_generate_v4() primary key,
  business_id uuid references businesses(id) on delete cascade not null,
  worker_id uuid references profiles(id) on delete cascade not null,
  is_active boolean default true,
  invited_at timestamptz default now(),
  joined_at timestamptz,
  unique(business_id, worker_id)
);

-- ============================================================
-- TABLA: loyalty_card_templates (configuración de recompensas)
-- ============================================================

create table loyalty_card_templates (
  id uuid default uuid_generate_v4() primary key,
  business_id uuid references businesses(id) on delete cascade not null,
  name text not null,
  description text,
  stamps_required int not null default 10,
  reward_description text not null,
  status text default 'active', -- active, draft, archived
  image_url text,
  sort_order int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- TABLA: client_businesses (relación cliente-empresa)
-- ============================================================

create table client_businesses (
  id uuid default uuid_generate_v4() primary key,
  client_id uuid references profiles(id) on delete cascade not null,
  business_id uuid references businesses(id) on delete cascade not null,
  -- Estado de la tarjeta actual
  current_card_number int default 1,
  current_stamps int default 0,
  -- Totales históricos
  total_stamps_ever int default 0,
  total_redemptions int default 0,
  -- Tier / membresía
  tier text default 'standard', -- standard, silver, gold, platinum
  -- Última visita
  last_visit_at timestamptz,
  enrolled_at timestamptz default now(),
  unique(client_id, business_id)
);

-- ============================================================
-- TABLA: stamps (historial de sellos)
-- ============================================================

create table stamps (
  id uuid default uuid_generate_v4() primary key,
  client_business_id uuid references client_businesses(id) on delete cascade not null,
  business_id uuid references businesses(id) not null,
  client_id uuid references profiles(id) not null,
  issued_by uuid references profiles(id), -- worker o admin que asignó
  -- Contexto de tarjeta
  card_number int not null,
  stamp_position int not null, -- posición en la tarjeta (1 al max)
  -- Meta
  notes text,
  issued_at timestamptz default now()
);

-- ============================================================
-- TABLA: redemptions (historial de canjes)
-- ============================================================

create table redemptions (
  id uuid default uuid_generate_v4() primary key,
  client_business_id uuid references client_businesses(id) on delete cascade not null,
  business_id uuid references businesses(id) not null,
  client_id uuid references profiles(id) not null,
  template_id uuid references loyalty_card_templates(id),
  approved_by uuid references profiles(id),
  -- Contexto
  card_number int not null,
  reward_description text not null,
  -- Estado
  status text default 'redeemed', -- redeemed, processing, cancelled
  redeemed_at timestamptz default now()
);

-- ============================================================
-- TABLA: business_settings (configuraciones extra del negocio)
-- ============================================================

create table business_settings (
  id uuid default uuid_generate_v4() primary key,
  business_id uuid references businesses(id) on delete cascade unique not null,
  -- Reglas de sellos
  stamps_per_visit int default 1,
  allow_multiple_stamps_per_day boolean default false,
  -- Bonos
  birthday_bonus_stamps int default 0,
  referral_bonus_stamps int default 0,
  first_visit_bonus_stamps int default 1,
  -- Notificaciones
  whatsapp_notifications boolean default false,
  email_notifications boolean default true,
  -- Mensajes personalizados
  welcome_message text default '¡Bienvenido a nuestro programa de fidelidad!',
  reward_message text default '¡Felicitaciones! Has ganado tu recompensa.',
  updated_at timestamptz default now()
);

-- ============================================================
-- TABLA: activity_log (log de actividades)
-- ============================================================

create table activity_log (
  id uuid default uuid_generate_v4() primary key,
  business_id uuid references businesses(id),
  actor_id uuid references profiles(id),
  client_id uuid references profiles(id),
  action text not null, -- 'stamp_issued', 'reward_redeemed', 'client_enrolled', etc.
  details jsonb default '{}',
  created_at timestamptz default now()
);

-- ============================================================
-- ÍNDICES para performance
-- ============================================================

create index idx_stamps_business_id on stamps(business_id);
create index idx_stamps_client_id on stamps(client_id);
create index idx_stamps_issued_at on stamps(issued_at);
create index idx_redemptions_business_id on redemptions(business_id);
create index idx_redemptions_client_id on redemptions(client_id);
create index idx_client_businesses_business on client_businesses(business_id);
create index idx_client_businesses_client on client_businesses(client_id);
create index idx_activity_log_business on activity_log(business_id);
create index idx_activity_log_created_at on activity_log(created_at);

-- ============================================================
-- FUNCIONES
-- ============================================================

-- Trigger: crear perfil automáticamente al registrarse
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- Función: generar código único de empresa
create or replace function generate_company_code(business_name text)
returns text as $$
declare
  code text;
  exists_count int;
  base text;
begin
  base := upper(regexp_replace(business_name, '[^a-zA-Z0-9]', '', 'g'));
  base := substring(base, 1, 4);
  if length(base) < 2 then base := 'GLOW'; end if;
  loop
    code := base || lpad(floor(random() * 9999 + 1000)::text, 4, '0');
    select count(*) into exists_count from businesses where company_code = code;
    exit when exists_count = 0;
  end loop;
  return code;
end;
$$ language plpgsql;

-- Función: procesar sello (asignar sello y verificar si completó tarjeta)
create or replace function issue_stamp(
  p_client_id uuid,
  p_business_id uuid,
  p_issued_by uuid,
  p_notes text default null
)
returns jsonb as $$
declare
  v_cb client_businesses%rowtype;
  v_template loyalty_card_templates%rowtype;
  v_new_stamps int;
  v_card_completed boolean := false;
  v_stamp_id uuid;
begin
  -- Obtener relación cliente-empresa
  select * into v_cb
  from client_businesses
  where client_id = p_client_id and business_id = p_business_id;

  if not found then
    -- Crear relación si no existe
    insert into client_businesses (client_id, business_id)
    values (p_client_id, p_business_id)
    returning * into v_cb;
  end if;

  -- Obtener template activo
  select * into v_template
  from loyalty_card_templates
  where business_id = p_business_id and status = 'active'
  order by sort_order
  limit 1;

  if not found then
    return jsonb_build_object('error', 'No hay template de tarjeta activo');
  end if;

  v_new_stamps := v_cb.current_stamps + 1;

  -- Insertar sello
  insert into stamps (
    client_business_id, business_id, client_id,
    issued_by, card_number, stamp_position, notes
  )
  values (
    v_cb.id, p_business_id, p_client_id,
    p_issued_by, v_cb.current_card_number, v_new_stamps, p_notes
  )
  returning id into v_stamp_id;

  -- Verificar si completó la tarjeta
  if v_new_stamps >= v_template.stamps_required then
    v_card_completed := true;
    -- Registrar canje
    insert into redemptions (
      client_business_id, business_id, client_id,
      template_id, approved_by, card_number, reward_description
    )
    values (
      v_cb.id, p_business_id, p_client_id,
      v_template.id, p_issued_by, v_cb.current_card_number, v_template.reward_description
    );
    -- Actualizar cliente: nueva tarjeta
    update client_businesses
    set
      current_stamps = 0,
      current_card_number = current_card_number + 1,
      total_stamps_ever = total_stamps_ever + v_new_stamps,
      total_redemptions = total_redemptions + 1,
      last_visit_at = now()
    where id = v_cb.id;
  else
    update client_businesses
    set
      current_stamps = v_new_stamps,
      total_stamps_ever = total_stamps_ever + 1,
      last_visit_at = now()
    where id = v_cb.id;
  end if;

  -- Log de actividad
  insert into activity_log (business_id, actor_id, client_id, action, details)
  values (
    p_business_id, p_issued_by, p_client_id,
    'stamp_issued',
    jsonb_build_object(
      'stamp_id', v_stamp_id,
      'card_completed', v_card_completed,
      'stamps_now', case when v_card_completed then 0 else v_new_stamps end
    )
  );

  return jsonb_build_object(
    'success', true,
    'stamp_id', v_stamp_id,
    'card_completed', v_card_completed,
    'current_stamps', case when v_card_completed then 0 else v_new_stamps end,
    'stamps_required', v_template.stamps_required,
    'reward', case when v_card_completed then v_template.reward_description else null end
  );
end;
$$ language plpgsql security definer;

-- Función: obtener estadísticas del negocio por mes
create or replace function get_business_stats(
  p_business_id uuid,
  p_year int default extract(year from now())::int,
  p_month int default extract(month from now())::int
)
returns jsonb as $$
declare
  v_start_date timestamptz;
  v_end_date timestamptz;
  v_stamps_count int;
  v_redemptions_count int;
  v_new_clients int;
  v_active_clients int;
begin
  v_start_date := make_timestamptz(p_year, p_month, 1, 0, 0, 0);
  v_end_date := v_start_date + interval '1 month';

  select count(*) into v_stamps_count
  from stamps
  where business_id = p_business_id
    and issued_at >= v_start_date and issued_at < v_end_date;

  select count(*) into v_redemptions_count
  from redemptions
  where business_id = p_business_id
    and redeemed_at >= v_start_date and redeemed_at < v_end_date;

  select count(*) into v_new_clients
  from client_businesses
  where business_id = p_business_id
    and enrolled_at >= v_start_date and enrolled_at < v_end_date;

  select count(distinct client_id) into v_active_clients
  from stamps
  where business_id = p_business_id
    and issued_at >= v_start_date and issued_at < v_end_date;

  return jsonb_build_object(
    'stamps_count', v_stamps_count,
    'redemptions_count', v_redemptions_count,
    'new_clients', v_new_clients,
    'active_clients', v_active_clients
  );
end;
$$ language plpgsql security definer;

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table profiles enable row level security;
alter table businesses enable row level security;
alter table business_workers enable row level security;
alter table loyalty_card_templates enable row level security;
alter table client_businesses enable row level security;
alter table stamps enable row level security;
alter table redemptions enable row level security;
alter table business_settings enable row level security;
alter table activity_log enable row level security;
alter table subscriptions enable row level security;

-- Profiles
create policy "Users can view own profile"
  on profiles for select using (auth.uid() = id);

create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);

-- Businesses: admin ve/edita su negocio
create policy "Admin manages own business"
  on businesses for all
  using (owner_id = auth.uid());

create policy "Workers can read their business"
  on businesses for select
  using (
    id in (
      select business_id from business_workers
      where worker_id = auth.uid() and is_active = true
    )
  );

create policy "Clients can read business"
  on businesses for select
  using (
    id in (
      select business_id from client_businesses
      where client_id = auth.uid()
    )
  );

-- Business workers
create policy "Admin manages workers"
  on business_workers for all
  using (
    business_id in (
      select id from businesses where owner_id = auth.uid()
    )
  );

create policy "Worker sees own records"
  on business_workers for select
  using (worker_id = auth.uid());

-- Loyalty templates
create policy "Admin manages templates"
  on loyalty_card_templates for all
  using (
    business_id in (
      select id from businesses where owner_id = auth.uid()
    )
  );

create policy "Workers can read templates"
  on loyalty_card_templates for select
  using (
    business_id in (
      select business_id from business_workers
      where worker_id = auth.uid() and is_active = true
    )
  );

create policy "Clients can read active templates"
  on loyalty_card_templates for select
  using (
    status = 'active' and
    business_id in (
      select business_id from client_businesses where client_id = auth.uid()
    )
  );

-- Client businesses
create policy "Client sees own cards"
  on client_businesses for select
  using (client_id = auth.uid());

create policy "Admin sees business clients"
  on client_businesses for all
  using (
    business_id in (
      select id from businesses where owner_id = auth.uid()
    )
  );

create policy "Worker sees business clients"
  on client_businesses for select
  using (
    business_id in (
      select business_id from business_workers
      where worker_id = auth.uid() and is_active = true
    )
  );

-- Stamps
create policy "Admin manages stamps"
  on stamps for all
  using (
    business_id in (
      select id from businesses where owner_id = auth.uid()
    )
  );

create policy "Worker issues stamps"
  on stamps for insert
  with check (
    business_id in (
      select business_id from business_workers
      where worker_id = auth.uid() and is_active = true
    )
  );

create policy "Worker reads stamps"
  on stamps for select
  using (
    business_id in (
      select business_id from business_workers
      where worker_id = auth.uid() and is_active = true
    )
  );

create policy "Client sees own stamps"
  on stamps for select
  using (client_id = auth.uid());

-- Redemptions (misma lógica que stamps)
create policy "Admin manages redemptions"
  on redemptions for all
  using (
    business_id in (
      select id from businesses where owner_id = auth.uid()
    )
  );

create policy "Client sees own redemptions"
  on redemptions for select
  using (client_id = auth.uid());

-- Business settings
create policy "Admin manages settings"
  on business_settings for all
  using (
    business_id in (
      select id from businesses where owner_id = auth.uid()
    )
  );

-- Activity log
create policy "Admin sees activity"
  on activity_log for select
  using (
    business_id in (
      select id from businesses where owner_id = auth.uid()
    )
  );

-- Subscriptions
create policy "Admin sees own subscriptions"
  on subscriptions for select
  using (
    business_id in (
      select id from businesses where owner_id = auth.uid()
    )
  );
