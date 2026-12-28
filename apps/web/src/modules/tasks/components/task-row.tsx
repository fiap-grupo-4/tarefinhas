'use client';

import type { ConfirmationLevel, Task } from '@app/domain';
import { t, type MessageKey } from '@app/i18n';
import { Button, Icon } from '@app/ui-web';
import Link from 'next/link';
import { sharedStyles } from '@/shared';
import { iconFor } from '../catalog';
import { summarizeTask } from '../task-summary';
import styles from './tasks.module.css';

const LEVEL_TONE: Record<ConfirmationLevel, string | undefined> = {
  TRUST: styles.toneTrust,
  GUARDIAN: styles.toneGuardian,
  EVIDENCE: styles.toneEvidence,
};

export function TaskRow({ task, onArchive }: { task: Task; onArchive: (task: Task) => void }) {
  return (
    <li className={styles.row}>
      <span className={styles.tile} aria-hidden="true">
        <Icon name={iconFor(task.icon)} size={24} />
      </span>
      <div className={styles.summary}>
        <span className={styles.rowTitle}>{task.title}</span>
        <span className={sharedStyles.muted}>{summarizeTask(task)}</span>
        <span className={styles.pills}>
          <span className={[styles.pill, LEVEL_TONE[task.confirmationLevel]].join(' ')}>
            {t(`parents.tasks.${levelKey(task.confirmationLevel)}` as MessageKey)}
          </span>
        </span>
      </div>
      <div className={styles.actions}>
        <Link
          className={sharedStyles.link}
          href={`/tarefas/${task.id}`}
          aria-label={t('parents.tasks.editTitle', { title: task.title })}
        >
          {t('parents.tasks.editLink')}
        </Link>
        <Button
          variant="secondary"
          label={t('parents.tasks.archive')}
          accessibilityLabel={t('parents.tasks.archiveName', { title: task.title })}
          onPress={() => onArchive(task)}
        />
      </div>
    </li>
  );
}

const levelKey = (level: ConfirmationLevel) =>
  level === 'TRUST' ? 'trust' : level === 'GUARDIAN' ? 'guardian' : 'evidence';
