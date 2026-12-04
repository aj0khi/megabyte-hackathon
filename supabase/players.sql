-- Paste into Supabase → SQL Editor → Run, after answers.sql. Adds the live "players today" count.

-- An anonymous random id per browser, so each player counts once a day
alter table public.answers add column if not exists player_id uuid;

-- Players read only daily totals, never individual answers or ids
create or replace view public.daily_players as
  select day, count(distinct player_id) as players
  from public.answers
  where player_id is not null
  group by day;

grant select on public.daily_players to anon, authenticated;
