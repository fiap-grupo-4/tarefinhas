import {
  defaultPreferences,
  type ChoiceGroup,
  type Child,
  type Points,
  type Reward,
  type SchoolEvent,
  type Task,
} from '@app/domain';
import { describe, expect, it } from 'vitest';
import type { FamilyGateway } from '../../account';
import type { AppResult } from '../../shared';
import type { DigestScheduleRepository } from '../../alerts';
import type { ChildRepository } from '../../children';
import type { HelpGateway } from '../../help';
import type { WeeklyPanelQuery } from '../../dashboard';
import type { SchoolEventRepository } from '../../school-calendar';
import type { PreferencesRepository, ProfileRef } from '../../settings';
import type { RewardRepository } from '../../store';
import type { CategoryRepository, ChoiceGroupRepository, TaskRepository } from '../../tasks';

export interface ContractContext<T> {
  repository: T;
  familyId: string;
  childIds: string[];
  categoryId: string;
  guardianId: string;
}

type Factory<T> = () => Promise<ContractContext<T>>;

async function unwrap<T>(result: Promise<AppResult<T>>): Promise<T> {
  const settled = await result;
  if (!settled.success) throw new Error(`${settled.error.code}: ${settled.error.message}`);
  return settled.data;
}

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
      await unwrap(repository.save(child));
      expect(await unwrap(repository.get(child.id))).toEqual(child);
      await unwrap(repository.save({ ...child, nickname: 'Contrato 2', archived: true }));
      expect((await unwrap(repository.get(child.id)))?.nickname).toBe('Contrato 2');
      expect((await unwrap(repository.list())).some((entry) => entry.id === child.id)).toBe(false);
      expect(
        (await unwrap(repository.list({ includeArchived: true }))).some(
          (entry) => entry.id === child.id,
        ),
      ).toBe(true);
    });

    it('returns undefined for unknown children', async () => {
      const { repository } = await factory();
      expect(await unwrap(repository.get(randomUUID()))).toBeUndefined();
    });
  });
}

export function describeTaskRepositoryContract(name: string, factory: Factory<TaskRepository>) {
  describe(`${name} satisfies TaskRepository`, () => {
    it('stores tasks with steps and assignments', async () => {
      const { repository, familyId, childIds, categoryId } = await factory();
      const task: Task = {
        id: uniqueId(),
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
        supportLevel: 'MILESTONES',
        steps: [
          { id: uniqueId(), position: 1, text: 'Primeira' },
          { id: uniqueId(), position: 2, text: 'Segunda' },
        ],
      };
      await unwrap(repository.save(task, childIds));
      const stored = await unwrap(repository.get(task.id));
      expect(stored?.task).toMatchObject({
        title: task.title,
        recurrence: task.recurrence,
        scheduledTime: '07:30',
        confirmationLevel: 'GUARDIAN',
        points: 10,
        freeOrder: true,
        supportLevel: 'MILESTONES',
      });
      expect(stored?.task.steps?.map((step) => step.text)).toEqual(['Primeira', 'Segunda']);
      expect([...(stored?.childIds ?? [])].sort()).toEqual([...childIds].sort());

      await unwrap(
        repository.save(
          { ...task, title: 'Editada', steps: [], archived: true, supportLevel: 'TASK_ONLY' },
          childIds.slice(0, 1),
          stored!.updatedAt,
        ),
      );
      const edited = await unwrap(repository.get(task.id));
      expect(edited?.task.title).toBe('Editada');
      expect(edited?.task.supportLevel).toBe('TASK_ONLY');
      expect(edited?.task.steps ?? []).toEqual([]);
      expect(edited?.childIds).toEqual(childIds.slice(0, 1));
      expect((await unwrap(repository.list())).some((entry) => entry.task.id === task.id)).toBe(
        false,
      );
    });
  });
}

