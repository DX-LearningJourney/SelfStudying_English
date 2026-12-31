import type { DifficultyLevel } from '@prisma/client';

export const CHALLENGE_CONFIG: Record<
  DifficultyLevel,
  { basePoints: number; maxSpeedBonus: number; defaultTimeLimit: number; defaultQuestions: number }
> = {
  EASY: { basePoints: 100, maxSpeedBonus: 20, defaultTimeLimit: 25, defaultQuestions: 8 },
  MEDIUM: { basePoints: 150, maxSpeedBonus: 30, defaultTimeLimit: 20, defaultQuestions: 10 },
  HARD: { basePoints: 200, maxSpeedBonus: 40, defaultTimeLimit: 15, defaultQuestions: 12 },
};

export const TIMER_GRACE_MS = 500;

export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function isAcceptedAnswer(submitted: string, answer: string, acceptedAnswers: string[] = []): boolean {
  const norm = normalizeAnswer(submitted);
  if (!norm) return false;
  const candidates = new Set<string>([answer, ...acceptedAnswers].map(normalizeAnswer));
  return candidates.has(norm);
}

export function calculateQuestionScore(params: {
  isCorrect: boolean;
  difficulty: DifficultyLevel;
  responseMs: number;
  timeLimitSeconds: number;
  basePointsOverride?: number;
}): { points: number; speedBonus: number } {
  if (!params.isCorrect) return { points: 0, speedBonus: 0 };

  const limitMs = params.timeLimitSeconds * 1000;
  if (params.responseMs > limitMs + TIMER_GRACE_MS) {
    return { points: 0, speedBonus: 0 };
  }

  const cfg = CHALLENGE_CONFIG[params.difficulty];
  const base = params.basePointsOverride ?? cfg.basePoints;
  const clampedRatio = Math.max(0, Math.min(1, 1 - Math.max(0, params.responseMs) / limitMs));
  const speedBonus = Math.round(cfg.maxSpeedBonus * clampedRatio);
  return { points: base + speedBonus, speedBonus };
}

/** Anti-cheat heuristic: flag player if >= 5 correct answers under 400ms */
export function shouldFlagAnswers(answers: Array<{ isCorrect: boolean; responseMs: number }>): boolean {
  const ultraFastCorrect = answers.filter((a) => a.isCorrect && a.responseMs < 400).length;
  return ultraFastCorrect >= 5;
}
