-- LifeOS: схема аналітики життя.
-- Виконати один раз у Supabase → SQL Editor.
-- Кожен рядок належить користувачу (user_id) і закритий RLS.

create extension if not exists "pgcrypto";

-- 1. Сфери життя (великі бульбашки на карті)
create table if not exists public.life_areas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  key         text,
  title       text not null,
  color       text not null default '#2D9CF0',
  size        integer not null default 190,
  weight      numeric not null default 1,
  x           integer not null default 0,
  y           integer not null default 0,
  sort_index  integer not null default 0,
  created_at  timestamptz not null default now()
);

-- 2. Цілі та проєкти всередині сфери
create table if not exists public.life_goals (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  area_id     uuid not null references public.life_areas (id) on delete cascade,
  title       text not null,
  status      text not null default 'idea' check (status in ('idea', 'active', 'paused', 'done')),
  progress    integer not null default 0 check (progress between 0 and 100),
  target_date date,
  note        text default '',
  x           integer not null default 0,
  y           integer not null default 0,
  sort_index  integer not null default 0,
  created_at  timestamptz not null default now()
);

-- 3. Метрики — те, що система реально рахує
create table if not exists public.life_metrics (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  area_id     uuid not null references public.life_areas (id) on delete cascade,
  goal_id     uuid references public.life_goals (id) on delete set null,
  title       text not null,
  unit        text not null default 'разів',
  kind        text not null default 'count' check (kind in ('count', 'minutes', 'hours', 'money', 'scale')),
  period      text not null default 'day' check (period in ('day', 'week', 'month')),
  target      numeric not null default 1,
  sort_index  integer not null default 0,
  created_at  timestamptz not null default now()
);

-- 4. Записи метрик (часові серії)
create table if not exists public.life_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  metric_id   uuid not null references public.life_metrics (id) on delete cascade,
  date        date not null,
  value       numeric not null default 0,
  note        text default '',
  created_at  timestamptz not null default now(),
  unique (user_id, metric_id, date)
);

-- 5. Щоденний чек-ін: настрій, енергія, сон
create table if not exists public.life_checkins (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade default auth.uid(),
  date         date not null,
  mood         integer check (mood between 1 and 10),
  energy       integer check (energy between 1 and 10),
  sleep_hours  numeric,
  note         text default '',
  created_at   timestamptz not null default now(),
  unique (user_id, date)
);

create index if not exists life_goals_area_idx on public.life_goals (user_id, area_id);
create index if not exists life_metrics_area_idx on public.life_metrics (user_id, area_id);
create index if not exists life_entries_metric_date_idx on public.life_entries (user_id, metric_id, date);
create index if not exists life_checkins_date_idx on public.life_checkins (user_id, date);

-- RLS: користувач бачить лише свої дані
do $$
declare
  t text;
begin
  for t in select unnest(array['life_areas', 'life_goals', 'life_metrics', 'life_entries', 'life_checkins'])
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own_rows_select" on public.%I', t);
    execute format('drop policy if exists "own_rows_insert" on public.%I', t);
    execute format('drop policy if exists "own_rows_update" on public.%I', t);
    execute format('drop policy if exists "own_rows_delete" on public.%I', t);
    execute format('create policy "own_rows_select" on public.%I for select using (auth.uid() = user_id)', t);
    execute format('create policy "own_rows_insert" on public.%I for insert with check (auth.uid() = user_id)', t);
    execute format('create policy "own_rows_update" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format('create policy "own_rows_delete" on public.%I for delete using (auth.uid() = user_id)', t);
  end loop;
end;
$$;
