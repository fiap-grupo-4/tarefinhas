import type { StepListProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './step-list.module.scss';

export function StepList({
  steps,
  currentStepId,
  onToggleStep,
  accessibilityLabel,
  testID,
}: StepListProps) {
  return (
    <ul className={styles.list} aria-label={accessibilityLabel} data-testid={testID}>
      {steps.map((step, index) => {
        const current = step.id === currentStepId;
        const rowClass = `${styles.step} ${step.done ? styles.done : ''} ${current ? styles.current : ''}`;
        const marker = (
          <span className={`${styles.marker} ${step.done ? styles.markerDone : ''}`}>
            {step.done ? <Icon name="check" /> : <span aria-hidden="true">{index + 1}</span>}
          </span>
        );
        return (
          <li key={step.id} className={styles.item}>
            {onToggleStep ? (
              <button
                type="button"
                className={rowClass}
                aria-pressed={step.done}
                aria-current={current ? 'step' : undefined}
                onClick={() => onToggleStep(step.id)}
              >
                {marker}
                <span className={styles.label}>{step.label}</span>
              </button>
            ) : (
              <div className={rowClass} aria-current={current ? 'step' : undefined}>
                {marker}
                <span className={styles.label}>{step.label}</span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
