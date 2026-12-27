-- BLOOM 2027 Supabase Schema (User-scoped with Row Level Security)
-- Run this in your Supabase SQL Editor to enable cross-device sync.

create table if not exists public.planner_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  data jsonb not null default '{}'::jsonb,
  schema_version integer not null default 1,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.planner_states enable row level security;

drop policy if exists "Users can read their own planner state" on public.planner_states;
create policy "Users can read their own planner state"
  on public.planner_states for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own planner state" on public.planner_states;
create policy "Users can insert their own planner state"
  on public.planner_states for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own planner state" on public.planner_states;
create policy "Users can update their own planner state"
  on public.planner_states for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own planner state" on public.planner_states;
create policy "Users can delete their own planner state"
  on public.planner_states for delete
  using (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_planner_states_updated_at on public.planner_states;
create trigger trg_planner_states_updated_at
  before update on public.planner_states
  for each row execute function public.set_updated_at();
