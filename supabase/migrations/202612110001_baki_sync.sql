-- Baki: tabla de sincronización entre dispositivos (celular <-> computador).
-- Ejecuta este script una sola vez en el SQL Editor de tu proyecto en Supabase.

create table if not exists public.baki_accounts (
  handle text primary key,
  account_id text not null,
  player_name text not null,
  pin_hash text not null,
  pin_salt text not null,
  account_json jsonb not null,
  progress_json jsonb not null,
  pet_json jsonb not null,
  stats_json jsonb not null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists baki_accounts_player_name_idx
  on public.baki_accounts (lower(player_name));

alter table public.baki_accounts enable row level security;

-- Acceso exclusivamente desde el servidor de Baki usando SUPABASE_SERVICE_ROLE_KEY
-- (service_role evita RLS y los estudiantes nunca tienen acceso directo a la tabla).
revoke all on public.baki_accounts from anon, authenticated;
