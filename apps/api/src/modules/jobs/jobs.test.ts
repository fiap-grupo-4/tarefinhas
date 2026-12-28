import type { Occurrence, Points, Task, TaskAssignment } from '@app/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createTestContext,
  createTestServer,
  ids,
  now,
  type TestContext,
} from '../../testing/test-application';
import type { JobsRepository } from './repositories/jobs-repository';

class FakeJobsRepository implements JobsRepository {
  tasks: Task[] = [];
  links: TaskAssignment[] = [];
  closed: { familyId: string; day: string }[] = [];

  constructor(private readonly context: () => TestContext) {}

  async listFamilies() {
    return [{ id: ids.familyA, timezone: 'America/Sao_Paulo' }];
  }
  async activeTasks() {
    return this.tasks;
  }
  async assignments() {
    return this.links;
  }
  async archivedChildIds() {
    return [];
  }
  async existingOccurrences(): Promise<Pick<Occurrence, 'taskId' | 'childId' | 'day'>[]> {
    return [...this.context().repositories.tasks.occurrences.values()];
  }
  async closeDaysBefore(familyId: string, day: string) {
    this.closed.push({ familyId, day });
    return { hidden: 1, notDone: 2 };
  }
}

let app: FastifyInstance;
let context: TestContext;
let jobs: FakeJobsRepository;
const headers = { 'x-jobs-secret': 'jobs-secret-for-tests' };

async function setup() {
  jobs = new FakeJobsRepository(() => context);
  context = createTestContext({ jobs });
  jobs.tasks = [
    {
      id: ids.task,
      familyId: ids.familyA,
      supportLevel: 'FULL',
      categoryId: ids.skill,
      title: 'Regar as plantas',
      icon: 'sprout',
      recurrence: { type: 'WEEKDAYS', days: [1, 3, 5] },
      period: 'AFTERNOON',
      confirmationLevel: 'TRUST',
      points: 3 as Points,
      freeOrder: false,
      archived: false,
    },
  ];
  jobs.links = [{ taskId: ids.task, childId: ids.childA }];
  ({ app } = await createTestServer(context));
}

afterEach(async () => {
  await app.close();
});

describe('Scheduled jobs (B-07)', () => {
  it('generates occurrences idempotently', async () => {
    await setup();
    const first = await app.inject({ method: 'POST', url: '/jobs/generate-occurrences', headers });
    expect(first.json()).toEqual({ families: 1, created: 5 });
    const second = await app.inject({ method: 'POST', url: '/jobs/generate-occurrences', headers });
    expect(second.json()).toEqual({ families: 1, created: 0 });
  });

  it('closes past days in the family timezone and cleans old evidence', async () => {
    await setup();
    context.ports.storage.files.set('old.jpg', new Date(now.getTime() - 31 * 86_400_000));
    context.ports.storage.files.set('recent.jpg', new Date(now.getTime() - 86_400_000));
    const response = await app.inject({ method: 'POST', url: '/jobs/close-day', headers });
    expect(response.json()).toEqual({ families: 1, notDone: 2, hidden: 1, evidenceRemoved: 1 });
    expect(jobs.closed).toEqual([{ familyId: ids.familyA, day: '2026-12-16' }]);
    expect([...context.ports.storage.files.keys()]).toEqual(['recent.jpg']);
  });
});
