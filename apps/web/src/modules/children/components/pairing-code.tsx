'use client';

import { t } from '@app/i18n';
import { Banner, Button } from '@app/ui-web';
import { sharedStyles, useSimpleMode, useToast } from '@/shared';
import { useRemainingSeconds } from '../view-models/use-remaining-seconds';

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Mount it with `key={code}`, so that the countdown starts over with each code. */
export function PairingCode({
  code,
  expiresAt,
  nickname,
  pending,
  onNewCode,
}: {
  code: string;
  expiresAt: string;
  nickname: string;
  pending: boolean;
  onNewCode: () => void;
}) {
  const remaining = useRemainingSeconds(expiresAt);
  const simple = useSimpleMode();
  const { show } = useToast();
  const newCode = (
    <Button
      variant={remaining === 0 ? 'primary' : 'secondary'}
      label={t('parents.pairing.newCode')}
      loading={pending}
      onPress={onNewCode}
    />
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      show(t('parents.pairing.copied'));
    } catch {
      show(t('parents.pairing.copyFailed'), 'attention');
    }
  }

  if (remaining === 0) {
    return (
      <div className={sharedStyles.stack}>
        <Banner
          tone="attention"
          title={t('parents.pairing.expired')}
          message={t('parents.pairing.expiredHint')}
        />
        <div>{newCode}</div>
      </div>
    );
  }

  return (
    <div className={sharedStyles.stack}>
      <p className={sharedStyles.muted}>{t('parents.pairing.codeLabel')}</p>
      <p className={sharedStyles.code} aria-hidden="true">
        {code.slice(0, 3)} {code.slice(3)}
      </p>
      <p className={sharedStyles.srOnly}>
        {t('parents.pairing.codeSpoken', { code: code.split('').join(' ') })}
      </p>
      <p className={sharedStyles.text}>
        {t('parents.pairing.validFor', { time: clock(remaining) })}
      </p>
      <div className={sharedStyles.actions}>
        <Button iconName="notebook-pen" label={t('parents.pairing.copyCode')} onPress={copy} />
        {simple ? null : newCode}
      </div>
      <ol>
        <li>{t('parents.pairing.step1', { name: nickname })}</li>
        <li>{t('parents.pairing.step2')}</li>
        <li>{t('parents.pairing.step3')}</li>
        <li>{t('parents.pairing.step4')}</li>
      </ol>
    </div>
  );
}
