-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
create table if not exists public.events (
  id text primary key,
  data jsonb not null,
  version integer not null default 1,
  created_at timestamptz not null default now()
);

-- Lock the table: only the server (service_role key) can read/write.
alter table public.events enable row level security;
