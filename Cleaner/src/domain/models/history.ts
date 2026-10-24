// src/domain/models/history.ts
import type { Clean, CleanerStatus } from './clean';

export interface HistoryReview {
  rating: number;
  comments?: string;
  created_at: string;
  reviewer?: { first_name?: string; last_name?: string };
}

export interface HistoryRow {
  /** The Cleaner assignment row status — what we get paid by. */
  status: CleanerStatus;
  tip_amount?: number | null;
  status_time?: Clean['status_time'];
  review?: HistoryReview;
  clean: Clean & { review?: HistoryReview };
}