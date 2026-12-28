import type { IconName } from '@app/icons';
import type { SideNavProps } from '@app/ui-contracts';
import type { ReactNode } from 'react';
import { Icon } from '../../base/icon/icon';
import styles from './side-nav.module.scss';

export function SideNav({
  header,
  groups,
  activeKey,
  onChange,
  accessibilityLabel,
  testID,
}: SideNavProps & { header?: ReactNode }) {
  return (
    <nav className={styles.nav} aria-label={accessibilityLabel} data-testid={testID}>
      {header}
      {groups.map((group) => {
        const labelId = `side-nav-${group.key}`;
        return (
          <div
            key={group.key}
            className={styles.group}
            role="group"
            aria-labelledby={group.label ? labelId : undefined}
          >
            {group.label ? (
              <p id={labelId} className={styles.groupLabel}>
                {group.label}
              </p>
            ) : null}
            <ul className={styles.list}>
              {group.items.map((item) => {
                const active = item.key === activeKey;
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      className={`${styles.item} ${active ? styles.active : ''}`}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => onChange(item.key)}
                    >
                      <Icon name={item.iconName as IconName} />
                      <span className={styles.label}>{item.label}</span>
                      {item.count !== undefined ? (
                        <span className={styles.count}>
                          {item.count}
                          {item.countLabel ? (
                            <>
                              {' '}
                              <span className={styles.srOnly}>{item.countLabel}</span>
                            </>
                          ) : null}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