export function describeTaskAtomicityContract(name: string, factory: Factory<TaskRepository>) {
  describe(`${name} saves a task all at once or not at all`, () => {
    it('keeps the stored task, steps and assignments when a save fails midway', async () => {
      const { repository, familyId, childIds, categoryId } = await factory();
      const task: Task = {
        id: uniqueId(),
        familyId,
        categoryId,
        title: 'Antes',
        icon: 'tooth',
        recurrence: { type: 'DAILY' },
        period: 'MORNING',
        confirmationLevel: 'TRUST',
        points: 5 as Points,
        freeOrder: false,
        archived: false,
        supportLevel: 'FULL',
        steps: [{ id: uniqueId(), position: 1, text: 'Original' }],
      };
      const version = await unwrap(repository.save(task, childIds));

      // The unknown child is only rejected after the task and the steps are written.
      const failed = await repository.save(
        { ...task, title: 'Depois', steps: [{ id: uniqueId(), position: 1, text: 'Nova' }] },
        [uniqueId()],
        version,
      );
      // The same code from every implementation.
      expect(failed).toMatchObject({ success: false, error: { code: 'FORBIDDEN' } });

      const stored = await unwrap(repository.get(task.id));
      expect(stored?.task.title).toBe('Antes');
      expect(stored?.task.steps?.map((step) => step.text)).toEqual(['Original']);
      expect([...(stored?.childIds ?? [])].sort()).toEqual([...childIds].sort());
      await unwrap(repository.save({ ...task, archived: true }, childIds, version));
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
      await unwrap(repository.save(reward));
      expect(await unwrap(repository.get(reward.id))).toEqual(reward);
      await unwrap(repository.save({ ...reward, archived: true }));
      expect((await unwrap(repository.list())).some((entry) => entry.id === reward.id)).toBe(false);
      expect(
        (await unwrap(repository.list({ includeArchived: true }))).some(
          (entry) => entry.id === reward.id,
        ),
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
      await unwrap(repository.save(event));
      expect(await unwrap(repository.get(event.id))).toEqual(event);
      expect(
        (
          await unwrap(
            repository.list({ childId: event.childId, from: '2030-05-01', to: '2030-05-31' }),
          )
        ).map((e) => e.id),
      ).toContain(event.id);
      expect(
        await unwrap(
          repository.list({ childId: event.childId, from: '2030-06-01', to: '2030-06-30' }),
        ),
      ).toEqual([]);
      await unwrap(repository.delete(event.id));
      expect(await unwrap(repository.get(event.id))).toBeUndefined();
      expect(await repository.delete(event.id)).toMatchObject({
        success: false,
        error: { code: 'NOT_FOUND' },
      });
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
      await unwrap(repository.save(child, preferences));
      expect(await unwrap(repository.get(child))).toEqual(preferences);
      await unwrap(repository.save(guardian, defaultPreferences({ colorScheme: 'dark' })));
      expect((await unwrap(repository.get(guardian)))?.theme).toBe('dark');
      expect((await unwrap(repository.get(child)))?.fontLevel).toBe(3);

      const adapted = {
        ...preferences,
        readAloud: true,
        hideClock: true,
        defaultSupport: 'TASK_ONLY' as const,
        quietHours: { start: '21:30', end: '07:00' },
      };
      await unwrap(repository.save(guardian, adapted));
      expect(await unwrap(repository.get(guardian))).toEqual(adapted);
      await unwrap(repository.save(guardian, { ...adapted, quietHours: null }));
      expect((await unwrap(repository.get(guardian)))?.quietHours).toBeNull();
    });
  });
}

// Ids that must stay unique across runs against a persistent database.
const uniqueId = () =>
  (globalThis as unknown as { crypto: { randomUUID(): string } }).crypto.randomUUID();

export function describeCurrentGuardianContract(name: string, factory: Factory<FamilyGateway>) {
  describe(`${name} satisfies FamilyGateway.currentGuardian`, () => {
    it('identifies the signed-in guardian and family', async () => {
      const { repository, familyId, guardianId } = await factory();
      expect(await repository.currentGuardian()).toEqual({
        success: true,
        data: {
          guardianId,
          familyId,
          displayName: expect.any(String),
          hasPin: expect.any(Boolean),
        },
      });
    });
  });
}

export function describeCategoryRepositoryContract(
  name: string,
  factory: Factory<CategoryRepository>,
) {
  describe(`${name} satisfies CategoryRepository`, () => {
    it('lists the default categories with their skills', async () => {
      const { repository } = await factory();
      const result = await repository.list();
      expect(result.success && result.data).toContainEqual({
        id: expect.any(String),
        name: 'Higiene',
        icon: 'tooth',
        skill: 'SELF_CARE',
      });
    });
  });
}

export function describeTaskVersionContract(
  name: string,
  factory: () => Promise<ContractContext<TaskRepository>>,
) {
  describe(`${name} satisfies TaskRepository versioning`, () => {
    it('saves over the version that was read, and only over it', async () => {
      const { repository, familyId, childIds, categoryId } = await factory();
      const task = {
        id: uniqueId(),
        familyId,
        categoryId,
        title: 'Versão de contrato',
        icon: 'gift',
        recurrence: { type: 'DAILY' as const },
        period: 'NIGHT' as const,
        confirmationLevel: 'TRUST' as const,
        points: 5 as Points,
        freeOrder: false,
        archived: false,
        supportLevel: 'FULL' as const,
      };
      const conflict = { success: false, error: { code: 'CONFLICT' } };
      const created = await unwrap(repository.save(task, childIds));
      expect(await unwrap(repository.get(task.id))).toMatchObject({ updatedAt: created });
      // Creating the same id again is not an update.
      expect(await repository.save(task, childIds)).toMatchObject(conflict);

      const updated = await unwrap(repository.save(task, childIds, created));
      expect(updated).not.toBe(created);
      expect(await repository.save(task, childIds, created)).toMatchObject(conflict);
      expect((await repository.save(task, childIds, updated)).success).toBe(true);
    });
  });
}

export function describeChoiceGroupRepositoryContract(
  name: string,
  factory: () => Promise<ContractContext<ChoiceGroupRepository> & { tasks: TaskRepository }>,
) {
  describe(`${name} satisfies ChoiceGroupRepository`, () => {
    it('attaches its tasks all at once or not at all', async () => {
      const { repository, tasks, familyId, childIds, categoryId } = await factory();
      const taskIds = [uniqueId(), uniqueId(), uniqueId()] as const;
      for (const id of taskIds) {
        await unwrap(
          tasks.save(
            {
              id,
              familyId,
              categoryId,
              title: 'Opção de contrato',
              icon: 'gift',
              recurrence: { type: 'DAILY' },
              period: 'NIGHT',
              confirmationLevel: 'TRUST',
              points: 5 as Points,
              freeOrder: false,
              archived: false,
              supportLevel: 'FULL',
            },
            childIds,
          ),
        );
      }
      const [first, second, third] = taskIds;
      const group = (ids: string[]): ChoiceGroup => ({
        id: uniqueId(),
        familyId,
        title: 'Escolha de contrato',
        taskIds: ids,
      });
      const groupOf = async (id: string) => (await unwrap(tasks.get(id)))?.task.choiceGroupId;

      const beforeGroup = await unwrap(tasks.get(first));
      const created = group([first, second]);
      expect((await repository.create(created)).success).toBe(true);
      // A save based on what was read before the group must not erase it.
      expect(await tasks.save(beforeGroup!.task, childIds, beforeGroup!.updatedAt)).toMatchObject({
        success: false,
        error: { code: 'CONFLICT' },
      });
      expect(await groupOf(first)).toBe(created.id);
      expect(await groupOf(second)).toBe(created.id);

      for (const other of [second, uniqueId()]) {
        expect(await repository.create(group([third, other]))).toMatchObject({
          success: false,
          error: { code: 'INVALID_CHOICE_GROUP' },
        });
      }
      expect(await groupOf(third)).toBeUndefined();
      expect(await groupOf(second)).toBe(created.id);
    });
  });
}

export function describeDigestScheduleContract(
  name: string,
  factory: Factory<DigestScheduleRepository>,
) {
  describe(`${name} satisfies DigestScheduleRepository`, () => {
    it('saves and clears the own digest time', async () => {
      const { repository } = await factory();
      expect((await repository.save('18:00')).success).toBe(true);
      expect(await repository.get()).toEqual({ success: true, data: { digestTime: '18:00' } });
      expect((await repository.save(null)).success).toBe(true);
      expect(await repository.get()).toEqual({ success: true, data: { digestTime: null } });
    });
  });
}

export interface SeededHelpRequest {
  helpRequestId: string;
  childId: string;
  day: string;
}

export function describeHelpHistoryContract(
  name: string,
  factory: () => Promise<{
    repository: Pick<HelpGateway, 'listByDay'>;
    seeded: SeededHelpRequest;
  }>,
) {
  describe(`${name} satisfies HelpGateway.listByDay`, () => {
    it('lists the requests of a child inside the day range', async () => {
      const { repository, seeded } = await factory();
      const { childId, day, helpRequestId } = seeded;
      const inside = await repository.listByDay({ childId, from: day, to: day });
      expect(inside.success && inside.data).toContainEqual(
        expect.objectContaining({
          id: helpRequestId,
          childId,
          day,
          childNickname: expect.any(String),
          taskTitle: expect.any(String),
        }),
      );
      const outside = await repository.listByDay({
        childId,
        from: '1999-01-01',
        to: '1999-01-31',
      });
      expect(outside).toEqual({ success: true, data: [] });
    });
  });
}

export interface WeeklyPanelScenario {
  panel: WeeklyPanelQuery;
  childId: string;
  day: string;
  /** Pending rows the day shows while the child has not chosen between the two alternatives. */
  pendingBeforeChoice: number;
  /** Makes the child pick the first alternative of the day's choice group. */
  chooseFirst: () => Promise<void>;
}

export function describeWeeklyPanelContract(
  name: string,
  factory: () => Promise<WeeklyPanelScenario>,
) {
  describe(`${name} satisfies WeeklyPanelQuery`, () => {
    it('counts both alternatives until the child picks one, and never the other rows of the day', async () => {
      const { panel, childId, day, pendingBeforeChoice, chooseFirst } = await factory();
      const pendingOn = async () => {
        const rows = await panel.occurrences(childId, day, day);
        expect(rows.success).toBe(true);
        return rows.success ? rows.data.filter((row) => row.status === 'PENDING').length : -1;
      };
      expect(await pendingOn()).toBe(pendingBeforeChoice);
      await chooseFirst();
      expect(await pendingOn()).toBe(pendingBeforeChoice - 1);
    });
  });
}
