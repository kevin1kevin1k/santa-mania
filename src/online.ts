// Accounts, leaderboard and cloud save, backed by Supabase.
// Everything here is optional: if Supabase can't be reached the game keeps working offline.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Meta } from './state';

// The publishable key is meant to be public; row level security (supabase/schema.sql) protects the data.
// Either value can be overridden with VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://ygakwddfxlonoxfjlxzg.supabase.co';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_Kn0x27cbaogT0fSySS0ScQ_suLbR0lr';

let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
  return (client ??= createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'santa-mania-auth' },
  }));
}

export interface LeaderRow {
  user_id: string;
  nickname: string;
  best_night: number;
  nights: number;
  /** Christmas Eve the player is on (missing until supabase/leaderboard-details.sql is run). */
  year?: number | null;
  /** Rocket launches so far: 0 = still on Earth, 1+ = reached the moon. */
  launches?: number | null;
}

/** The farthest world a player has reached, from their rocket launches. */
export type World = 'earth' | 'moon';
export function worldOf(launches: number | null | undefined): World {
  return (launches ?? 0) > 0 ? 'moon' : 'earth';
}

/** PostgREST / Postgres errors for a column the table doesn't have yet (SQL not run). */
function isMissingColumn(e: { code?: string } | null): boolean {
  return e?.code === 'PGRST204' || e?.code === '42703';
}
let detailColumns = true;

let userId: string | null = null;
export function currentUserId() {
  return userId;
}

/** Sign in anonymously (or resume the stored session). Returns the user id, or null when offline. */
export async function ensureSession(): Promise<string | null> {
  if (userId) return userId;
  try {
    const { data } = await sb().auth.getSession();
    if (data.session) return (userId = data.session.user.id);
    const res = await sb().auth.signInAnonymously();
    if (res.error) throw res.error;
    return (userId = res.data.user?.id ?? null);
  } catch (e) {
    console.warn('[online] sign-in failed, playing offline', e);
    return null;
  }
}

export const NICKNAME_MAX = 16;
export function cleanNickname(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, NICKNAME_MAX);
}

/** ok: saved. taken: saved, but someone else already uses this nickname. offline: nothing saved. */
export type SyncResult = 'ok' | 'taken' | 'offline';

/** Postgres unique_violation: the only unique key a player can hit here is the nickname. */
const UNIQUE_VIOLATION = '23505';

/** The leaderboard columns are Postgres bigint: clamp so huge late-game numbers still save. */
const BIGINT_MAX = 9e18;
function toBigint(n: number): number {
  return Math.min(BIGINT_MAX, Math.floor(n));
}

/** Save score, nickname and progress for the signed-in player. */
export async function syncProgress(meta: Meta): Promise<SyncResult> {
  if (!meta.nickname) return 'offline';
  const id = await ensureSession();
  if (!id) return 'offline';
  try {
    const now = new Date().toISOString();
    const stats: Record<string, unknown> = {
      best_night: toBigint(meta.stats.bestNight),
      total_gifts: toBigint(meta.stats.totalGifts),
      nights: meta.stats.nights,
      updated_at: now,
    };
    // Lifetime launches: a new Santa starts over on Earth, but the family has already been to the moon.
    if (detailColumns) Object.assign(stats, { year: meta.year, launches: meta.stats.launches });
    const saveScore = () => sb().from('scores').upsert({ user_id: id, nickname: meta.nickname, ...stats });
    const [first, save] = await Promise.all([
      saveScore(),
      sb().from('saves').upsert({ user_id: id, data: meta, updated_at: now }),
    ]);
    let score = first;
    if (isMissingColumn(score.error)) {
      // The database doesn't have the year / launches columns yet: save without them.
      detailColumns = false;
      delete stats.year;
      delete stats.launches;
      score = await saveScore();
    }
    if (save.error) throw save.error;
    if (score.error?.code === UNIQUE_VIOLATION) {
      // Keep the score up to date under the name we already have (if any).
      const retry = await sb().from('scores').update(stats).eq('user_id', id);
      if (retry.error) throw retry.error;
      return 'taken';
    }
    if (score.error) throw score.error;
    return 'ok';
  } catch (e) {
    console.warn('[online] sync failed', e);
    return 'offline';
  }
}

/** The cloud copy of this player's progress, if any. */
export async function loadCloudSave(): Promise<Meta | null> {
  const id = await ensureSession();
  if (!id) return null;
  try {
    const { data, error } = await sb().from('saves').select('data').eq('user_id', id).maybeSingle();
    if (error) throw error;
    return (data?.data as Meta) ?? null;
  } catch (e) {
    console.warn('[online] load save failed', e);
    return null;
  }
}

export const LEADERBOARD_SIZE = 20;

export interface Leaderboard {
  top: LeaderRow[];
  /** This player's row and real rank, when they are ranked but outside the top list. */
  me: (LeaderRow & { rank: number }) | null;
}

const BASIC_COLUMNS = 'user_id, nickname, best_night, nights';
const DETAIL_COLUMNS = `${BASIC_COLUMNS}, year, launches`;

export async function fetchLeaderboard(limit = LEADERBOARD_SIZE): Promise<Leaderboard | null> {
  const query = (columns: string) =>
    sb()
      .from('scores')
      .select(columns)
      .gt('best_night', 0)
      .order('best_night', { ascending: false })
      .order('updated_at', { ascending: true })
      .limit(limit);
  try {
    let columns = DETAIL_COLUMNS;
    let { data, error } = await query(columns);
    // Before supabase/leaderboard-details.sql is run, show the board without the new details.
    if (isMissingColumn(error)) ({ data, error } = await query((columns = BASIC_COLUMNS)));
    if (error) throw error;
    const top = data as unknown as LeaderRow[];
    const me = userId && !top.some((r) => r.user_id === userId) ? await fetchMyRank(userId, columns) : null;
    return { top, me };
  } catch (e) {
    console.warn('[online] leaderboard failed', e);
    return null;
  }
}

/** This player's row and rank, counted the same way the board is sorted. Null if not ranked or on error. */
async function fetchMyRank(id: string, columns: string): Promise<(LeaderRow & { rank: number }) | null> {
  try {
    const { data, error } = await sb()
      .from('scores')
      .select(`${columns}, updated_at`)
      .eq('user_id', id)
      .gt('best_night', 0)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const row = data as unknown as LeaderRow & { updated_at: string };
    const count = () => sb().from('scores').select('user_id', { count: 'exact', head: true });
    // Ahead of me: a better night, or the same night reached earlier.
    const [better, tiedEarlier] = await Promise.all([
      count().gt('best_night', row.best_night),
      count().eq('best_night', row.best_night).lt('updated_at', row.updated_at),
    ]);
    if (better.error) throw better.error;
    if (tiedEarlier.error) throw tiedEarlier.error;
    return { ...row, rank: (better.count ?? 0) + (tiedEarlier.count ?? 0) + 1 };
  } catch (e) {
    console.warn('[online] my rank failed', e);
    return null;
  }
}
