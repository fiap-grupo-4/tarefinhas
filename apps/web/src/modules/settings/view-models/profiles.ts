import type { ProfileRef } from '@app/application';
import { t } from '@app/i18n';

export interface ProfileOption {
  key: string;
  /** What the select shows. */
  label: string;
  /** Who the preview is for. */
  name: string;
  profile: ProfileRef;
}

export const profileKey = (profile: ProfileRef) => `${profile.profileType}:${profile.profileId}`;

export function guardianProfile(guardianId: string): ProfileRef {
  return { profileId: guardianId, profileType: 'GUARDIAN' };
}

export function childProfile(childId: string): ProfileRef {
  return { profileId: childId, profileType: 'CHILD' };
}

export function profileOptions(
  guardian: { id: string; displayName: string },
  children: { id: string; nickname: string }[],
): ProfileOption[] {
  const guardianRef = guardianProfile(guardian.id);
  return [
    {
      key: profileKey(guardianRef),
      label: t('parents.settings.profileOwn'),
      name: guardian.displayName,
      profile: guardianRef,
    },
    ...children.map((child) => ({
      key: profileKey(childProfile(child.id)),
      label: child.nickname,
      name: child.nickname,
      profile: childProfile(child.id),
    })),
  ];
}
