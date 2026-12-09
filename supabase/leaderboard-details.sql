-- Leaderboard details: each player's current year and rocket launches (0 = Earth, 1+ = reached the moon).
-- Paste into Supabase: SQL Editor → New query → Run. Safe to run more than once, and it keeps all data.
-- Run it BEFORE merging the PR that shows these details (the old game ignores the new columns).
alter table public.scores add column if not exists year     integer check (year >= 0);
alter table public.scores add column if not exists launches integer not null default 0 check (launches >= 0);
-- Make the API see the new columns right away.
notify pgrst, 'reload schema';
