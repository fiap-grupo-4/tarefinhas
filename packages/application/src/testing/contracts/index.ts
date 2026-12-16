import {
  defaultPreferences,
  type Child,
  type Points,
  type Reward,
  type SchoolEvent,
  type Task,
} from '@app/domain';
import { describe, expect, it } from 'vitest';
import type { ChildRepository } from '../../children';
import type { SchoolEventRepository } from '../../school-calendar';
import type { PreferencesRepository, ProfileRef } from '../../settings';
import type { RewardRepository } from '../../store';
import type { TaskRepository } from '../../tasks';

export interface ContractContext<T> {
  repository: T;
  familyId: string;
  childIds: string[];
  categoryId: string;
  guardianId: string;
}

type Factory<T> = () => Promise<ContractContext<T>>;

let contractSequence = 0;
const randomUUID = () =>
  `00000000-0000-4000-8000-${String((contractSequence += 1)).padStart(12, '0')}`;

export function describeChildRepositoryContract(name: string, factory: Factory<ChildRepository>) {
  describe(`${name} satisfies ChildRepository`, () => {
    it('saves, reads and hides archived children', async () => {
      const { repository, familyId } = await factory();
      const child: Child = {
        id: randomUUID(),
        familyId,
        nickname: 'Contrato',
        avatar: 'fox',
        schoolStage: 'ELEMENTARY_1',
        archived: false,
      };
      await repository.save(child);
      expect(await repository.get(child.id)).toEqual(child);
      await repository.save({ ...child, nickname: 'Contrato 2', archived: true });
      expect((await repository.get(child.id))?.nickname).toBe('Contrato 2');
      expect((await repository.list()).some((entry) => entry.id === child.id)).toBe(false);
      expect(
        (await repository.list({ includeArchived: true })).some((entry) => entry.id === child.id),
      ).toBe(true);
    });

    it('returns undefined for unknown children', async () => {
      const { repository } = await factory();
      expect(await repository.get(randomUUID())).toBeUndefined();
    });
  });
}

export function describeTaskRepositoryContract(name: string, factory: Factory<TaskRepository>) {
  describe(`${name} satisfies TaskRepository`, () => {
    it('stores tasks with steps and assignments', async () => {
      const { repository, familyId, childIds, categoryId } = await factory();
      const task: Task = {
        id: randomUUID(),
        familyId,
        categoryId,
        title: 'Tarefa de contrato',
        icon: 'tooth',
        recurrence: { type: 'WEEKDAYS', days: [1, 3] },
        period: 'MORNING',
        scheduledTime: '07:30',
        timerMinutes: 10,
        confirmationLevel: 'GUARDIAN',
        points: 10 as Points,
        freeOrder: true,
        archived: false,
        steps: [
          { id: randomUUID(), position: 1, text: 'Primeira' },
          { id: randomUUID(), position: 2, text: 'Segunda' },
        ],
      };
      await repository.save(task, childIds);
      const stored = await repository.get(task.id);
      expect(stored?.task).toMatchObject({
        title: task.title,
        recurrence: task.recurrence,
        scheduledTime: '07:30',
        confirmationLevel: 'GUARDIAN',
        points: 10,
        freeOrder: true,
      });
      expect(stored?.task.steps?.map((step) => step.text)).toEqual(['Primeira', 'Segunda']);
      expect([...(stored?.childIds ?? [])].sort()).toEqual([...childIds].sort());

      await repository.save(
        { ...task, title: 'Editada', steps: [], archived: true },
        childIds.slice(0, 1),
      );
      const edited = await repository.get(task.id);
      expect(edited?.task.title).toBe('Editada');
      expect(edited?.task.steps ?? []).toEqual([]);
      expect(edited?.childIds).toEqual(childIds.slice(0, 1));
      expect((await repository.list()).some((entry) => entry.task.id === task.id)).toBe(false);
    });
  });
}

export function describeRewardRepositoryContract(name: string, factory: Factory<RewardRepository>) {
  describe(`${name} satisfies RewardRepository`, () => {
    it('saves rewards and filters archived ones', async () => {
      const { repository, familyId } = await factory();
      const reward: Reward = {
        id: randomUUID(),
        familyId,
        title: 'Contrato',
        icon: 'gift',
        cost: 40,
        archived: false,
      };
      await repository.save(reward);
      expect(await repository.get(reward.id)).toEqual(reward);
      await repository.save({ ...reward, archived: true });
      expect((await repository.list()).some((entry) => entry.id === reward.id)).toBe(false);
      expect(
        (await repository.list({ includeArchived: true })).some((entry) => entry.id === reward.id),
      ).toBe(true);
    });
  });
}

export function describeSchoolEventRepositoryContract(
  name: string,
  factory: Factory<SchoolEventRepository>,
) {
  describe(`${name} satisfies SchoolEventRepository`, () => {
    it('lists events by child and period and deletes them', async () => {
      const { repository, familyId, childIds } = await factory();
      const event: SchoolEvent = {
        id: randomUUID(),
        familyId,
        childId: childIds[0] as string,
        type: 'EXAM',
        title: 'Prova de contrato',
        day: '2030-05-10',
        startTime: '08:00',
      };
      await repository.save(event);
      expect(await repository.get(event.id)).toEqual(event);
      expect(
        (
          await repository.list({ childId: event.childId, from: '2030-05-01', to: '2030-05-31' })
        ).map((e) => e.id),
      ).toContain(event.id);
      expect(
        await repository.list({ childId: event.childId, from: '2030-06-01', to: '2030-06-30' }),
      ).toEqual([]);
      await repository.delete(event.id);
      expect(await repository.get(event.id)).toBeUndefined();
    });
  });
}

export function describePreferencesRepositoryContract(
  name: string,
  factory: Factory<PreferencesRepository>,
) {
  describe(`${name} satisfies PreferencesRepository`, () => {
    it('saves preferences per profile', async () => {
      const { repository, childIds, guardianId } = await factory();
      const child: ProfileRef = { profileId: childIds[0] as string, profileType: 'CHILD' };
      const guardian: ProfileRef = { profileId: guardianId, profileType: 'GUARDIAN' };
      const preferences = {
        ...defaultPreferences(),
        fontLevel: 3 as const,
        contrast: 'high' as const,
      };
      await repository.save(child, preferences);
      expect(await repository.get(child)).toEqual(preferences);
      await repository.save(guardian, defaultPreferences({ colorScheme: 'dark' }));
      expect((await repository.get(guardian))?.theme).toBe('dark');
      expect((await repository.get(child))?.fontLevel).toBe(3);
    });
  });
}
