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
  overall_score integer,
  analysis jsonb,
  created_at timestamptz not null default now()
);

-- Index for fast user history queries
create index if not exists idx_interview_sessions_user_created
  on public.interview_sessions (user_id, created_at desc);

-- Grant table privileges to authenticated users (RLS still enforces per-user row access)
grant select, insert, update, delete on table public.interview_sessions to authenticated;

-- Enable Row Level Security (RLS)
alter table public.interview_sessions enable row level security;

-- Policy: users can only read their own sessions
create policy "Users can view own interview sessions"
  on public.interview_sessions
  for select
  using (auth.uid() = user_id);

-- Policy: users can insert their own sessions
create policy "Users can insert own interview sessions"
  on public.interview_sessions
  for insert
  with check (auth.uid() = user_id);

-- Policy: users can update their own sessions (needed for upsert)
create policy "Users can update own interview sessions"
  on public.interview_sessions
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Policy: users can delete their own sessions
create policy "Users can delete own interview sessions"
  on public.interview_sessions
  for delete
  using (auth.uid() = user_id);
