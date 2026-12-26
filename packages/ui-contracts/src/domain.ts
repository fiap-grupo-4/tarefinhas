import type { BaseProps, FieldProps, SurfaceTone } from './common';

export type OccurrenceStatusView =
  'PENDING' | 'IN_PROGRESS' | 'SUBMITTED' | 'APPROVED' | 'RETURNED' | 'NOT_DONE';

export type PeriodView = 'MORNING' | 'AFTERNOON' | 'NIGHT';

export interface StatusPillProps extends BaseProps {
  status: OccurrenceStatusView;
  label: string;
}

export interface TaskCardProps extends BaseProps {
  title: string;
  iconName: string;
  status: OccurrenceStatusView;
  statusLabel: string;
  metaLabel?: string;
  highlighted?: boolean;
  points?: number;
  pointsLabel?: string;
  actionLabel?: string;
  onAction?: () => void;
  onPress?: () => void;
}

export interface TimelinePeriodProps extends BaseProps {
  period: PeriodView;
  label: string;
  summaryLabel?: string;
  children?: React.ReactNode;
}

export interface SchoolEventCardProps extends BaseProps {
  title: string;
  dateLabel: string;
  kindLabel: string;
  description?: string;
}

export interface StepListStep {
  id: string;
  label: string;
  done: boolean;
}

export interface StepListProps extends BaseProps {
  steps: StepListStep[];
  currentStepId?: string;
  onToggleStep?: (id: string) => void;
  accessibilityLabel: string;
}

export interface VisualTimerProps extends BaseProps {
  totalSeconds: number;
  remainingSeconds: number;
  label: string;
  valueText: string;
}

export interface ChoiceCardProps extends BaseProps {
  title: string;
  iconName: string;
  selected: boolean;
  onPress: () => void;
  description?: string;
  orderLabel?: string;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  moveUpLabel?: string;
  moveDownLabel?: string;
}

export interface PointsBadgeProps extends BaseProps {
  points: number;
  accessibilityLabel: string;
}

export interface SkillMeterProps extends BaseProps {
  name: string;
  iconName: string;
  level: number;
  progress: number;
  max: number;
  valueText: string;
}

export interface RewardCardProps extends BaseProps {
  title: string;
  cost: number;
  costLabel: string;
  iconName?: string;
  imageUrl?: string;
  missingLabel?: string;
  requestLabel: string;
  onRequest: () => void;
  disabled?: boolean;
}

export interface ChoiceFieldProps extends FieldProps {
  options: ChoiceCardProps[];
  onValueChange: (id: string) => void;
}

export interface StatProps extends BaseProps {
  value: string | number;
  label: string;
  tone?: SurfaceTone;
  hero?: boolean;
  accessibilityLabel?: string;
}

export type SkillLevel = 1 | 2 | 3 | 4;

export interface LevelBadgeProps extends BaseProps {
  level: SkillLevel;
  label: string;
}

export type MascotPose = 'hello' | 'happy' | 'resting' | 'pointing';

export interface MascotProps extends BaseProps {
  pose: MascotPose;
  size?: number;
  accessibilityLabel?: string;
}
