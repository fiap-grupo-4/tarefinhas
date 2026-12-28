import { describe, expect, it } from 'vitest';
import { createSampleFamily, createUseCases } from '../testing';

describe('Daily digest time (RN-49)', () => {
  it('is off until the guardian picks an hour, and can be turned off again', async () => {
    const useCases = createUseCases(createSampleFamily().backend);
    const read = () => useCases.alerts.getDigestTime.execute();
    expect(await read()).toEqual({ success: true, data: { digestTime: null } });
    await useCases.alerts.setDigestTime.execute({ digestTime: '18:00' });
    expect(await read()).toEqual({ success: true, data: { digestTime: '18:00' } });
    await useCases.alerts.setDigestTime.execute({ digestTime: null });
    expect(await read()).toEqual({ success: true, data: { digestTime: null } });
  });

  it('only accepts full hours', async () => {
    const useCases = createUseCases(createSampleFamily().backend);
    expect(await useCases.alerts.setDigestTime.execute({ digestTime: '18:30' })).toMatchObject({
      success: false,
      error: { code: 'INVALID_DIGEST_TIME' },
    });
    expect(await useCases.alerts.getDigestTime.execute()).toEqual({
      success: true,
      data: { digestTime: null },
    });
  });
});
