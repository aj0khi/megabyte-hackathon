-- Paste into Supabase → SQL Editor → Run. Creates the shared leaderboard of ghost runs.

create table if not exists public.runs (
  id bigint generated always as identity primary key,
  player_name text not null check (char_length(player_name) between 1 and 16),
  -- Tighten these bounds once the game's real score range is known
  score integer not null check (score between 0 and 100000),
  -- Must be our encoded format, and small enough to be a real run (a 60s run is ~10 KB)
  ghost text not null check (ghost like 'g1\_%' and char_length(ghost) between 10 and 20000),
  created_at timestamptz not null default now()
);

create index if not exists runs_score_idx on public.runs (score desc);

-- Row-level security: the public (publishable) key can only do what these policies allow
alter table public.runs enable row level security;

drop policy if exists "Anyone can read runs" on public.runs;
create policy "Anyone can read runs"
  on public.runs for select
  to anon, authenticated
  using (true);

-- Inserts only: nobody can edit or delete someone else's run
drop policy if exists "Anyone can submit a run" on public.runs;
create policy "Anyone can submit a run"
  on public.runs for insert
  to anon, authenticated
  with check (true);

grant select, insert on public.runs to anon, authenticated;
