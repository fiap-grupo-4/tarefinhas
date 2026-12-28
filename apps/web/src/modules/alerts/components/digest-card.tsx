'use client';

import { t } from '@app/i18n';
import { Heading, Select, Surface } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import { digestHourOptions, digestTimeOf, selectValueOf } from '../view-models/digest-hours';
import { useDigestTime, useSetDigestTime } from '../view-models/use-alerts';

export function DigestCard() {
  const digest = useDigestTime();
  const save = useSetDigestTime();
  const savedHour = digest.data?.digestTime ?? null;

  return (
    <Surface padding={5}>
      <div className={sharedStyles.stack}>
        <Heading level={2}>{t('parents.alerts.digestTitle')}</Heading>
        <p className={sharedStyles.muted}>{t('parents.alerts.digestDesc')}</p>
        {digest.data === undefined ? null : (
          <Select
            label={t('parents.alerts.digestTime')}
            options={digestHourOptions(savedHour)}
            value={selectValueOf(savedHour)}
            disabled={save.isPending}
            onValueChange={(value) => save.mutate(digestTimeOf(value))}
          />
        )}
      </div>
    </Surface>
  );
}
