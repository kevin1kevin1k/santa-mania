-- One-off: wipe every player's leaderboard row and cloud save, then make nicknames unique.
-- Paste into Supabase: SQL Editor → New query → Run. This cannot be undone.
-- Anonymous accounts in auth.users are kept, so players stay signed in.
-- Progress stored on a player's own device is not touched: it is uploaded again
-- the next time that player syncs.
begin;
truncate table public.scores, public.saves;
create unique index if not exists scores_nickname_unique_idx on public.scores (lower(nickname));
commit;
