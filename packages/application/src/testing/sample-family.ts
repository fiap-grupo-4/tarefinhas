import type { Points, Task } from '@app/domain';
import { InMemoryBackend, type InMemoryBackendOptions } from './in-memory-backend';

export interface SampleFamily {
  backend: InMemoryBackend;
  familyId: string;
  guardianId: string;
  children: { lia: string; theo: string };
  tasks: {
    brushTeeth: string;
    homework: string;
    tidyRoom: string;
    readBook: string;
    drawing: string;
  };
  choiceGroupId: string;
  rewardId: string;
}

export function createSampleFamily(options: InMemoryBackendOptions = {}): SampleFamily {
  const backend = new InMemoryBackend(options);
  const { familyId } = backend;
  backend.users.set('guardian-user', {
    id: 'guardian-user',
    email: 'ana@exemplo.com',
    password: 'senha-segura',
    isAnonymous: false,
  });
  backend.currentUserId = 'guardian-user';
  backend.guardians.push({ id: backend.guardianId, displayName: 'Ana', userId: 'guardian-user' });
  backend.guardianPin = '1234';

  const lia = backend.uuid();
  const theo = backend.uuid();
  backend.children.set(lia, {
    id: lia,
    familyId,
    nickname: 'Lia',
    avatar: 'fox',
    schoolStage: 'ELEMENTARY_1',
    archived: false,
  });
  backend.children.set(theo, {
    id: theo,
    familyId,
    nickname: 'Theo',
    avatar: 'owl',
    schoolStage: 'ELEMENTARY_2',
    archived: false,
  });

  const category = backend.uuid();
  const choiceGroupId = backend.uuid();
  const task = (overrides: Partial<Task> & Pick<Task, 'title' | 'icon'>): Task => ({
    id: backend.uuid(),
    familyId,
    categoryId: category,
    recurrence: { type: 'DAILY' },
    period: 'MORNING',
    confirmationLevel: 'TRUST',
    points: 5 as Points,
    freeOrder: false,
    archived: false,
    supportLevel: 'FULL',
    ...overrides,
  });

  const brushTeeth = task({ title: 'Escovar os dentes', icon: 'tooth', scheduledTime: '07:30' });
  const homework = task({
    title: 'Lição de casa',
    icon: 'book',
    period: 'AFTERNOON',
    confirmationLevel: 'GUARDIAN',
    points: 15 as Points,
    timerMinutes: 30,
    steps: [
      { id: backend.uuid(), position: 1, text: 'Separar o caderno' },
      { id: backend.uuid(), position: 2, text: 'Fazer os exercícios' },
      { id: backend.uuid(), position: 3, text: 'Guardar o material' },
    ],
  });
  const tidyRoom = task({
    title: 'Arrumar o quarto',
    icon: 'box',
    period: 'NIGHT',
    confirmationLevel: 'EVIDENCE',
    points: 10 as Points,
  });
  const readBook = task({
    title: 'Ler um livro',
    icon: 'book-open',
    period: 'NIGHT',
    choiceGroupId,
  });
  const drawing = task({ title: 'Desenhar', icon: 'palette', period: 'NIGHT', choiceGroupId });

  for (const entry of [brushTeeth, homework, tidyRoom, readBook, drawing]) {
    backend.tasks.set(entry.id, { task: entry, childIds: [lia, theo] });
  }
  backend.choiceGroups.set(choiceGroupId, {
    id: choiceGroupId,
    familyId,
    title: 'Atividade da noite',
    taskIds: [readBook.id, drawing.id],
  });
  for (const entry of backend.tasks.values()) {
    for (const childId of entry.childIds)
      backend.seedOccurrence({ taskId: entry.task.id, childId });
  }

  const rewardId = backend.uuid();
  backend.rewards.set(rewardId, {
    id: rewardId,
    familyId,
    title: 'Escolher o filme',
    icon: 'film',
    cost: 30,
    archived: false,
  });
  const examId = backend.uuid();
  backend.schoolEvents.set(examId, {
    id: examId,
    familyId,
    childId: lia,
    type: 'EXAM',
    title: 'Prova de matemática',
    day: backend.dayAfter(2),
  });

  return {
    backend,
    familyId,
    guardianId: backend.guardianId,
    children: { lia, theo },
    tasks: {
      brushTeeth: brushTeeth.id,
      homework: homework.id,
      tidyRoom: tidyRoom.id,
      readBook: readBook.id,
      drawing: drawing.id,
    },
    choiceGroupId,
    rewardId,
  };
}
