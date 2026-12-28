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
            <SegmentedControl
              label={t('parents.alerts.digestTime')}
              options={digestHourOptions(digestTime)}
              value={selectValueOf(digestTime)}
              disabled={save.isPending}
              onValueChange={(value) => save.mutate(digestTimeOf(value))}
            />
          )}
        </QueryState>
        {save.error ? <Banner tone="danger" message={errorMessage(save.error)} /> : null}
      </div>
    </Surface>
  );
}
