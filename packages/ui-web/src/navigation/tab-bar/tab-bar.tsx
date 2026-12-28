import type { IconName } from '@app/icons';
import type { TabBarProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './tab-bar.module.scss';

export function TabBar({ items, activeKey, onChange, accessibilityLabel, testID }: TabBarProps) {
  return (
    <nav className={styles.tabBar} aria-label={accessibilityLabel} data-testid={testID}>
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            className={`${styles.item} ${active ? styles.active : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange(item.key)}
          >
            <span className={styles.iconWrap}>
              <Icon name={item.iconName as IconName} />
              {item.badgeLabel ? (
                <span className={styles.badge}>
                  {item.badgeLabel}
                  {item.badgeDescription ? (
                    <>
                      {' '}
                      <span className={styles.srOnly}>{item.badgeDescription}</span>
                    </>
                  ) : null}
                </span>
              ) : null}
            </span>
            <span className={styles.label}>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
