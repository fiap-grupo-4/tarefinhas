import { describe, expect, it } from 'vitest';
import { archiveChild, createChild, updateChild } from '.';

const child = {
  id: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f201',
  familyId: '018f0b7e-6f6b-7c66-9a7f-0a1a0a45f202',
  nickname: 'Lia',
  avatar: 'fox',
  schoolStage: 'ELEMENTARY_1',
  archived: false,
};

describe('Child', () => {
  it('creates a valid child', () => {
    expect(createChild(child).success).toBe(true);
  });

  it('rejects an empty nickname', () => {
    expect(createChild({ ...child, nickname: '' })).toMatchObject({
      success: false,
      error: { code: 'INVALID_CHILD' },
    });
  });

  it('updates only the provided fields', () => {
    expect(updateChild(child, { nickname: 'Lia M.' })).toMatchObject({
      success: true,
      data: { nickname: 'Lia M.', avatar: 'fox' },
    });
    expect(updateChild(child, { avatar: '' }).success).toBe(false);
  });

  it('archives without losing data (RN-08)', () => {
    expect(archiveChild(child)).toEqual({ ...child, archived: true });
  });
});
