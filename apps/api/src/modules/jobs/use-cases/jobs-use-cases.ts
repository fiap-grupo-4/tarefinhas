import { businessRules, generationWindow, localDateIn, planOccurrences } from '@app/domain';
import type { Clock } from '../../../shared/clock';
import type { UnitOfWork } from '../../../shared/db';
import type { StorageGateway } from '../../../shared/storage';
import type { AlertsUseCases } from '../../alerts';
import type { TasksRepository } from '../../tasks';
import type { JobsRepository } from '../repositories/jobs-repository';

export interface JobsRepositories {
  jobs: JobsRepository;
  tasks: TasksRepository;
}

export function createJobsUseCases(deps: {
  uow: UnitOfWork<JobsRepositories>;
  clock: Clock;
  storage: StorageGateway;
  alerts: Pick<AlertsUseCases, 'sendDailyDigests'>;
}) {
  return {
    async generateOccurrences(): Promise<{ families: number; created: number }> {
      let created = 0;
      const families = await deps.uow.read.jobs.listFamilies();
      for (const family of families) {
        created += await deps.uow.transaction(async ({ jobs, tasks }) => {
          const window = generationWindow(localDateIn(family.timezone, deps.clock.now()));
          const [activeTasks, assignments, archived, existing] = await Promise.all([
            jobs.activeTasks(family.id),
            jobs.assignments(family.id),
            jobs.archivedChildIds(family.id),
            jobs.existingOccurrences(family.id, window.from, window.to),
          ]);
          const planned = planOccurrences({
            tasks: activeTasks,
            assignments,
            archivedChildIds: new Set(archived),
            existing,
            from: window.from,
            to: window.to,
          });
          return tasks.insertOccurrences(family.id, planned);
        });
      }
      return { families: families.length, created };
    },

    async closeDay(): Promise<{
      families: number;
      notDone: number;
      hidden: number;
      evidenceRemoved: number;
    }> {
      let notDone = 0;
      let hidden = 0;
      const families = await deps.uow.read.jobs.listFamilies();
      for (const family of families) {
        const today = localDateIn(family.timezone, deps.clock.now());
        const result = await deps.uow.transaction(({ jobs }) =>
          jobs.closeDaysBefore(family.id, today),
        );
        notDone += result.notDone;
        hidden += result.hidden;
      }
      const cutoff = new Date(
        deps.clock.now().getTime() - businessRules.evidence.retentionDays * 86_400_000,
      );
      const evidenceRemoved = await deps.storage.removeOlderThan(cutoff);
      return { families: families.length, notDone, hidden, evidenceRemoved };
    },

    dailyDigest() {
      return deps.alerts.sendDailyDigests();
    },
  };
}

export type JobsUseCases = ReturnType<typeof createJobsUseCases>;
