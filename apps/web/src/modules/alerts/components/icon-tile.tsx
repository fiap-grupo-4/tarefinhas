'use client';

import { Icon } from '@app/ui-web';
import type { ComponentProps } from 'react';
import styles from './icon-tile.module.css';

/** The coloured square at the start of a row: the icon carries the meaning, the tone only supports it. */
export function IconTile({ name }: { name: ComponentProps<typeof Icon>['name'] }) {
  return (
    <span className={styles.tile} aria-hidden="true">
      <Icon name={name} />
    </span>
  );
}
