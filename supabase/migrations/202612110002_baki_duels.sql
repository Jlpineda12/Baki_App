-- Baki: tabla de Duelos 1v1 (estilo Preguntados, solo entre estudiantes del mismo nivel CEFR).
-- Ejecuta este script una sola vez en el SQL Editor de tu proyecto en Supabase.

create table if not exists public.baki_duels (
  id text primary key,
  code text unique not null,
  level text not null,
  seed text not null,
  status text not null default 'waiting',
  challenger_handle text not null,
  opponent_handle text,
  challenger_json jsonb not null,
  opponent_json jsonb,
  challenger_score integer,
  opponent_score integer,
  challenger_rounds jsonb,
  opponent_rounds jsonb,
  winner_handle text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists baki_duels_challenger_idx on public.baki_duels (challenger_handle);
create index if not exists baki_duels_opponent_idx on public.baki_duels (opponent_handle);
create index if not exists baki_duels_level_idx on public.baki_duels (level);

alter table public.baki_duels enable row level security;

revoke all on public.baki_duels from anon, authenticated;
grant all on table public.baki_duels to service_role;
