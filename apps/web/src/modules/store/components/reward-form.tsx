'use client';

import { rewardChangesSchema, type Reward } from '@app/domain';
import { t } from '@app/i18n';
import type { IconName } from '@app/icons';
import { Banner, Button, IconPicker, TextField } from '@app/ui-web';
import { useEffect, useRef, useState } from 'react';
import { errorMessage, Form, sharedStyles, useFieldErrors } from '@/shared';
import { rewardIconLabels, rewardIcons } from '../catalog';
import type { RewardFields } from '../view-models/use-rewards';

export function RewardForm({
  initial,
  pending,
  failure,
  onSubmit,
  onCancel,
}: {
  initial?: Reward | undefined;
  pending: boolean;
  failure: unknown;
  onSubmit: (reward: RewardFields) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [icon, setIcon] = useState(initial?.icon ?? rewardIcons[0]);
  const [cost, setCost] = useState(initial ? String(initial.cost) : '');
  const { errors, setErrors, correcting } = useFieldErrors<'title' | 'cost'>();
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    container.current?.querySelector('input')?.focus();
  }, []);

  function submit() {
    const reward = { title: title.trim(), icon, cost: Number(cost) };
    const validTitle = rewardChangesSchema.safeParse({ title: reward.title }).success;
    const validCost =
      /^\d+$/.test(cost.trim()) && rewardChangesSchema.safeParse({ cost: reward.cost }).success;
    setErrors({
      ...(validTitle ? {} : { title: t('parents.rewards.titleInvalid') }),
      ...(validCost ? {} : { cost: t('parents.rewards.costInvalid') }),
    });
    if (validTitle && validCost) return onSubmit(reward);
  }

  return (
    <div ref={container}>
      <Form onSubmit={submit}>
        <TextField
          label={t('parents.rewards.nameRequired')}
          value={title}
          onChangeText={correcting(setTitle, 'title')}
          helperText={t('parents.rewards.nameHint')}
          autoComplete="off"
          {...(errors.title ? { error: errors.title } : {})}
        />
        <IconPicker
          label={t('parents.rewards.iconRequired')}
          options={[...rewardIcons]}
          optionLabels={rewardIconLabels}
          value={icon as IconName}
          onValueChange={setIcon}
        />
        <TextField
          label={t('parents.rewards.costLabel')}
          value={cost}
          onChangeText={correcting(setCost, 'cost')}
          keyboardType="numeric"
          autoComplete="off"
          {...(errors.cost ? { error: errors.cost } : {})}
        />
        {failure ? <Banner tone="danger" message={errorMessage(failure)} /> : null}
        <div className={sharedStyles.actions}>
          <Button submit label={t('parents.rewards.save')} loading={pending} />
          <Button variant="secondary" label={t('common.actions.cancel')} onPress={onCancel} />
        </div>
      </Form>
    </div>
  );
}
