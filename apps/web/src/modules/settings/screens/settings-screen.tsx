'use client';

import { t } from '@app/i18n';
import { Loading, Page, QueryState, sharedStyles, useLeaveGuard, useSession } from '@/shared';
import { useState } from 'react';
import { AccountSection } from '../components/account-section';
import { ProfilePills } from '../components/profile-pills';
import { PreferencesEditor } from '../components/preferences-editor';
import { profileOptions } from '../view-models/profiles';
import { useChildNames, usePreferences } from '../view-models/use-preferences';
import type { ProfileRef } from '@app/application';

export function SettingsScreen() {
  const session = useSession().data;
  const guardian = session?.status === 'GUARDIAN' ? session : undefined;
  const children = useChildNames();
  const guard = useLeaveGuard();
  const [selectedKey, setSelectedKey] = useState<string>();

  if (!guardian) return <Loading />;

  const options = profileOptions(
    { id: guardian.guardianId, displayName: guardian.displayName },
    children.data ?? [],
  );
  const current = options.find((option) => option.key === selectedKey) ?? options[0];
  if (!current) return <Loading />;

  return (
    <Page title={t('parents.titles.settings')}>
      <p className={sharedStyles.muted}>{t('parents.settings.prefsDesc')}</p>
      <ProfilePills
        label={t('parents.settings.profile')}
        options={options.map((option) => ({ key: option.key, label: option.label }))}
        value={current.key}
        onChoose={(key) => guard.request(() => setSelectedKey(key))}
      />
      <SelectedPreferences
        key={current.key}
        profile={current.profile}
        name={current.name}
        area={current.profile.profileType === 'CHILD' ? 'child' : 'guardian'}
        sampleChildName={children.data?.[0]?.nickname}
      />
      <AccountSection />
    </Page>
  );
}

function SelectedPreferences({
  profile,
  name,
  area,
  sampleChildName,
}: {
  profile: ProfileRef;
  name: string;
  area: 'guardian' | 'child';
  sampleChildName: string | undefined;
}) {
  const saved = usePreferences(profile);
  return (
    <QueryState query={saved}>
      {(preferences) => (
        <PreferencesEditor
          profile={profile}
          name={name}
          area={area}
          saved={preferences}
          sampleChildName={sampleChildName}
        />
      )}
    </QueryState>
  );
}
