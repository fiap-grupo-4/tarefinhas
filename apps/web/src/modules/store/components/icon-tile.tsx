import { Icon } from '@app/ui-web';
import { rewardIcon, rewardTone } from '../catalog';
import styles from './store.module.css';

export function IconTile({ icon }: { icon: string }) {
  return (
    <span className={`${styles.tile} ${styles[rewardTone(icon)]}`} aria-hidden="true">
      <Icon name={rewardIcon(icon)} size={24} />
    </span>
  );
}
