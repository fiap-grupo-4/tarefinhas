import type { AvatarProps } from '@app/ui-contracts';
import styles from './avatar.module.scss';

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function Avatar({ name, imageUrl, size = 40, testID }: AvatarProps) {
  const label = name;
  return (
    <span
      className={styles.avatar}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
      data-testid={testID}
    >
      {imageUrl ? (
        <img src={imageUrl} alt={label} className={styles.image} />
      ) : (
        <span aria-hidden="true">{initials(name)}</span>
      )}
    </span>
  );
}
