'use client';

import { t } from '@app/i18n';
import { Banner, Heading, SegmentedControl, Surface } from '@app/ui-web';
import { errorMessage, QueryState, sharedStyles } from '@/shared';
import { digestHourOptions, digestTimeOf, selectValueOf } from '../view-models/digest-hours';
import { useDigestTime, useSetDigestTime } from '../view-models/use-alerts';

export function DigestCard() {
  const digest = useDigestTime();
  const save = useSetDigestTime();

  return (
    <Surface padding={5}>
      <div className={sharedStyles.stack}>
        <Heading level={2}>{t('parents.alerts.digestTitle')}</Heading>
        <p className={sharedStyles.muted}>{t('parents.alerts.digestDesc')}</p>
        <QueryState query={digest}>
          {({ digestTime }) => (
            <div
              role="group"
              aria-label={t('parents.alerts.digestTime')}
              aria-busy={save.isPending}
            >
              <SegmentedControl
                label={t('parents.alerts.digestTime')}
                options={digestHourOptions(digestTime)}
                value={selectValueOf(digestTime)}
                onValueChange={(value) => {
                  // SegmentedControl has no busy state yet, so a change while saving is ignored here.
                  if (!save.isPending) save.mutate(digestTimeOf(value));
                }}
              />
            </div>
          )}
        </QueryState>
        <p role="status">{save.isPending ? t('parents.alerts.digestSaving') : null}</p>
        {save.error ? <Banner tone="danger" message={errorMessage(save.error)} /> : null}
      </div>
    </Surface>
  );
}
