-- REX Sales Manager — initial schema
-- Run this in Supabase SQL Editor (or via `supabase db push`).

-- =====================================================================
-- Tables
-- =====================================================================

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  role text not null default 'agent' check (role in ('agent', 'admin')),
  created_at timestamptz default now(),
  active boolean default true
);

create table if not exists public.daily_reports (
  id uuid default gen_random_uuid() primary key,
  agent_id uuid references public.profiles(id) on delete cascade not null,
  report_date date not null,
  leads_contacted int not null default 0 check (leads_contacted >= 0),
  leads_answered int not null default 0 check (leads_answered >= 0),
  appointments_set int not null default 0 check (appointments_set >= 0),
  presentations_done int not null default 0 check (presentations_done >= 0),
  closings int not null default 0 check (closings >= 0),
  premium_total numeric(10,2) not null default 0 check (premium_total >= 0),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(agent_id, report_date)
);

create index if not exists daily_reports_agent_date_idx
  on public.daily_reports (agent_id, report_date desc);

create index if not exists daily_reports_date_idx
  on public.daily_reports (report_date desc);

create table if not exists public.weekly_audits (
  id uuid default gen_random_uuid() primary key,
  agent_id uuid references public.profiles(id) on delete cascade not null,
  week_start date not null,
  crm_leads_contacted int,
  crm_leads_answered int,
  crm_appointments int,
  crm_presentations int,
  crm_closings int,
  crm_premium_total numeric(10,2),
  admin_notes text,
  created_at timestamptz default now(),
  unique(agent_id, week_start)
);

create index if not exists weekly_audits_week_idx
  on public.weekly_audits (week_start desc);

-- =====================================================================
-- Trigger to keep updated_at fresh
-- =====================================================================

create or replace function public.tg_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists daily_reports_set_updated_at on public.daily_reports;
create trigger daily_reports_set_updated_at
  before update on public.daily_reports
  for each row execute function public.tg_set_updated_at();

-- =====================================================================
-- Auto-create profile on signup (reads full_name from raw_user_meta_data)
-- =====================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role, active)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'agent',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- Helper: is the current caller an admin?
-- =====================================================================

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- =====================================================================
-- Row Level Security
-- =====================================================================

alter table public.profiles enable row level security;
alter table public.daily_reports enable row level security;
alter table public.weekly_audits enable row level security;

-- profiles --

drop policy if exists "profiles are readable by any authenticated user" on public.profiles;
create policy "profiles are readable by any authenticated user"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "users can update their own profile (name only)" on public.profiles;
create policy "users can update their own profile (name only)"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

drop policy if exists "admins can update any profile" on public.profiles;
create policy "admins can update any profile"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admins can insert profiles" on public.profiles;
create policy "admins can insert profiles"
  on public.profiles for insert
  to authenticated
  with check (public.is_admin());

-- daily_reports --

drop policy if exists "agents can see their own reports" on public.daily_reports;
create policy "agents can see their own reports"
  on public.daily_reports for select
  to authenticated
  using (agent_id = auth.uid() or public.is_admin());

drop policy if exists "leaderboard: all authenticated can read aggregated fields" on public.daily_reports;
-- Leaderboard needs every authenticated user to see every report. We allow
-- broad reads here; sensitive columns (notes) are still surfaced only in UIs
-- that filter by owner or admin.
create policy "leaderboard: all authenticated can read aggregated fields"
  on public.daily_reports for select
  to authenticated
  using (true);

drop policy if exists "agents insert their own reports" on public.daily_reports;
create policy "agents insert their own reports"
  on public.daily_reports for insert
  to authenticated
  with check (agent_id = auth.uid());

drop policy if exists "agents update their own reports" on public.daily_reports;
create policy "agents update their own reports"
  on public.daily_reports for update
  to authenticated
  using (agent_id = auth.uid())
  with check (agent_id = auth.uid());

drop policy if exists "admins manage all reports" on public.daily_reports;
create policy "admins manage all reports"
  on public.daily_reports for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- weekly_audits — admin only --

drop policy if exists "agents can read their own audits" on public.weekly_audits;
create policy "agents can read their own audits"
  on public.weekly_audits for select
  to authenticated
  using (agent_id = auth.uid() or public.is_admin());

drop policy if exists "admins manage audits" on public.weekly_audits;
create policy "admins manage audits"
  on public.weekly_audits for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
