'use client';

import { t } from '@app/i18n';
import { Banner, Button, EmptyState, Select } from '@app/ui-web';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import {
  errorMessage,
  QueryState,
  sharedStyles,
  useAppMutation,
  useSimpleMode,
  useUseCases,
} from '@/shared';
import { useChildren } from '../view-models/use-children';
import { PairingCode } from './pairing-code';

export function PairingPanel() {
  const useCases = useUseCases();
  const children = useChildren();
  const simple = useSimpleMode();
  const requested = useSearchParams().get('crianca');
  const [chosen, setChosen] = useState(requested);
  // Kept apart from the mutation, which drops its answer as soon as another code is asked for.
  const [issued, setIssued] = useState<{ childId: string; code: string; expiresAt: string }>();
  const generate = useAppMutation(
    (childId: string) => useCases.account.createPairingCode.execute({ childId }),
    { onSuccess: (answer, childId) => setIssued({ childId, ...answer }) },
  );

  return (
    <QueryState
      query={children}
      isEmpty={(list) => list.length === 0}
      empty={<EmptyState title={t('parents.pairing.noChildren')} />}
    >
      {(list) => {
        const child = list.find((entry) => entry.id === chosen) ?? list[0]!;
        const issue = () => !generate.isPending && generate.mutate(child.id);
        // A code of another child is not shown under this one.
        const code = issued?.childId === child.id ? issued : undefined;
        return (
          <div className={sharedStyles.stack}>
            {list.length > 1 ? (
              <Select
                label={t('parents.pairing.chooseChild')}
                options={list.map((entry) => ({ value: entry.id, label: entry.nickname }))}
                value={child.id}
                onValueChange={setChosen}
              />
            ) : null}
            {simple ? null : (
              <p className={sharedStyles.muted}>{t('parents.pairing.childDeviceDesc')}</p>
            )}
            {generate.error ? (
              <Banner tone="danger" message={errorMessage(generate.error)} />
            ) : null}
            {code ? (
              <PairingCode
                code={code.code}
                expiresAt={code.expiresAt}
                nickname={child.nickname}
                onNewCode={issue}
              />
            ) : (
              <div>
                <Button
                  label={t('parents.pairing.generate')}
                  loading={generate.isPending}
                  onPress={issue}
                />
              </div>
            )}
          </div>
        );
      }}
    </QueryState>
  );
}
