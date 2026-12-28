import type { EvidenceFile, EvidenceUploader } from '@app/application';
import { fail, ok } from '@app/domain';
import { remoteError } from '../supabase';
import type { DbClient } from '../supabase';

const BUCKET = 'evidence';

export class SupabaseEvidenceUploader implements EvidenceUploader {
  constructor(private readonly supabase: DbClient) {}

  async upload(target: { path: string; signedUrl: string; token: string }, file: EvidenceFile) {
    const { error } = await this.supabase.storage
      .from(BUCKET)
      .uploadToSignedUrl(target.path, target.token, file.data as Blob | ArrayBuffer | Uint8Array, {
        contentType: file.contentType,
        // Photos of children: the storage-js default would let caches keep them for an hour.
        cacheControl: '0',
      });
    return error ? fail(remoteError(error)) : ok(undefined);
  }
}
