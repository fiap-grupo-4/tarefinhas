import { createSampleFamily } from './sample-family';
import {
  describeCategoryRepositoryContract,
  describeChildRepositoryContract,
  describeChoiceGroupRepositoryContract,
  describeCurrentGuardianContract,
  describeDigestScheduleContract,
  describeHelpHistoryContract,
  describePreferencesRepositoryContract,
  describeRewardRepositoryContract,
  describeTaskAtomicityContract,
  describeTaskVersionContract,
  describeSchoolEventRepositoryContract,
  describeTaskRepositoryContract,
} from './contracts';

function context() {
  const { backend, familyId, guardianId, children } = createSampleFamily();
  return {
    backend,
    familyId,
    guardianId,
    childIds: [children.lia, children.theo],
    categoryId: backend.uuid(),
  };
}

describeChildRepositoryContract('InMemoryBackend', async () => {
  const ctx = context();
  return { repository: ctx.backend.childRepository, ...ctx };
});

describeTaskRepositoryContract('InMemoryBackend', async () => {
  const ctx = context();
  return { repository: ctx.backend.taskRepository, ...ctx };
});

describeRewardRepositoryContract('InMemoryBackend', async () => {
  const ctx = context();
  return { repository: ctx.backend.rewardRepository, ...ctx };
});

describeSchoolEventRepositoryContract('InMemoryBackend', async () => {
  const ctx = context();
  return { repository: ctx.backend.schoolEventRepository, ...ctx };
});

describePreferencesRepositoryContract('InMemoryBackend', async () => {
  const ctx = context();
  return { repository: ctx.backend.preferencesRepository, ...ctx };
});

describeCurrentGuardianContract('InMemoryBackend', async () => {
  const ctx = context();
  return { repository: ctx.backend.families, ...ctx };
});

describeCategoryRepositoryContract('InMemoryBackend', async () => {
  const ctx = context();
  return { repository: ctx.backend.categoryRepository, ...ctx };
});

describeChoiceGroupRepositoryContract('InMemoryBackend', async () => {
  const ctx = context();
  return {
    repository: ctx.backend.choiceGroupRepository,
    tasks: ctx.backend.taskRepository,
    ...ctx,
  };
});

describeDigestScheduleContract('InMemoryBackend', async () => {
  const ctx = context();
  return { repository: ctx.backend.digestSchedule, ...ctx };
});

describeHelpHistoryContract('InMemoryBackend', async () => {
  const { backend, childIds } = context();
  const childId = childIds[0] as string;
  const occurrence = [...backend.occurrences.values()].find((entry) => entry.childId === childId);
  const opened = await backend.help.request(occurrence?.id ?? '', 'contract');
  if (!opened.success) throw new Error(opened.error.code);
  return {
    repository: backend.help,
    seeded: { helpRequestId: opened.data.helpRequestId, childId, day: occurrence?.day ?? '' },
  };
});

describeTaskAtomicityContract('InMemoryBackend', async () => {
  const ctx = context();
  return { repository: ctx.backend.taskRepository, ...ctx };
});

describeTaskVersionContract('InMemoryBackend', async () => {
  const ctx = context();
  return { repository: ctx.backend.taskRepository, ...ctx };
});
