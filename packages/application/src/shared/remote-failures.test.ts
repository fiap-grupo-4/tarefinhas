import { defaultPreferences, fail } from '@app/domain';
import { describe, expect, it, vi } from 'vitest';
import { createSampleFamily, createUseCases } from '../testing';
import { appError } from './app-error';

const offline = async () => fail(appError('REMOTE_ERROR', 'offline'));
const failed = { success: false, error: { code: 'REMOTE_ERROR' } };
const profile = { profileId: 'guardian', profileType: 'GUARDIAN' as const };

function setup() {
  const sample = createSampleFamily();
  return { ...sample, useCases: createUseCases(sample.backend) };
}

describe('Preferences with an unreachable server', () => {
  it('neither caches nor reports success when the save fails', async () => {
    const { backend, useCases } = setup();
    vi.spyOn(backend.preferencesRepository, 'save').mockImplementation(offline);
    const cacheWrite = vi.spyOn(backend.preferencesCache, 'write');
    const saved = await useCases.settings.savePreferences.execute({
      profile,
      preferences: defaultPreferences(),
    });
    expect(saved).toMatchObject(failed);
    expect(cacheWrite).not.toHaveBeenCalled();
  });

  it('falls back to the cache on a failed read', async () => {
    const { backend, useCases } = setup();
    vi.spyOn(backend.preferencesRepository, 'get').mockImplementation(offline);
    await backend.preferencesCache.write(profile, defaultPreferences({ colorScheme: 'dark' }));
    expect(await useCases.settings.getPreferences.execute({ profile })).toMatchObject({
      success: true,
      data: { theme: 'dark' },
    });
  });
});

describe('Use cases propagate remote failures', () => {
  it('from reads', async () => {
    const { backend, children, useCases } = setup();
    vi.spyOn(backend.myDay, 'items').mockImplementation(offline);
    vi.spyOn(backend.balances, 'balance').mockImplementation(offline);
    vi.spyOn(backend.families, 'listGuardians').mockImplementation(offline);
    vi.spyOn(backend.auth, 'currentUser').mockImplementation(offline);
    const childId = children.lia;
    for (const result of [
      await useCases.dashboard.getMyDay.execute({ childId }),
      await useCases.store.listRewards.execute({ childId }),
      await useCases.account.listGuardians.execute(),
      await useCases.account.getCurrentSession.execute(),
    ]) {
      expect(result).toMatchObject(failed);
    }
  });

  it('from writes', async () => {
    const { backend, familyId, children, useCases } = setup();
    vi.spyOn(backend.childRepository, 'save').mockImplementation(offline);
    vi.spyOn(backend.rewardRepository, 'save').mockImplementation(offline);
    vi.spyOn(backend.taskRepository, 'save').mockImplementation(offline);
    const sync = vi.spyOn(backend.commands, 'syncTaskOccurrences');
    for (const result of [
      await useCases.children.updateChild.execute({
        childId: children.lia,
        changes: { nickname: 'Li' },
      }),
      await useCases.store.createReward.execute({
        familyId,
        reward: { title: 'Park', icon: 'tree', cost: 5 },
      }),
      await useCases.tasks.archiveTask.execute({
        taskId: [...backend.tasks.keys()][0] as string,
      }),
    ]) {
      expect(result).toMatchObject(failed);
    }
    expect(sync).not.toHaveBeenCalled();
  });
});
