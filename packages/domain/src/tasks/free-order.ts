import { DomainError, fail, ok, type Result } from '../shared';
import type { Period } from './period';

export interface OrderableOccurrence {
  id: string;
  period: Period;
  freeOrder: boolean;
  position: number;
}

export function reorderFreeOrderOccurrences<T extends OrderableOccurrence>(
  occurrences: readonly T[],
  period: Period,
  orderedIds: readonly string[],
): Result<T[], DomainError> {
  const candidates = new Map(
    occurrences
      .filter((occurrence) => occurrence.period === period && occurrence.freeOrder)
      .map((occurrence) => [occurrence.id, occurrence]),
  );
  const sameSet =
    orderedIds.length === candidates.size &&
    new Set(orderedIds).size === orderedIds.length &&
    orderedIds.every((id) => candidates.has(id));
  if (!sameSet) {
    return fail(
      new DomainError('INVALID_ORDER', 'Only free-order tasks of the same period can be reordered'),
    );
  }
  return ok(orderedIds.map((id, index) => ({ ...(candidates.get(id) as T), position: index + 1 })));
}

export function moveOccurrence(
  orderedIds: readonly string[],
  id: string,
  direction: 'UP' | 'DOWN',
): string[] {
  const index = orderedIds.indexOf(id);
  const target = direction === 'UP' ? index - 1 : index + 1;
  const next = [...orderedIds];
  if (index < 0 || target < 0 || target >= orderedIds.length) return next;
  next[index] = orderedIds[target] as string;
  next[target] = id;
  return next;
}
