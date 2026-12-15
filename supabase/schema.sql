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

alter table public.interview_sessions
  add column if not exists is_public boolean not null default false;

create index if not exists idx_interview_sessions_user_created
  on public.interview_sessions (user_id, created_at desc);

grant select, insert, update, delete on table public.interview_sessions to authenticated;
grant select on table public.interview_sessions to anon;
grant all on table public.interview_sessions to service_role;

alter table public.interview_sessions enable row level security;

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

-- ─── Cloud-Synced User Preferences, Bookmarks & Encrypted BYOK ────────────────

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  bookmarks jsonb not null default '[]'::jsonb,
  encrypted_gemini_key text,
  gemini_key_last4 text,
  gemini_key_active boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.user_preferences
  add column if not exists encrypted_gemini_key text,
  add column if not exists gemini_key_last4 text,
  add column if not exists gemini_key_active boolean not null default false;

-- Note: authenticated users can read/write settings & bookmarks, but only service_role reads/writes encrypted_gemini_key via /api/keys
grant select, insert, update, delete on table public.user_preferences to authenticated;
grant all on table public.user_preferences to service_role;

alter table public.user_preferences enable row level security;

drop policy if exists "Users can manage own preferences" on public.user_preferences;
create policy "Users can manage own preferences"
  on public.user_preferences
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─── Shared Cross-User AI Response Cache (Server-Side Only) ───────────────────

create table if not exists public.ai_response_cache (
  cache_key text primary key,
  action text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.ai_response_cache enable row level security;
grant all on table public.ai_response_cache to service_role;

-- ─── IP & Demo Usage Rate Limiting (Server-Side Only) ──────────────────────────

create table if not exists public.api_rate_limits (
  rate_key text primary key,
  request_count integer not null default 0,
  window_start timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.api_rate_limits enable row level security;
grant all on table public.api_rate_limits to service_role;
