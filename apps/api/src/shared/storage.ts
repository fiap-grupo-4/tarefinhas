import type { SupabaseClient } from '@supabase/supabase-js';

export interface StorageGateway {
  createSignedUploadUrl(path: string): Promise<{ signedUrl: string; token: string }>;
  createSignedReadUrl(path: string, expiresInSeconds: number): Promise<string>;
  removeFolder(prefix: string): Promise<void>;
  removeOlderThan(cutoff: Date): Promise<number>;
}

export function createSupabaseStorageGateway(
  client: SupabaseClient,
  bucket: string,
): StorageGateway {
  const storage = () => client.storage.from(bucket);

  async function listRecursively(prefix: string): Promise<{ path: string; createdAt?: string }[]> {
    const { data, error } = await storage().list(prefix, { limit: 1000 });
    if (error) throw error;
    const files: { path: string; createdAt?: string }[] = [];
    for (const entry of data ?? []) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id)
        files.push({ path, ...(entry.created_at ? { createdAt: entry.created_at } : {}) });
      else files.push(...(await listRecursively(path)));
    }
    return files;
  }

  return {
    async createSignedUploadUrl(path) {
      const { data, error } = await storage().createSignedUploadUrl(path);
      if (error) throw error;
      return { signedUrl: data.signedUrl, token: data.token };
    },

    async createSignedReadUrl(path, expiresInSeconds) {
      const { data, error } = await storage().createSignedUrl(path, expiresInSeconds);
      if (error) throw error;
      return data.signedUrl;
    },

    async removeFolder(prefix) {
      const files = await listRecursively(prefix);
      if (files.length === 0) return;
      const { error } = await storage().remove(files.map((file) => file.path));
      if (error) throw error;
    },

    async removeOlderThan(cutoff) {
      const files = (await listRecursively('')).filter(
        (file) => file.createdAt !== undefined && new Date(file.createdAt) < cutoff,
      );
      if (files.length === 0) return 0;
      const { error } = await storage().remove(files.map((file) => file.path));
      if (error) throw error;
      return files.length;
    },
  };
}

export class InMemoryStorageGateway implements StorageGateway {
  readonly files = new Map<string, Date>();

  async createSignedUploadUrl(path: string) {
    this.files.set(path, new Date());
    return { signedUrl: `https://storage.test/upload/${path}`, token: 'token' };
  }

  async createSignedReadUrl(path: string) {
    return `https://storage.test/read/${path}`;
  }

  async removeFolder(prefix: string) {
    for (const path of this.files.keys())
      if (path.startsWith(`${prefix}/`)) this.files.delete(path);
  }

  async removeOlderThan(cutoff: Date) {
    let removed = 0;
    for (const [path, createdAt] of this.files) {
      if (createdAt < cutoff) {
        this.files.delete(path);
        removed += 1;
      }
    }
    return removed;
  }
}
