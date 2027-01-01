export const queryKeys = {
  authConfig: ['auth', 'config'] as const,
  me: ['me'] as const,
  profile: (userId: string, year?: number) => ['profiles', userId, year ?? 'current'] as const,
  dashboard: {
    summary: ['dashboard', 'summary'] as const,
    analytics: (range: '7d' | '30d' | '90d') => ['dashboard', 'analytics', range] as const,
    heatmap: (year: number) => ['dashboard', 'heatmap', year] as const,
  },
  courses: (filters?: Record<string, unknown>) => ['courses', filters ?? {}] as const,
  course: (courseId: string) => ['courses', courseId] as const,
  words: (filters?: Record<string, unknown>) => ['words', filters ?? {}] as const,
  word: (wordId: string) => ['words', 'detail', wordId] as const,
  reviewDue: ['review', 'due'] as const,
  practice: {
    list: (filters?: Record<string, unknown>) => ['practice', filters ?? {}] as const,
    detail: (id: string) => ['practice', 'detail', id] as const,
  },
  ranking: (board: 'xp' | 'streak', period: 'weekly' | 'monthly' | 'all') =>
    ['ranking', board, period] as const,
  challengeHistory: ['challenge', 'history'] as const,
  challengeMatch: (id: string) => ['challenge', 'match', id] as const,
};
