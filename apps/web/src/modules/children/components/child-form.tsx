'use client';

import { childChangesSchema } from '@app/domain';
import { t } from '@app/i18n';
import type { IconName } from '@app/icons';
import { Banner, Button, IconPicker, SegmentedControl, TextField } from '@app/ui-web';
import { useState } from 'react';
import { errorMessage, Form, sharedStyles } from '@/shared';
import { avatarIcons, avatarLabels, schoolStageOptions } from '../catalog';
import type { ChildProfileInput } from '../view-models/use-children';

const emptyProfile: ChildProfileInput = {
  nickname: '',
  avatar: avatarIcons[0] as string,
  schoolStage: 'ELEMENTARY_1',
};

function nicknameError(nickname: string) {
  if (childChangesSchema.safeParse({ nickname }).success) return undefined;
  return nickname.trim()
    ? t('parents.children.nicknameTooLong')
    : t('parents.children.nicknameMissing');
}

export function ChildForm({
  initial = emptyProfile,
  pending,
  failure,
  onSubmit,
  onCancel,
}: {
  initial?: ChildProfileInput;
  pending: boolean;
  failure: unknown;
  onSubmit: (profile: ChildProfileInput) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const [profile, setProfile] = useState(initial);
  const [error, setError] = useState<string>();
  const update = (field: keyof ChildProfileInput) => (value: string) =>
    setProfile((current) => ({ ...current, [field]: value }));

  function submit() {
    const message = nicknameError(profile.nickname);
    setError(message);
    if (!message) return onSubmit({ ...profile, nickname: profile.nickname.trim() });
  }

  return (
    <Form onSubmit={submit}>
      <TextField
        label={t('parents.children.nicknameLabel')}
        value={profile.nickname}
        onChangeText={(typed) => {
          setError(undefined);
          update('nickname')(typed);
        }}
        helperText={t('parents.children.nicknameHint')}
        autoComplete="off"
        required
        // The label of this field already says it.
        requiredMark=""
        {...(error ? { error } : {})}
      />
      <IconPicker
        label={t('parents.children.avatarLabel')}
        options={avatarIcons}
        optionLabels={avatarLabels}
        value={profile.avatar as IconName}
        onValueChange={update('avatar')}
      />
      <SegmentedControl
        label={t('parents.children.stageLabel')}
        options={schoolStageOptions}
        value={profile.schoolStage}
        onValueChange={update('schoolStage')}
      />
      {failure ? <Banner tone="danger" message={errorMessage(failure)} /> : null}
      <div className={sharedStyles.actions}>
        <Button submit label={t('parents.children.save')} loading={pending} />
        {onCancel ? (
          <Button variant="secondary" label={t('common.actions.cancel')} onPress={onCancel} />
        ) : null}
      </div>
    </Form>
  );
}
