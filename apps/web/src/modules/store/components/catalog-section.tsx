'use client';

import type { Reward } from '@app/domain';
import { t } from '@app/i18n';
import { Button, Dialog, EmptyState, Surface } from '@app/ui-web';
import { useRef, useState } from 'react';
import { errorMessage, QueryState, sharedStyles, useToast } from '@/shared';
import { useArchiveReward, useRewards, useSaveReward } from '../view-models/use-rewards';
import { FocusableSection } from './focusable-section';
import { RewardForm } from './reward-form';
import { RewardList } from './reward-list';

type Editing = { reward?: Reward } | undefined;

export function CatalogSection() {
  const rewards = useRewards();
  const { show } = useToast();
  const heading = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement>(null);
  const [editing, setEditing] = useState<Editing>();
  const [archiving, setArchiving] = useState<Reward>();
  const save = useSaveReward(() => {
    close();
    show(t('parents.rewards.saved'));
  });
  const archive = useArchiveReward((reward) => {
    setArchiving(undefined);
    heading.current?.focus();
    show(t('parents.rewards.archived', { name: reward.title }));
  });

  function open(next: Editing) {
    save.reset();
    opener.current = document.activeElement as HTMLElement;
    setEditing(next);
  }

  function close() {
    setEditing(undefined);
    opener.current?.focus();
  }

  return (
    <FocusableSection title={t('parents.rewards.experiences')} headingRef={heading}>
      <div>
        <Button
          variant="secondary"
          iconName="plus"
          label={t('parents.rewards.new')}
          onPress={() => open({})}
        />
      </div>
      {editing ? (
        <Surface padding={5}>
          <RewardForm
            key={editing.reward?.id ?? 'new'}
            initial={editing.reward}
            pending={save.isPending}
            failure={save.error}
            onSubmit={(reward) => save.mutateAsync({ ...reward, rewardId: editing.reward?.id })}
            onCancel={close}
          />
        </Surface>
      ) : null}
      <QueryState
        query={rewards}
        isEmpty={({ items }) => items.length === 0}
        empty={
          <EmptyState
            title={t('parents.rewards.emptyCatalog')}
            description={t('parents.rewards.emptyCatalogHint')}
          />
        }
      >
        {({ items }) => (
          <>
            <RewardList
              rewards={items}
              onEdit={(reward) => open({ reward })}
              onArchive={(reward) => {
                archive.reset();
                setArchiving(reward);
              }}
            />
            <p className={sharedStyles.muted}>{t('parents.rewards.archiveNote')}</p>
          </>
        )}
      </QueryState>
      <Dialog
        open={archiving !== undefined}
        title={t('parents.rewards.archiveTitle', { name: archiving?.title ?? '' })}
        description={
          archive.error ? errorMessage(archive.error) : t('parents.rewards.archiveNote')
        }
        onClose={() => setArchiving(undefined)}
        closeLabel={t('common.actions.close')}
        primaryAction={{
          label: t('parents.rewards.archive'),
          variant: 'primary',
          disabled: archive.isPending,
          onPress: () => archiving && !archive.isPending && archive.mutate(archiving.id),
        }}
        secondaryAction={{
          label: t('common.actions.cancel'),
          onPress: () => setArchiving(undefined),
        }}
      />
    </FocusableSection>
  );
}
