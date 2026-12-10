-- Run this in your Supabase Dashboard -> SQL Editor

create table if not exists public.interview_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null,
  difficulty text not null,
  interview_type text not null default 'Technical',
  questions jsonb not null default '[]'::jsonb,
  answers jsonb not null default '[]'::jsonb,
  is_fallback boolean not null default false,
  is_public boolean not null default false,
  overall_score integer,
  analysis jsonb,
  created_at timestamptz not null default now()
);

-- If table already existed, safely add is_public column
alter table public.interview_sessions
  add column if not exists is_public boolean not null default false;

-- Index for fast user history queries
create index if not exists idx_interview_sessions_user_created
  on public.interview_sessions (user_id, created_at desc);

-- Grant table privileges
grant select, insert, update, delete on table public.interview_sessions to authenticated;
grant select on table public.interview_sessions to anon;

-- Enable Row Level Security (RLS)
alter table public.interview_sessions enable row level security;

-- Policies for interview_sessions
drop policy if exists "Users can view own interview sessions" on public.interview_sessions;
create policy "Users can view own interview sessions"
  on public.interview_sessions
  for select
  using (auth.uid() = user_id or is_public = true);

drop policy if exists "Users can insert own interview sessions" on public.interview_sessions;
create policy "Users can insert own interview sessions"
  on public.interview_sessions
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own interview sessions" on public.interview_sessions;
create policy "Users can update own interview sessions"
  on public.interview_sessions
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own interview sessions" on public.interview_sessions;
create policy "Users can delete own interview sessions"
  on public.interview_sessions
  for delete
  using (auth.uid() = user_id);

-- ─── Cloud-Synced User Preferences & Bookmarks ────────────────────────────────

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  bookmarks jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on table public.user_preferences to authenticated;

alter table public.user_preferences enable row level security;

drop policy if exists "Users can manage own preferences" on public.user_preferences;
create policy "Users can manage own preferences"
  on public.user_preferences
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
