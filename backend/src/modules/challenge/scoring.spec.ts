import { describe, expect, it } from 'vitest';
import {
  calculateQuestionScore,
  isAcceptedAnswer,
  normalizeAnswer,
  shouldFlagAnswers,
} from './scoring.js';

describe('challenge scoring & normalization', () => {
  it('normalizes whitespace, case, and smart quotes', () => {
    expect(normalizeAnswer('  Grandmother’s   Recipe ')).toBe("grandmother's recipe");
  });

  it('matches accepted variants strictly without fuzzy guessing', () => {
    expect(isAcceptedAnswer('Sustainable ', 'sustainable', ['sustainable'])).toBe(true);
    expect(isAcceptedAnswer('sustainble', 'sustainable', ['sustainable'])).toBe(false);
    expect(isAcceptedAnswer('', 'sustainable', ['sustainable'])).toBe(false);
  });

  it('computes base + speed bonus clamped to max bonus', () => {
    const fast = calculateQuestionScore({
      isCorrect: true,
      difficulty: 'EASY',
      responseMs: 0,
      timeLimitSeconds: 20,
    });
    expect(fast).toEqual({ points: 120, speedBonus: 20 });

    const half = calculateQuestionScore({
      isCorrect: true,
      difficulty: 'MEDIUM',
      responseMs: 10000,
      timeLimitSeconds: 20,
    });
    expect(half).toEqual({ points: 165, speedBonus: 15 });

    const late = calculateQuestionScore({
      isCorrect: true,
      difficulty: 'HARD',
      responseMs: 16000,
      timeLimitSeconds: 15,
    });
    expect(late).toEqual({ points: 0, speedBonus: 0 });
  });

  it('awards 0 for incorrect answers', () => {
    expect(
      calculateQuestionScore({ isCorrect: false, difficulty: 'HARD', responseMs: 1000, timeLimitSeconds: 15 }),
    ).toEqual({ points: 0, speedBonus: 0 });
  });

  it('flags >= 5 ultra-fast correct answers', () => {
    const suspicious = Array.from({ length: 5 }, () => ({ isCorrect: true, responseMs: 250 }));
    expect(shouldFlagAnswers(suspicious)).toBe(true);
    const normal = Array.from({ length: 5 }, () => ({ isCorrect: true, responseMs: 1800 }));
    expect(shouldFlagAnswers(normal)).toBe(false);
  });
});
