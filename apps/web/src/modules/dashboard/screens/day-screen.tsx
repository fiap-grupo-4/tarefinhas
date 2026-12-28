'use client';

import type { Child } from '@app/domain';
import { t } from '@app/i18n';
import { EmptyState } from '@app/ui-web';
import { useState } from 'react';
import { Page, QueryState, useSimpleMode } from '@/shared';
import { ChildPicker } from '../components/child-picker';
import { DayBody } from '../components/day-body';
import { useFamilyChildren } from '../view-models/use-family-data';

export function DayScreen({ day, childId }: { day: string; childId?: string | undefined }) {
  const children = useFamilyChildren();
  const family = children.data ?? [];
  const [chosenId, setChosenId] = useState(childId);
  const selected = family.find((child) => child.id === chosenId) ?? family[0];
  const simple = useSimpleMode();

  return (
    <Page
      title={
        selected ? t('parents.day.title', { name: selected.nickname }) : t('parents.titles.day')
      }
    >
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
        {() =>
          selected ? (
            <DayBody
              key={selected.id}
              day={day}
              child={selected as Child}
              family={family}
              simple={simple}
              onPickChild={(id) => setChosenId(id)}
            />
          ) : null
        }
      </QueryState>
    </Page>
  );
}
