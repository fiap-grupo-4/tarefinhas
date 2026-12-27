import type { WizardStepsProps } from '@app/ui-contracts';
import { Icon } from '../../base/icon/icon';
import styles from './wizard-steps.module.scss';

export function WizardSteps({ steps, accessibilityLabel, testID }: WizardStepsProps) {
  return (
    <ol className={styles.steps} aria-label={accessibilityLabel} data-testid={testID}>
      {steps.map((step, index) => (
        <li
          key={step.id}
          className={`${styles.step} ${styles[step.state]}`}
          aria-current={step.state === 'current' ? 'step' : undefined}
        >
          <span className={styles.number} aria-hidden="true">
            {step.state === 'done' ? <Icon name="check" /> : index + 1}
          </span>
          {step.label}
          {step.stateLabel ? <span className={styles.srOnly}> ({step.stateLabel})</span> : null}
        </li>
      ))}
    </ol>
  );
}
