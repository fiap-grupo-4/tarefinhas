'use client';

import type { Child } from '@app/domain';
import { t } from '@app/i18n';
import type { IconName } from '@app/icons';
import { Avatar, Button, Icon, Surface } from '@app/ui-web';
import Link from 'next/link';
import { sharedStyles } from '@/shared';
import { avatarIcons, schoolStageLabel } from '../catalog';

function ChildAvatar({ child }: { child: Child }) {
  const icon = (avatarIcons as string[]).includes(child.avatar);
  return icon ? (
    <Icon name={child.avatar as IconName} size={32} />
  ) : (
    <Avatar name={child.nickname} />
  );
}

export function ChildRow({
  child,
  onEdit,
  onArchive,
}: {
  child: Child;
  onEdit: () => void;
  onArchive: () => void;
}) {
  const name = child.nickname;
  return (
    <Surface padding={4}>
      <div className={sharedStyles.row}>
        <div className={sharedStyles.identity}>
          <ChildAvatar child={child} />
          <div>
            <strong>{name}</strong>
            <p className={sharedStyles.muted}>{schoolStageLabel(child.schoolStage)}</p>
          </div>
        </div>
        <div className={sharedStyles.actions}>
          <Button
            variant="secondary"
            iconName="pencil"
            label={t('parents.children.edit')}
            accessibilityLabel={t('parents.children.editName', { name })}
            onPress={onEdit}
          />
          <Button
            variant="secondary"
            iconName="archive"
            label={t('parents.children.archive')}
            accessibilityLabel={t('parents.children.archiveName', { name })}
            onPress={onArchive}
          />
          <Link
            className={sharedStyles.link}
            href={`/criancas/parear?crianca=${child.id}`}
            aria-label={t('parents.children.pairName', { name })}
          >
            {t('parents.children.pair')}
          </Link>
        </div>
      </div>
    </Surface>
  );
}
