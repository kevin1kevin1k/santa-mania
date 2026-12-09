-- Santa Mania database setup.
-- Paste all of this into Supabase: SQL Editor → New query → Run.
-- Safe to run more than once.

-- ---------- Leaderboard: one row per player, readable by everyone ----------
create table if not exists public.scores (
  user_id     uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 1 and 16),
  best_night  bigint not null default 0 check (best_night >= 0),
  total_gifts bigint not null default 0 check (total_gifts >= 0),
  nights      integer not null default 0 check (nights >= 0),
  updated_at  timestamptz not null default now()
);
create index if not exists scores_best_night_idx on public.scores (best_night desc);

alter table public.scores enable row level security;

drop policy if exists "Anyone can read the leaderboard" on public.scores;
create policy "Anyone can read the leaderboard" on public.scores
  for select to anon, authenticated using (true);

drop policy if exists "Players add their own score" on public.scores;
create policy "Players add their own score" on public.scores
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Players update their own score" on public.scores;
create policy "Players update their own score" on public.scores
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select on public.scores to anon, authenticated;
grant insert, update on public.scores to authenticated;

-- ---------- Nicknames are unique (ignoring upper/lower case) ----------
-- Older versions allowed duplicates. Before adding the rule, keep each name for the
-- player with the best night (ties: whoever saved first) and rename the others to
-- "name#abcd" (first 11 characters + 4 characters of their id). Their game will then
-- ask them to pick a new nickname.
update public.scores s
set nickname = left(s.nickname, 11) || '#' || right(replace(s.user_id::text, '-', ''), 4)
from (
  select user_id,
         row_number() over (
           partition by lower(nickname)
           order by best_night desc, updated_at asc, user_id
         ) as n
  from public.scores
) d
where d.user_id = s.user_id and d.n > 1;

create unique index if not exists scores_nickname_unique_idx on public.scores (lower(nickname));

-- ---------- Cloud save: only the owner can read or write it ----------
create table if not exists public.saves (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

drop policy if exists "Players read their own save" on public.saves;
create policy "Players read their own save" on public.saves
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Players add their own save" on public.saves;
create policy "Players add their own save" on public.saves
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Players update their own save" on public.saves;
create policy "Players update their own save" on public.saves
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.saves to authenticated;
