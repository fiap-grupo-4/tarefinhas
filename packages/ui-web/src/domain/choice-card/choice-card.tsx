import type { IconName } from '@app/icons';
import type { ChoiceCardProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import { IconButton } from '../../actions/icon-button/icon-button';
import styles from './choice-card.module.scss';

export function ChoiceCard({
  title,
  iconName,
  selected,
  onPress,
  description,
  orderLabel,
  onMoveUp,
  onMoveDown,
  moveUpLabel,
  moveDownLabel,
  testID,
}: ChoiceCardProps) {
  const activate = () => onPress();

  return (
    <div
      className={`${styles.card} ${selected ? styles.selected : ''}`}
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      onClick={activate}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          activate();
        }
      }}
      data-testid={testID}
    >
      <span className={styles.icon}>
        <Icon name={iconName as IconName} size={32} />
      </span>
      <span className={styles.content}>
        <span className={styles.title}>{title}</span>
        {description ? <span className={styles.description}>{description}</span> : null}
      </span>
      {orderLabel ? <span className={styles.order}>{orderLabel}</span> : null}
      {onMoveUp || onMoveDown ? (
        <span
          className={styles.movers}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {onMoveUp ? (
            <IconButton
              accessibilityLabel={moveUpLabel ?? 'Move up'}
              iconName="chevron-up"
              onPress={onMoveUp}
            />
          ) : null}
          {onMoveDown ? (
            <IconButton
              accessibilityLabel={moveDownLabel ?? 'Move down'}
              iconName="chevron-down"
              onPress={onMoveDown}
            />
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
