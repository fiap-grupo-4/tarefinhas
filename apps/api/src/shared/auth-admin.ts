import type { SupabaseClient } from '@supabase/supabase-js';

export interface AuthAdmin {
  deleteUser(userId: string): Promise<void>;
}

export function createSupabaseAuthAdmin(client: SupabaseClient): AuthAdmin {
  return {
    async deleteUser(userId) {
      const { error } = await client.auth.admin.deleteUser(userId);
      if (error && error.status !== 404) throw error;
    },
  };
}

export class InMemoryAuthAdmin implements AuthAdmin {
  readonly deleted: string[] = [];

  async deleteUser(userId: string) {
    this.deleted.push(userId);
  }
}
