// Cloud saves: an optional layer over the local save. The game never waits on it;
// with no keys configured, or no network, it simply stays local.
//
// Model: one row per player in `saves` (see supabase/migrations/001_cloud_saves.sql).
// Each device remembers `base`, the saved_at of the copy it last agreed with the cloud.
// Uploads only succeed while the cloud still holds `base` (optimistic concurrency), so
// two devices can never silently overwrite each other: when the cloud moved on, the
// player chooses which copy to keep and the other is backed up locally.

import type { SupabaseClient } from '@supabase/supabase-js';
import { backupSave, parseSave } from '../game/engine';
import type { GameState } from '../game/types';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const META_KEY = 'loot-delve-sync';
export const UPLOAD_EVERY_MS = 60_000;

export const cloudConfigured = Boolean(URL && KEY);

// the library loads only when cloud saves are configured, so offline players never download it
let client: Promise<SupabaseClient> | null = null;
const db = (): Promise<SupabaseClient> => {
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(URL!, KEY!, { auth: { persistSession: true, autoRefreshToken: true } }),
  );
  return client;
};

interface SyncMeta {
  deviceId: string;
  /** saved_at of the copy this device last agreed with the cloud, or null if never synced */
  base: number | null;
}

const readMeta = (): SyncMeta => {
  try {
    const m = JSON.parse(localStorage.getItem(META_KEY) ?? 'null') as SyncMeta | null;
    if (m?.deviceId) return m;
  } catch {
    // fall through
  }
  const fresh = { deviceId: crypto.randomUUID(), base: null };
  writeMeta(fresh);
  return fresh;
};
const writeMeta = (m: SyncMeta) => {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(m));
  } catch {
    // storage unavailable: sync still works for this session
  }
};

export interface CloudCopy {
  state: GameState;
  savedAt: number;
  sameDevice: boolean;
}

export type CloudStatus =
  | { kind: 'off' }
  | { kind: 'connecting' }
  | { kind: 'synced'; at: number }
  | { kind: 'choosing' }
  | { kind: 'offline'; reason: string };

/** Sign in (anonymously the first time) and return the player's id. */
const signIn = async (): Promise<string> => {
  const sb = await db();
  const { data } = await sb.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: anon, error } = await sb.auth.signInAnonymously();
  if (error || !anon.user) throw new Error(error?.message ?? 'Sign-in failed');
  return anon.user.id;
};

const serialize = (s: GameState) => JSON.stringify({ ...s, events: [] });

const fetchCloud = async (userId: string, deviceId: string): Promise<CloudCopy | null> => {
  const { data, error } = await (await db()).from('saves').select('data, saved_at, device_id').eq('user_id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const state = parseSave(JSON.stringify(data.data));
  if (!state) throw new Error('The cloud save could not be read');
  return { state, savedAt: Number(data.saved_at), sameDevice: data.device_id === deviceId };
};

/**
 * Upload the local save if the cloud still holds `base`. Returns false when another
 * device got there first (the caller then asks the player).
 */
const upload = async (userId: string, meta: SyncMeta, s: GameState, force = false): Promise<boolean> => {
  const savedAt = s.savedAt ?? Date.now();
  const row = { user_id: userId, data: JSON.parse(serialize(s)), saved_at: savedAt, device_id: meta.deviceId };
  const sb = await db();
  if (meta.base === null || force) {
    const { error } = await sb.from('saves').upsert(row);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await sb.from('saves').update(row).eq('user_id', userId).eq('saved_at', meta.base).select('user_id');
    if (error) throw new Error(error.message);
    if (!data?.length) return false;
  }
  meta.base = savedAt;
  writeMeta(meta);
  return true;
};

export interface CloudController {
  /** upload now (e.g. when the app is hidden) */
  flush: () => void;
  /** the player chose: keep 'cloud' (load it) or 'device' (overwrite the cloud) */
  resolve: (keep: 'cloud' | 'device') => void;
  stop: () => void;
}

interface Hooks {
  getState: () => GameState;
  replaceState: (s: GameState) => void;
  onStatus: (s: CloudStatus) => void;
  onChoice: (cloud: CloudCopy | null) => void;
}

export const startCloudSync = ({ getState, replaceState, onStatus, onChoice }: Hooks): CloudController => {
  if (!cloudConfigured) {
    onStatus({ kind: 'off' });
    return { flush: () => {}, resolve: () => {}, stop: () => {} };
  }
  const meta = readMeta();
  let userId: string | null = null;
  let pending: CloudCopy | null = null; // a cloud copy awaiting the player's choice
  let busy = false;
  let stopped = false;

  const fail = (e: unknown) => onStatus({ kind: 'offline', reason: e instanceof Error ? e.message : 'No connection' });

  const ask = (cloud: CloudCopy) => {
    pending = cloud;
    onStatus({ kind: 'choosing' });
    onChoice(cloud);
  };

  /** Compare with the cloud and either upload, or ask the player when the cloud moved on. */
  const sync = async () => {
    if (busy || stopped || pending) return;
    busy = true;
    try {
      userId ??= await signIn();
      const local = getState();
      if (meta.base === null) {
        // first sync on this device: adopt an existing cloud save only with the player's say-so
        const cloud = await fetchCloud(userId, meta.deviceId);
        if (cloud && !cloud.sameDevice) return ask(cloud);
        await upload(userId, meta, local, true);
      } else if (!(await upload(userId, meta, local))) {
        const cloud = await fetchCloud(userId, meta.deviceId);
        if (cloud) return ask(cloud);
        await upload(userId, meta, local, true);
      }
      onStatus({ kind: 'synced', at: Date.now() });
    } catch (e) {
      fail(e);
    } finally {
      busy = false;
    }
  };

  const resolve = (keep: 'cloud' | 'device') => {
    const cloud = pending;
    if (!cloud || !userId) return;
    pending = null;
    onChoice(null);
    const local = getState();
    if (keep === 'cloud') {
      backupSave(serialize(local), 'before-cloud');
      meta.base = cloud.savedAt;
      writeMeta(meta);
      replaceState(cloud.state);
      onStatus({ kind: 'synced', at: Date.now() });
    } else {
      backupSave(serialize(cloud.state), 'cloud-replaced');
      busy = true;
      upload(userId, meta, local, true)
        .then(() => onStatus({ kind: 'synced', at: Date.now() }))
        .catch(fail)
        .finally(() => (busy = false));
    }
  };

  onStatus({ kind: 'connecting' });
  void sync();
  const timer = window.setInterval(() => void sync(), UPLOAD_EVERY_MS);
  return {
    flush: () => void sync(),
    resolve,
    stop: () => {
      stopped = true;
      window.clearInterval(timer);
    },
  };
};
