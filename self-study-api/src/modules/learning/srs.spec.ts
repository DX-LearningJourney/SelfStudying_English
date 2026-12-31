import { describe, expect, it } from 'vitest';
import { applySrsReview } from './srs.js';

describe('applySrsReview (SM-2 variant)', () => {
  const fixedNow = new Date('2026-12-31T10:00:00.000Z');

  it('schedules AGAIN in 10 minutes and resets repetitions', () => {
    const res = applySrsReview(
      { status: 'REVIEW', easeFactor: 2.5, intervalDays: 10, repetitions: 3, consecutiveCorrect: 3, confidence: 80 },
      'AGAIN',
      fixedNow,
    );
    expect(res.isCorrect).toBe(false);
    expect(res.status).toBe('LEARNING');
    expect(res.repetitions).toBe(0);
    expect(res.consecutiveCorrect).toBe(0);
    expect(res.intervalDays).toBe(0);
    expect(res.easeFactor).toBe(2.3);
    expect(res.nextReviewAt.getTime() - fixedNow.getTime()).toBe(10 * 60 * 1000);
  });

  it('clamps easeFactor at minimum 1.3', () => {
    const res = applySrsReview({ easeFactor: 1.35 }, 'AGAIN', fixedNow);
    expect(res.easeFactor).toBe(1.3);
  });

  it('advances GOOD interval: 1 -> 6 -> round(6 * ef)', () => {
    const first = applySrsReview({}, 'GOOD', fixedNow);
    expect(first.intervalDays).toBe(1);
    expect(first.repetitions).toBe(1);

    const second = applySrsReview(first, 'GOOD', fixedNow);
    expect(second.intervalDays).toBe(6);
    expect(second.repetitions).toBe(2);

    const third = applySrsReview(second, 'GOOD', fixedNow);
    expect(third.intervalDays).toBe(15);
    expect(third.repetitions).toBe(3);
  });

  it('promotes to MASTERED when interval >= 21 and consecutiveCorrect >= 3', () => {
    const res = applySrsReview(
      { status: 'REVIEW', easeFactor: 2.5, intervalDays: 10, repetitions: 2, consecutiveCorrect: 2, confidence: 75 },
      'GOOD',
      fixedNow,
    );
    expect(res.intervalDays).toBe(25);
    expect(res.consecutiveCorrect).toBe(3);
    expect(res.status).toBe('MASTERED');
  });

  it('boosts interval and easeFactor on EASY', () => {
    const res = applySrsReview({ easeFactor: 2.5, intervalDays: 6, repetitions: 2, consecutiveCorrect: 2 }, 'EASY', fixedNow);
    expect(res.intervalDays).toBeGreaterThanOrEqual(20);
    expect(res.easeFactor).toBe(2.65);
    expect(res.isCorrect).toBe(true);
  });
});
