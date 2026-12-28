import {
  addDays,
  eachDay,
  groupByPeriod,
  ok,
  periodForTime,
  selectFocus,
  startOfWeek,
  summarizeWeek,
  type ConfirmationLevel,
  type DaySummary,
  type MyDayFocus,
  type MyDayItem,
  type OccurrenceStatus,
  type Period,
  type SchoolEventType,
  type SupportLevel,
} from '@app/domain';
import type { AppResult, Clock, UseCase } from '../shared';

export type MyDayEntry = MyDayItem & {
  icon: string;
  currentStep?: number | undefined;
  stepCount?: number | undefined;
  timerMinutes?: number | undefined;
  confirmationLevel?: ConfirmationLevel | undefined;
  freeOrder?: boolean | undefined;
  choiceGroupId?: string | undefined;
  points?: number | undefined;
  taskId?: string | undefined;
  schoolEventType?: SchoolEventType | undefined;
  supportLevel?: SupportLevel | undefined;
};

export interface MyDayQuery {
  items(childId: string, day: string): Promise<AppResult<MyDayEntry[]>>;
}

export interface WeeklyPanelQuery {
  occurrences(
    childId: string,
    from: string,
    to: string,
  ): Promise<AppResult<{ day: string; status: OccurrenceStatus }[]>>;
}

export interface MyDayView {
  day: string;
  currentPeriod: Period;
  periods: Record<Period, MyDayEntry[]>;
  focus: MyDayFocus;
  pendingChoiceGroupIds: string[];
}

function localTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function localDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export class GetMyDay implements UseCase<{ childId: string; day?: string | undefined }, MyDayView> {
  constructor(private readonly deps: { myDay: MyDayQuery; clock: Clock }) {}

  async execute(input: { childId: string; day?: string | undefined }) {
    const now = this.deps.clock.now();
    const day = input.day ?? localDay(now);
    const period = periodForTime(localTime(now));
    const currentPeriod: Period = period.success ? period.data : 'MORNING';
    const read = await this.deps.myDay.items(input.childId, day);
    if (!read.success) return read;
    const items = read.data;
    const choiceCounts = new Map<string, number>();
    for (const item of items) {
      if (item.choiceGroupId)
        choiceCounts.set(item.choiceGroupId, (choiceCounts.get(item.choiceGroupId) ?? 0) + 1);
    }
    return ok({
      day,
      currentPeriod,
      periods: groupByPeriod(items),
      focus: selectFocus(items, currentPeriod),
      pendingChoiceGroupIds: [...choiceCounts.entries()]
        .filter(([, count]) => count > 1)
        .map(([id]) => id),
    });
  }
}

export class GetWeeklyPanel implements UseCase<
  { childId: string; weekOf?: string | undefined },
  { from: string; to: string; days: DaySummary[] }
> {
  constructor(private readonly deps: { panel: WeeklyPanelQuery; clock: Clock }) {}

  async execute(input: { childId: string; weekOf?: string | undefined }) {
    const from = startOfWeek(input.weekOf ?? localDay(this.deps.clock.now()));
    const to = addDays(from, 6);
    const occurrences = await this.deps.panel.occurrences(input.childId, from, to);
    if (!occurrences.success) return occurrences;
    return ok({ from, to, days: summarizeWeek(eachDay(from, to), occurrences.data) });
  }
}
