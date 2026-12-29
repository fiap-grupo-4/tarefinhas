import {
  addDays,
  canGeneratePreparationTasks,
  type IsoDate,
  type SchoolEvent,
  type SchoolEventType,
} from '@app/domain';

const TYPE_WORDS: [SchoolEventType, string[]][] = [
  ['EXAM', ['prova', 'avaliacao', 'exame', 'simulado', 'teste']],
  ['ASSIGNMENT', ['trabalho', 'entrega', 'entregar']],
];

/** Calendar files do not say what an event is, so the title is all there is to go on. */
export function eventTypeOf(title: string): SchoolEventType {
  const words = title
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^a-z]+/);
  const found = TYPE_WORDS.find(([, known]) => words.some((word) => known.includes(word)));
  return found?.[0] ?? 'EVENT';
}

const PREPARATION: Record<'EXAM' | 'ASSIGNMENT', { id: string; daysBefore: number }[]> = {
  EXAM: [
    { id: 'review', daysBefore: 3 },
    { id: 'practice', daysBefore: 2 },
    { id: 'rest', daysBefore: 1 },
  ],
  ASSIGNMENT: [
    { id: 'material', daysBefore: 3 },
    { id: 'work', daysBefore: 2 },
    { id: 'pack', daysBefore: 1 },
  ],
};

export function preparationSteps(
  event: Pick<SchoolEvent, 'type' | 'day'>,
  today: IsoDate,
): { id: string; day: IsoDate }[] {
  if (!canGeneratePreparationTasks(event) || event.day < today) return [];
  return PREPARATION[event.type as keyof typeof PREPARATION].map(({ id, daysBefore }) => {
    const day = addDays(event.day, -daysBefore);
    return { id, day: day < today ? today : day };
  });
}
