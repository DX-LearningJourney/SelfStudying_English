import type { SrsRating, VocabStatus } from '@prisma/client';

export interface SrsState {
  status: VocabStatus;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  consecutiveCorrect: number;
  confidence: number;
}

export interface SrsResult extends SrsState {
  nextReviewAt: Date;
  isCorrect: boolean;
}

const TEN_MINUTES_MS = 10 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function applySrsReview(
  prev: Partial<SrsState>,
  rating: SrsRating,
  now = new Date(),
  keepDifficult = false,
): SrsResult {
  let easeFactor = prev.easeFactor ?? 2.5;
  let intervalDays = prev.intervalDays ?? 0;
  let repetitions = prev.repetitions ?? 0;
  let consecutiveCorrect = prev.consecutiveCorrect ?? 0;
  let confidence = prev.confidence ?? 0;
  let status: VocabStatus = prev.status ?? 'NEW';
  let nextReviewAt: Date;
  let isCorrect = false;

  switch (rating) {
    case 'AGAIN': {
      repetitions = 0;
      consecutiveCorrect = 0;
      intervalDays = 0;
      easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
      confidence = Math.max(10, confidence - 25);
      status = 'LEARNING';
      nextReviewAt = new Date(now.getTime() + TEN_MINUTES_MS);
      isCorrect = false;
      break;
    }
    case 'HARD': {
      intervalDays = intervalDays <= 0 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
      easeFactor = Math.max(1.3, Number((easeFactor - 0.15).toFixed(2)));
      consecutiveCorrect = Math.max(0, consecutiveCorrect);
      confidence = Math.min(85, Math.max(30, confidence + 5));
      status = 'LEARNING';
      nextReviewAt = new Date(now.getTime() + intervalDays * DAY_MS);
      isCorrect = true;
      break;
    }
    case 'GOOD': {
      if (repetitions === 0) intervalDays = 1;
      else if (repetitions === 1) intervalDays = 6;
      else intervalDays = Math.max(6, Math.round(intervalDays * easeFactor));
      repetitions += 1;
      consecutiveCorrect += 1;
      confidence = Math.min(95, confidence + 15);
      status = 'REVIEW';
      nextReviewAt = new Date(now.getTime() + intervalDays * DAY_MS);
      isCorrect = true;
      break;
    }
    case 'EASY': {
      const base = intervalDays <= 0 ? 4 : intervalDays;
      intervalDays = Math.max(4, Math.round(base * easeFactor * 1.3));
      easeFactor = Math.min(3.5, Number((easeFactor + 0.15).toFixed(2)));
      repetitions += 1;
      consecutiveCorrect += 1;
      confidence = Math.min(100, confidence + 25);
      status = 'REVIEW';
      nextReviewAt = new Date(now.getTime() + intervalDays * DAY_MS);
      isCorrect = true;
      break;
    }
  }

  // Mastery criterion: interval >= 21 days AND 3 consecutive correct reviews
  if (intervalDays >= 21 && consecutiveCorrect >= 3) {
    status = 'MASTERED';
    confidence = Math.max(confidence, 95);
  } else if (keepDifficult && prev.status === 'DIFFICULT') {
    status = 'DIFFICULT';
  }

  return {
    status,
    easeFactor,
    intervalDays,
    repetitions,
    consecutiveCorrect,
    confidence,
    nextReviewAt,
    isCorrect,
  };
}
