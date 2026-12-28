import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../database.types';

export type DbClient = SupabaseClient<Database>;

export interface SupabaseOptions {
  url: string;
  publishableKey: string;
  storage?: {
    getItem(key: string): string | null | Promise<string | null>;
    setItem(key: string, value: string): void | Promise<void>;
    removeItem(key: string): void | Promise<void>;
  };
  persistSession?: boolean;
}

export function createSupabaseClient(options: SupabaseOptions): DbClient {
  return createClient<Database>(options.url, options.publishableKey, {
    auth: {
      persistSession: options.persistSession ?? true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      // Recovery links carry a one-time code that only the device which asked for it can redeem,
      // so a forged link cannot plant somebody else's session. Needs a persistent `storage`.
      flowType: 'pkce',
      ...(options.storage ? { storage: options.storage } : {}),
    },
    realtime: { params: { eventsPerSecond: 10 } },
  });
}
