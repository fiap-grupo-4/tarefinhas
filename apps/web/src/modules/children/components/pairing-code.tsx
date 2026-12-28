'use client';

import { businessRules } from '@app/domain';
import { t } from '@app/i18n';
import { Banner, Button, Heading, Icon } from '@app/ui-web';
import { useEffect, useRef } from 'react';
import { sharedStyles, useSimpleMode, useToast } from '@/shared';
import { useRemainingSeconds } from '../view-models/use-remaining-seconds';

const VALIDITY_SECONDS = businessRules.pairingCode.validityMinutes * 60;

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function PairingCode({
  code,
  expiresAt,
  nickname,
  onNewCode,
}: {
  code: string;
  expiresAt: string;
  nickname: string;
  onNewCode: () => void;
}) {
  // A clock behind the server's would show more than the code is valid for.
  const remaining = Math.min(useRemainingSeconds(expiresAt), VALIDITY_SECONDS);
  const simple = useSimpleMode();
  const { show } = useToast();
  const region = useRef<HTMLDivElement>(null);
  const expired = remaining === 0;

  // The button that asked for the code may be gone: the focus goes to the code instead of nowhere.
  useEffect(() => {
    if (document.activeElement === document.body) region.current?.focus();
  }, [code]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      show(t('parents.pairing.copied'));
    } catch {
      show(t('parents.pairing.copyFailed'), 'attention');
    }
  }

  return (
    <div ref={region} tabIndex={-1} className={sharedStyles.stack}>
      {expired ? (
        <Banner
          tone="attention"
          title={t('parents.pairing.expired')}
          message={t('parents.pairing.expiredHint')}
        />
      ) : (
        <>
          <Heading level={2}>{t('parents.pairing.codeLabel')}</Heading>
          <p className={sharedStyles.code} aria-hidden="true">
            {code.slice(0, 3)} {code.slice(3)}
          </p>
          <p className={sharedStyles.srOnly}>
            {t('parents.pairing.codeSpoken', { code: code.split('').join(' ') })}
          </p>
          <p className={sharedStyles.identity}>
            <Icon name="clock" />
            {t('parents.pairing.validFor', { time: clock(remaining) })}
          </p>
        </>
      )}
      <div className={sharedStyles.actions}>
        {expired ? null : (
          <Button iconName="copy" label={t('parents.pairing.copyCode')} onPress={copy} />
        )}
        {/* Never disabled while asking: a disabled button throws the focus away. */}
        {expired || !simple ? (
          <Button
            variant={expired ? 'primary' : 'secondary'}
            label={t('parents.pairing.newCode')}
            onPress={onNewCode}
          />
        ) : null}
      </div>
      {expired ? null : (
        <ol>
          <li>{t('parents.pairing.step1', { name: nickname })}</li>
          <li>{t('parents.pairing.step2')}</li>
          <li>{t('parents.pairing.step3')}</li>
          <li>{t('parents.pairing.step4')}</li>
        </ol>
      )}
    </div>
  );
}
