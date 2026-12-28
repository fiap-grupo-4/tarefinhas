'use client';

import type { ConfirmationLevel, Task } from '@app/domain';
import { t, type MessageKey } from '@app/i18n';
import { Button, Icon, PointsBadge } from '@app/ui-web';
import { useRouter } from 'next/navigation';
import { sharedStyles } from '@/shared';
import { iconFor } from '../catalog';
import { summarizeTask } from '../task-summary';
import styles from './tasks.module.css';

const LEVEL_TONE: Record<ConfirmationLevel, string | undefined> = {
  TRUST: styles.pillMint,
  GUARDIAN: styles.pillLavender,
  EVIDENCE: styles.pillPeach,
};

const LEVEL_KEY: Record<ConfirmationLevel, MessageKey> = {
  TRUST: 'parents.tasks.trust',
  GUARDIAN: 'parents.tasks.guardian',
  EVIDENCE: 'parents.tasks.evidence',
};

export function TaskRow({ task, onArchive }: { task: Task; onArchive: (task: Task) => void }) {
  const router = useRouter();
  return (
    <li className={styles.row}>
      <span className={styles.tile} aria-hidden="true">
        <Icon name={iconFor(task.icon)} size={24} />
      </span>
      <div className={styles.summary}>
        <span className={styles.rowTitle}>{task.title}</span>
        <span className={sharedStyles.muted}>{summarizeTask(task)}</span>
      </div>
      <div className={styles.pills}>
        <span className={`${styles.pill} ${LEVEL_TONE[task.confirmationLevel]}`}>
          {t(LEVEL_KEY[task.confirmationLevel])}
        </span>
        <PointsBadge
          points={task.points}
          accessibilityLabel={t('parents.tasks.pointsCount', { count: task.points })}
        />
      </div>
      <div className={styles.actions}>
        <Button
          variant="secondary"
          iconName="pencil"
          label={t('parents.tasks.editLink')}
          accessibilityLabel={t('parents.tasks.editTitle', { title: task.title })}
          onPress={() => router.push(`/tarefas/${task.id}`)}
        />
        <Button
          variant="secondary"
          iconName="archive"
          label={t('parents.tasks.archive')}
          accessibilityLabel={t('parents.tasks.archiveName', { title: task.title })}
          onPress={() => onArchive(task)}
        />
      </div>
    </li>
  );
}
