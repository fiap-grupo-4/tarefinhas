import type { IconName } from '@app/icons';
import type { ListItemProps } from '@app/ui-contracts';
import { Avatar } from '../../base/avatar/avatar';
import { Icon } from '../../base/icon/icon';
import styles from './list-item.module.scss';

export function ListItem({
  title,
  description,
  leadingIconName,
  avatarName,
  trailing = 'chevron',
  onPress,
  accessibilityLabel,
  testID,
}: ListItemProps) {
  const content = (
    <>
      {avatarName ? <Avatar name={avatarName} /> : null}
      {!avatarName && leadingIconName ? (
        <span className={styles.leading}>
          <Icon name={leadingIconName as IconName} />
        </span>
      ) : null}
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {description ? <span className={styles.description}>{description}</span> : null}
      </span>
      {trailing === 'chevron' ? (
        <span className={styles.trailing}>
          <Icon name="chevron-right" />
        </span>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <button
        type="button"
        className={styles.item}
        onClick={onPress}
        aria-label={accessibilityLabel}
        data-testid={testID}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={styles.item} aria-label={accessibilityLabel} data-testid={testID}>
      {content}
    </div>
  );
}
