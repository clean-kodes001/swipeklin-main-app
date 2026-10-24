// src/domain/constants/schedule.ts
export interface ScheduleOccurrence {
  id: number;
  label: string;
}

export const SCHEDULE_OCCURRENCES: ScheduleOccurrence[] = [
  { id: 0, label: 'One-time' },
  { id: 1, label: 'Recurring' },
];

export interface Frequency {
  id: number;
  label: string;
}

export const FREQUENCIES: Frequency[] = [
  { id: 1, label: 'Weekly' },
  { id: 2, label: 'Bi-weekly' },
  { id: 3, label: 'Monthly' },
];