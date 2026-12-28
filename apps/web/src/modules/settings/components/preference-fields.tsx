'use client';

import type { Preferences } from '@app/domain';
import { t, type MessageKey } from '@app/i18n';
import type { FontLevel } from '@app/tokens';
import { Select, SegmentedControl, Surface, Switch, TimeField } from '@app/ui-web';
import { sharedStyles } from '@/shared';
import styles from './preference-fields.module.css';
import { QUIET_HOURS_DEFAULT, supportOptions, withQuietHours } from '../view-models/draft';

type Option<T extends string> = { value: T; label: string };

const fontLevelLabels: Record<FontLevel, string> = { 1: '100%', 2: '115%', 3: '130%', 4: '150%' };
const fontLevelOptions: Option<string>[] = Object.entries(fontLevelLabels).map(
  ([value, label]) => ({
    value,
    label,
  }),
);

function optionsOf<T extends string>(values: readonly T[], keyOf: Record<T, MessageKey>) {
  return values.map((value) => ({ value, label: t(keyOf[value]) }));
}

const themeOptions = optionsOf(['light', 'dark'] as const, {
  light: 'parents.settings.light',
  dark: 'parents.settings.dark',
});
const contrastOptions = optionsOf(['standard', 'high'] as const, {
  standard: 'parents.settings.contrastNormal',
  high: 'parents.settings.contrastHigh',
});
const fontOptions = optionsOf(['default', 'readable', 'dyslexia'] as const, {
  default: 'parents.settings.fontDefault',
  readable: 'parents.settings.fontReadable',
  dyslexia: 'parents.settings.fontDyslexia',
});
const complexityOptions = optionsOf(['standard', 'simple'] as const, {
  standard: 'parents.settings.complexityFull',
  simple: 'parents.settings.complexitySimple',
});

export function PreferenceFields({
  draft,
  quietError,
  isChild,
  onChange,
}: {
  draft: Preferences;
  quietError?: string | undefined;
  /** Default task support only means something for a child, who has tasks. */
  isChild: boolean;
  onChange: (patch: Partial<Preferences>) => void;
}) {
  const quiet = draft.quietHours;
  return (
    <div className={sharedStyles.stack}>
      <Surface padding={4}>
        <div className={sharedStyles.stack}>
          <SegmentedControl
            label={t('parents.settings.fontLevel')}
            options={fontLevelOptions}
            value={String(draft.fontLevel)}
            onValueChange={(level) => onChange({ fontLevel: Number(level) as FontLevel })}
          />
          <SegmentedControl
            label={t('parents.settings.contrast')}
            options={contrastOptions}
            value={draft.contrast}
            onValueChange={(contrast) => onChange({ contrast })}
          />
          <SegmentedControl
            label={t('parents.settings.theme')}
            options={themeOptions}
            value={draft.theme}
            onValueChange={(theme) => onChange({ theme })}
          />
          <SegmentedControl
            label={t('parents.settings.fontFamily')}
            options={fontOptions}
            value={draft.fontFamily}
            onValueChange={(fontFamily) => onChange({ fontFamily })}
          />
          <SegmentedControl
            label={t('parents.settings.complexity')}
            options={complexityOptions}
            value={draft.complexity}
            onValueChange={(complexity) => onChange({ complexity })}
          />
        </div>
      </Surface>
      <Surface padding={4}>
        <div className={sharedStyles.stack}>
          <div className={styles.switchRow}>
            <Switch
              label={t('parents.settings.motion')}
              value={draft.reducedMotion}
              onValueChange={(reducedMotion) => onChange({ reducedMotion })}
            />
          </div>
          <div className={styles.switchRow}>
            <Switch
              label={t('parents.settings.sounds')}
              value={draft.sounds}
              onValueChange={(sounds) => onChange({ sounds })}
            />
          </div>
          <div className={styles.switchRow}>
            <Switch
              label={t('parents.settings.readAloud')}
              helperText={t('parents.settings.readAloudHint')}
              value={draft.readAloud}
              onValueChange={(readAloud) => onChange({ readAloud })}
            />
          </div>
          <div className={styles.switchRow}>
            <Switch
              label={t('parents.settings.hideClock')}
              helperText={t('parents.settings.hideClockHint')}
              value={draft.hideClock}
              onValueChange={(hideClock) => onChange({ hideClock })}
            />
          </div>
        </div>
      </Surface>
      <Surface padding={4}>
        <div className={sharedStyles.stack}>
          {isChild ? (
            <Select
              label={t('parents.settings.support')}
              helperText={t('parents.settings.supportHint')}
              options={supportOptions()}
              value={draft.defaultSupport}
              onValueChange={(defaultSupport) => onChange({ defaultSupport })}
            />
          ) : null}
          <div className={styles.switchRow}>
            <Switch
              label={t('parents.settings.quietHours')}
              helperText={t('parents.settings.quietHoursHint')}
              value={quiet !== null}
              onValueChange={(on) => onChange({ quietHours: on ? QUIET_HOURS_DEFAULT : null })}
            />
          </div>
          {quiet ? (
            <div className={sharedStyles.stack}>
              <TimeField
                label={t('parents.settings.quietStart')}
                value={quiet.start}
                onValueChange={(start) =>
                  onChange({ quietHours: withQuietHours(quiet, { start }) })
                }
              />
              <TimeField
                label={t('parents.settings.quietEnd')}
                value={quiet.end}
                {...(quietError ? { error: quietError } : {})}
                onValueChange={(end) => onChange({ quietHours: withQuietHours(quiet, { end }) })}
              />
            </div>
          ) : null}
        </div>
      </Surface>
    </div>
  );
}
