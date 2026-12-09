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
}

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

/** Save score and progress for the signed-in player. */
export async function syncProgress(meta: Meta): Promise<boolean> {
  if (!meta.nickname) return false;
  const id = await ensureSession();
  if (!id) return false;
  try {
    const [score, save] = await Promise.all([
      sb().from('scores').upsert({
        user_id: id,
        nickname: meta.nickname,
        best_night: Math.floor(meta.stats.bestNight),
        total_gifts: Math.floor(meta.stats.totalGifts),
        nights: meta.stats.nights,
        updated_at: new Date().toISOString(),
      }),
      sb().from('saves').upsert({ user_id: id, data: meta, updated_at: new Date().toISOString() }),
    ]);
    if (score.error) throw score.error;
    if (save.error) throw save.error;
    return true;
  } catch (e) {
    console.warn('[online] sync failed', e);
    return false;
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

export async function fetchLeaderboard(limit = 50): Promise<LeaderRow[] | null> {
  try {
    const { data, error } = await sb()
      .from('scores')
      .select('user_id, nickname, best_night, nights')
      .gt('best_night', 0)
      .order('best_night', { ascending: false })
      .order('updated_at', { ascending: true })
      .limit(limit);
    if (error) throw error;
    return data as LeaderRow[];
  } catch (e) {
    console.warn('[online] leaderboard failed', e);
    return null;
  }
}
