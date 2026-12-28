'use client';

import { t } from '@app/i18n';
import { Button } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import styles from './pin-keypad.module.css';

const PIN_LENGTH = 4;
const firstRows = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/** How much of the PIN is typed, without showing it. */
export function PinDots({ value }: { value: string }) {
  return (
    <>
      <div className={styles.dots} aria-hidden="true">
        {Array.from({ length: PIN_LENGTH }, (_, position) => (
          <span key={position} className={position < value.length ? styles.filled : styles.dot} />
        ))}
      </div>
      <p className={sharedStyles.srOnly} role="status">
        {t('parents.pin.typed', { count: value.length })}
      </p>
    </>
  );
}

/** For who prefers touching big numbers to the keyboard of the device; both fill the same field. */
export function PinKeypad({ value, onChange }: { value: string; onChange: (pin: string) => void }) {
  const digit = (number: string) => (
    <Button
      key={number}
      variant="secondary"
      label={number}
      onPress={() => onChange(`${value}${number}`.slice(0, PIN_LENGTH))}
    />
  );
  return (
    <div className={styles.keys}>
      {firstRows.map(digit)}
      <Button
        variant="secondary"
        label={t('parents.pin.erase')}
        accessibilityLabel={t('parents.pin.eraseLast')}
        onPress={() => onChange(value.slice(0, -1))}
      />
      {digit('0')}
      <Button
        variant="secondary"
        label={t('parents.pin.clear')}
        accessibilityLabel={t('parents.pin.clearLabel')}
        onPress={() => onChange('')}
      />
    </div>
  );
}
