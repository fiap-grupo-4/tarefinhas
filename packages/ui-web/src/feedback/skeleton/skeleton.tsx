import type { CSSProperties } from 'react';
import type { SkeletonProps } from '@app/ui-contracts';
import styles from './skeleton.module.scss';

export function Skeleton({ shape, width, height, testID }: SkeletonProps) {
  const style: CSSProperties = {};
  if (width !== undefined) {
    style.width = typeof width === 'number' ? `${width}px` : width;
  }
  if (height !== undefined) {
    style.height = typeof height === 'number' ? `${height}px` : height;
  }

  return (
    <div
      className={`${styles.skeleton} ${styles[shape]}`}
      style={style}
      aria-hidden="true"
      data-testid={testID}
    />
  );
}
