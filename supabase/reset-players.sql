-- One-off: wipe every player's leaderboard row and cloud save, then make nicknames unique.
-- Run it right after the version that resets device saves (save version 2) is live.
-- Paste into Supabase: SQL Editor → New query → Run. This cannot be undone.
-- Anonymous accounts in auth.users are kept, so players stay signed in.
-- Old progress on players' devices is dropped by the game itself (SAVE_VERSION in src/state.ts).
begin;
truncate table public.scores, public.saves;
create unique index if not exists scores_nickname_unique_idx on public.scores (lower(nickname));
commit;
