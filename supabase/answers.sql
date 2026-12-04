-- Paste into Supabase → SQL Editor → Run. Stores every player's answer so rarity is real.

create table if not exists public.answers (
  id bigint generated always as identity primary key,
  day integer not null,
  prompt_id text not null check (char_length(prompt_id) between 1 and 40),
  -- The game only submits answers from each prompt's valid list, already normalized
  answer text not null check (char_length(answer) between 1 and 40),
  created_at timestamptz not null default now()
);

create index if not exists answers_prompt_idx on public.answers (prompt_id, answer);

alter table public.answers enable row level security;

-- Players can add answers but never read, edit or delete individual rows
drop policy if exists "Anyone can submit an answer" on public.answers;
create policy "Anyone can submit an answer"
  on public.answers for insert
  to anon, authenticated
  with check (true);

grant insert on public.answers to anon, authenticated;

-- Players read only totals per answer, through this view
create or replace view public.answer_counts as
  select prompt_id, answer, count(*) as count
  from public.answers
  group by prompt_id, answer;

grant select on public.answer_counts to anon, authenticated;
