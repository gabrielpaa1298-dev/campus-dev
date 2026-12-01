import type { GameState } from './types';
import { supabase, getSession } from '../lib/supabase';

/**
 * Persistência em camadas:
 * 1. Claude artifact db (quando publicado como artifact): por usuário, sincroniza entre dispositivos.
 * 2. localStorage: cache local e modo offline / `npm run dev`.
 * 3. Supabase (site próprio, com login): sincroniza entre dispositivos. Tabela em supabase/schema.sql.
 */
export interface StorageAdapter {
  name: string;
  load(): Promise<GameState | null>;
  save(s: GameState): Promise<void>;
}

const KEY = 'campus-dev:state:v1';

export const localAdapter: StorageAdapter = {
  name: 'Este navegador',
  async load() {
    try { const raw = localStorage.getItem(KEY); return raw ? (JSON.parse(raw) as GameState) : null; } catch { return null; }
  },
  async save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sem storage */ } },
};

type ClaudeUse = { use(name: string): Promise<any> };

async function claudeAdapter(): Promise<StorageAdapter | null> {
  const c = (window as unknown as { claude?: ClaudeUse }).claude;
  if (!c?.use) return null;
  const timeout = new Promise<null>((r) => setTimeout(() => r(null), 6000));
  const [db, user] = (await Promise.race([Promise.all([c.use('db'), c.use('user')]), timeout.then(() => [null, null])])) as [any, any];
  if (!db || !user) return null;
  const id = await user.id().catch(() => null);
  if (!id) return null;
  const ref = db.doc(`data/users/${id}/campus`);
  let writing: Promise<void> = Promise.resolve();
  let pending: string | null = null;
  return {
    name: 'Sua conta Claude',
    async load() {
      const snap = await Promise.race([ref.get(), new Promise<null>((r) => setTimeout(() => r(null), 10000))]);
      if (!snap || !snap.exists) return null;
      try { return JSON.parse(String(snap.data()?.json)) as GameState; } catch { return null; }
    },
    save(s) {
      // uma escrita por vez; agrupa as mudanças que chegam enquanto grava
      pending = JSON.stringify(s);
      writing = writing.then(async () => {
        if (pending === null) return;
        const json = pending; pending = null;
        await ref.set({ json, updatedAt: new Date().toISOString() }).catch(() => undefined);
      });
      return writing;
    },
  };
}

async function supabaseAdapter(): Promise<StorageAdapter | null> {
  if (!supabase) return null;
  const session = await getSession();
  if (!session) return null;
  const sb = supabase;
  const userId = session.user.id;
  let writing: Promise<void> = Promise.resolve();
  let pending: GameState | null = null;
  return {
    name: `Nuvem (${session.user.email ?? 'sua conta'})`,
    async load() {
      const { data, error } = await sb.from('campus_state').select('state').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      return (data?.state as GameState) ?? null;
    },
    save(s) {
      pending = s;
      writing = writing.then(async () => {
        if (!pending) return;
        const state = pending; pending = null;
        await sb.from('campus_state').upsert({ user_id: userId, state, updated_at: new Date().toISOString() });
      }).catch(() => undefined);
      return writing;
    },
  };
}

export async function pickAdapters(): Promise<StorageAdapter[]> {
  const remote = (await claudeAdapter().catch(() => null)) ?? (await supabaseAdapter().catch(() => null));
  return remote ? [remote, localAdapter] : [localAdapter];
}
