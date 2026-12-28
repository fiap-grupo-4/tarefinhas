'use client';

import type { Child } from '@app/domain';
import { t } from '@app/i18n';
import { Banner, Button, Dialog, EmptyState, Heading, Surface } from '@app/ui-web';
import { useState } from 'react';
import { errorMessage, Page, QueryState, sharedStyles, useSimpleMode, useToast } from '@/shared';
import { ChildForm } from '../components/child-form';
import { ChildRow } from '../components/child-row';
import { useArchiveChild, useChildren, useSaveChild } from '../view-models/use-children';

type Editing = { kind: 'new' } | { kind: 'edit'; child: Child } | undefined;

export function ChildrenScreen() {
  const children = useChildren();
  const simple = useSimpleMode();
  const { show } = useToast();
  const [editing, setEditing] = useState<Editing>();
  const [archiving, setArchiving] = useState<Child>();
  const save = useSaveChild(() => {
    setEditing(undefined);
    show(t('parents.children.saved'));
  });
  const archive = useArchiveChild((child) => {
    setArchiving(undefined);
    show(t('parents.children.archived', { name: child.nickname }));
  });

  function open(next: Editing) {
    save.reset();
    setEditing(next);
  }

  const editedChild = editing?.kind === 'edit' ? editing.child : undefined;

  return (
    <Page title={t('parents.children.title')}>
      {editing ? (
        <Surface padding={5}>
          <div className={sharedStyles.stack}>
            <Heading level={2}>
              {editedChild
                ? t('parents.children.editName', { name: editedChild.nickname })
                : t('parents.children.add')}
            </Heading>
            <ChildForm
              key={editedChild?.id ?? 'new'}
              {...(editedChild ? { initial: editedChild } : {})}
              pending={save.isPending}
              failure={save.error}
              onSubmit={({ nickname, avatar, schoolStage }) =>
                save.mutateAsync({ childId: editedChild?.id, nickname, avatar, schoolStage })
              }
              onCancel={() => setEditing(undefined)}
            />
          </div>
        </Surface>
      ) : (
        <>
          {simple ? null : (
            <p className={sharedStyles.muted}>{t('parents.children.noCredentials')}</p>
          )}
          <div>
            <Button
              iconName="plus"
              label={t('parents.children.add')}
              onPress={() => open({ kind: 'new' })}
            />
          </div>
          <QueryState
            query={children}
            isEmpty={(list) => list.length === 0}
            empty={
              <EmptyState
                title={t('parents.children.empty')}
                description={t('parents.children.emptyHint')}
              />
            }
          >
            {(list) => (
              <ul className={sharedStyles.list}>
                {list.map((child) => (
                  <li key={child.id}>
                    <ChildRow
                      child={child}
                      onEdit={() => open({ kind: 'edit', child })}
                      onArchive={() => {
                        archive.reset();
                        setArchiving(child);
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </>
      )}
      <Dialog
        open={archiving !== undefined}
        title={t('parents.children.archiveTitle', { name: archiving?.nickname ?? '' })}
        description={t('parents.children.archiveDesc')}
        onClose={() => setArchiving(undefined)}
        closeLabel={t('common.actions.close')}
        primaryAction={{
          label: t('parents.children.archive'),
          variant: 'primary',
          // Not disabled while asking: that would throw the focus out of the dialog.
          busy: archive.isPending,
          onPress: () => archiving && !archive.isPending && archive.mutate(archiving.id),
        }}
        secondaryAction={{
          label: t('common.actions.cancel'),
          onPress: () => setArchiving(undefined),
        }}
      >
        {archive.error ? <Banner tone="danger" message={errorMessage(archive.error)} /> : null}
      </Dialog>
    </Page>
  );
}
