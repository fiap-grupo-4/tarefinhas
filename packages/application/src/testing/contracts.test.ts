import { createSampleFamily } from './sample-family';
import {
  describeChildRepositoryContract,
  describePreferencesRepositoryContract,
  describeRewardRepositoryContract,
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
