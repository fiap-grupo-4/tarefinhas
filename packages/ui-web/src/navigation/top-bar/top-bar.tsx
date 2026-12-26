import type { TopBarProps } from '@app/ui-contracts';
import { IconButton } from '../../actions/icon-button/icon-button';
import styles from './top-bar.module.scss';

export function TopBar({ title, onBack, backLabel, actions, testID }: TopBarProps) {
  return (
    <header className={styles.topBar} data-testid={testID}>
      <div className={styles.start}>
        {onBack ? (
          <IconButton
            accessibilityLabel={backLabel ?? 'Back'}
            iconName="arrow-left"
            onPress={onBack}
          />
        ) : null}
        <h1 className={styles.title}>{title}</h1>
      </div>
      {actions && actions.length > 0 ? (
        <div className={styles.actions}>
          {actions.map((action) => (
            <IconButton
              key={action.iconName + action.accessibilityLabel}
              accessibilityLabel={action.accessibilityLabel}
              iconName={action.iconName}
              onPress={action.onPress}
              variant={action.variant ?? 'secondary'}
              disabled={action.disabled ?? false}
            />
          ))}
        </div>
      ) : null}
    </header>
  );
}
