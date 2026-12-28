'use client';

import type { ApprovalHistoryItem } from '@app/application';
import { t } from '@app/i18n';
import { EmptyState, Select, Surface } from '@app/ui-web';
import { useState } from 'react';
import { Page, queryKeys, QueryState, sharedStyles, useAppQuery, useUseCases } from '@/shared';
import { formatDateTime } from '../format';

const ALL = 'all';

function HistoryEntry({ entry }: { entry: ApprovalHistoryItem }) {
  const name = entry.guardianName ?? t('parents.history.someone');
  return (
    <Surface padding={4}>
      <strong>{entry.title}</strong>
      <p className={sharedStyles.text}>
        {entry.childNickname} ·{' '}
        {entry.decision === 'APPROVE'
          ? t('parents.history.approved', { name })
          : t('parents.history.returned', { name })}
      </p>
      {entry.message ? (
        <p className={sharedStyles.text}>
          {t('parents.history.message', { message: entry.message })}
        </p>
      ) : null}
      <p className={sharedStyles.muted}>{formatDateTime(entry.createdAt)}</p>
    </Surface>
  );
}

export function ApprovalHistoryScreen() {
  const useCases = useUseCases();
  const [childId, setChildId] = useState(ALL);
  const children = useAppQuery(queryKeys.children, () =>
    useCases.children.listChildren.execute({}),
  );
  const filter = childId === ALL ? {} : { childId };
  const history = useAppQuery([...queryKeys.history, childId], () =>
    useCases.confirmation.getApprovalHistory.execute(filter),
  );

  return (
    <Page title={t('parents.titles.history')} backTo="/familia">
      {children.data?.length ? (
        <Select
          label={t('parents.history.childFilter')}
          value={childId}
          onValueChange={setChildId}
          options={[
            { value: ALL, label: t('parents.history.allChildren') },
            ...children.data.map((child) => ({ value: child.id, label: child.nickname })),
          ]}
        />
      ) : null}
      <QueryState
        query={history}
        isEmpty={(entries) => entries.length === 0}
        empty={
          <EmptyState
            title={t('parents.history.empty')}
            description={t('parents.history.emptyHint')}
          />
        }
      >
        {(entries) => (
          <ul className={sharedStyles.list}>
            {entries.map((entry) => (
              <li key={`${entry.occurrenceId}-${entry.createdAt}`}>
                <HistoryEntry entry={entry} />
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Page>
  );
}
