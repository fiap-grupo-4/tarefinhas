import type { OccurrenceCommandGateway } from '@app/application';
import type { Period } from '@app/domain';
import { apiCall, type ApiClient } from '../api-client';

export class ApiOccurrenceCommandGateway implements OccurrenceCommandGateway {
  constructor(private readonly api: ApiClient) {}

  start(occurrenceId: string, idempotencyKey: string) {
    return apiCall(
      this.api.POST('/occurrences/{occurrenceId}/start', {
        params: { path: { occurrenceId } },
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    );
  }

  completeStep(occurrenceId: string, position: number, idempotencyKey: string) {
    return apiCall(
      this.api.POST('/occurrences/{occurrenceId}/steps/{position}/complete', {
        params: { path: { occurrenceId, position } },
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    );
  }

  submit(occurrenceId: string, evidencePath: string | undefined, idempotencyKey: string) {
    return apiCall(
      this.api.POST('/occurrences/{occurrenceId}/submit', {
        params: { path: { occurrenceId } },
        headers: { 'Idempotency-Key': idempotencyKey },
        body: evidencePath ? { evidencePath } : {},
      }),
    );
  }

  reorder(input: { day: string; period: Period; orderedIds: string[] }, idempotencyKey: string) {
    return apiCall(
      this.api.POST('/occurrences/reorder', {
        headers: { 'Idempotency-Key': idempotencyKey },
        body: input,
      }),
    );
  }

  choose(choiceGroupId: string, input: { day: string; taskId: string }, idempotencyKey: string) {
    return apiCall(
      this.api.POST('/choice-groups/{choiceGroupId}/choose', {
        params: { path: { choiceGroupId } },
        headers: { 'Idempotency-Key': idempotencyKey },
        body: input,
      }),
    );
  }

  syncTaskOccurrences(taskId: string) {
    return apiCall(
      this.api.POST('/tasks/{taskId}/sync-occurrences', { params: { path: { taskId } } }),
    );
  }

  createEvidenceUploadUrl(occurrenceId: string, extension: 'jpg' | 'png' | 'webp') {
    return apiCall(this.api.POST('/evidence/upload-url', { body: { occurrenceId, extension } }));
  }
}
