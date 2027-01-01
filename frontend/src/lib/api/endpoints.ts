import { apiFetch } from './client';
import type {
  AnalyticsResponse,
  ChallengeHistoryItem,
  ChallengeMatchResult,
  ChallengeMode,
  ChallengeRoom,
  CourseDetail,
  CourseSummary,
  DashboardSummary,
  DifficultyLevel,
  ExamType,
  HeatmapResponse,
  LeaderboardResponse,
  LearningGoal,
  LevelType,
  ObjectiveSubmitResult,
  PracticeDetail,
  PracticeListItem,
  PracticeType,
  ProfilePostItem,
  PublicProfileResponse,
  SessionCompleteResult,
  SocialLinks,
  SrsRating,
  StartedSession,
  User,
  UserSettings,
  UserVocabulary,
  VocabularyItem,
  VocabStatus,
  WritingSubmitResult,
} from '../../types/entities';

export const api = {
  auth: {
    config: () =>
      apiFetch<{
        googleEnabled: boolean;
        mode?: 'direct' | 'supabase' | null;
        supabaseAuthorizeUrl?: string | null;
      }>('/auth/config', { skipAuthRetry: true }),
    supabaseExchange: (accessToken: string) =>
      apiFetch<{ accessToken: string; user: User }>('/auth/supabase/exchange', {
        method: 'POST',
        body: JSON.stringify({ accessToken }),
        skipAuthRetry: true,
      }),
    login: (body: { email: string; password: string }) =>
      apiFetch<{ accessToken: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(body),
        skipAuthRetry: true,
      }),
    register: (body: { displayName: string; email: string; password: string; timezone?: string }) =>
      apiFetch<{ accessToken: string; user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(body),
        skipAuthRetry: true,
      }),
    forgotPassword: (email: string) =>
      apiFetch<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
        skipAuthRetry: true,
      }),
    logout: () => apiFetch<{ loggedOut: boolean }>('/auth/logout', { method: 'POST' }),
  },
  users: {
    me: () => apiFetch<User>('/users/me'),
    updateProfile: (body: Record<string, unknown>) =>
      apiFetch<User>('/users/me/profile', { method: 'PATCH', body: JSON.stringify(body) }),
    updateGoal: (body: Partial<LearningGoal>) =>
      apiFetch<LearningGoal>('/users/me/goal', { method: 'PATCH', body: JSON.stringify(body) }),
    updateSettings: (body: Partial<UserSettings>) =>
      apiFetch<UserSettings>('/users/me/settings', { method: 'PATCH', body: JSON.stringify(body) }),
    onboarding: (body: {
      targetExam: ExamType;
      targetScore?: string;
      currentLevel: LevelType;
      wordsPerDay: number;
      minutesPerDay: number;
      targetDate?: string | null;
    }) => apiFetch<User>('/users/me/onboarding', { method: 'POST', body: JSON.stringify(body) }),
    exportData: () => apiFetch<Record<string, unknown>>('/users/me/export'),
    deleteAccount: () => apiFetch<{ deleted: boolean }>('/users/me', { method: 'DELETE' }),
  },
  profiles: {
    get: (userId: string, year?: number) =>
      apiFetch<PublicProfileResponse>(`/profiles/${userId}${year ? `?year=${year}` : ''}`),
    recordView: (userId: string) =>
      apiFetch<{ viewCount: number; incremented: boolean }>(`/profiles/${userId}/view`, {
        method: 'POST',
      }),
    updateSocialLinks: (links: SocialLinks) =>
      apiFetch<{ socialLinks: SocialLinks }>('/profiles/me/social-links', {
        method: 'PATCH',
        body: JSON.stringify(links),
      }),
    createPost: (body: { content: string; mood?: string }) =>
      apiFetch<ProfilePostItem>('/profiles/me/posts', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    deletePost: (postId: string) =>
      apiFetch<{ deleted: boolean }>(`/profiles/me/posts/${postId}`, {
        method: 'DELETE',
      }),
    toggleLike: (postId: string) =>
      apiFetch<{ likedByMe: boolean; likesCount: number }>(`/profiles/posts/${postId}/like`, {
        method: 'POST',
      }),
  },
  dashboard: {
    summary: () => apiFetch<DashboardSummary>('/dashboard/summary'),
    analytics: (range: '7d' | '30d' | '90d') =>
      apiFetch<AnalyticsResponse>(`/dashboard/analytics?range=${range}`),
    heatmap: (year: number) => apiFetch<HeatmapResponse>(`/dashboard/heatmap?year=${year}`),
    visit: () => apiFetch<{ date: string; visitCount: number }>('/dashboard/visit', { method: 'POST' }),
  },
  vocabulary: {
    courses: (params?: { exam?: ExamType; level?: LevelType }) => {
      const sp = new URLSearchParams();
      if (params?.exam) sp.set('exam', params.exam);
      if (params?.level) sp.set('level', params.level);
      const q = sp.toString();
      return apiFetch<CourseSummary[]>(`/courses${q ? `?${q}` : ''}`);
    },
    courseDetail: (courseId: string) => apiFetch<CourseDetail>(`/courses/${courseId}`),
    words: (params?: {
      q?: string;
      exam?: ExamType;
      level?: LevelType;
      skill?: string;
      status?: VocabStatus;
      saved?: boolean;
      page?: number;
      limit?: number;
    }) => {
      const sp = new URLSearchParams();
      if (params?.q) sp.set('q', params.q);
      if (params?.exam) sp.set('exam', params.exam);
      if (params?.level) sp.set('level', params.level);
      if (params?.skill) sp.set('skill', params.skill);
      if (params?.status) sp.set('status', params.status);
      if (params?.saved) sp.set('saved', 'true');
      if (params?.page) sp.set('page', String(params.page));
      if (params?.limit) sp.set('limit', String(params.limit));
      return apiFetch<{
        data: VocabularyItem[];
        meta: { page: number; limit: number; total: number; totalPages: number };
      }>(`/words?${sp.toString()}`, { rawEnvelope: true });
    },
    wordDetail: (wordId: string) => apiFetch<VocabularyItem>(`/words/${wordId}`),
    updateWordState: (
      wordId: string,
      body: { isSaved?: boolean; note?: string | null; status?: VocabStatus; markLearned?: boolean },
    ) => apiFetch<UserVocabulary>(`/words/${wordId}/state`, { method: 'PATCH', body: JSON.stringify(body) }),
  },
  learning: {
    startSession: (body: {
      courseId?: string;
      type?: 'LEARN_NEW' | 'REVIEW' | 'MIXED';
      newCount?: number;
      reviewCount?: number;
    }) => apiFetch<StartedSession>('/sessions', { method: 'POST', body: JSON.stringify(body) }),
    answerSession: (
      sessionId: string,
      body: { vocabularyId: string; rating: SrsRating; mode?: string; responseMs?: number },
    ) =>
      apiFetch<{ vocabularyId: string; isCorrect: boolean; state: UserVocabulary }>(
        `/sessions/${sessionId}/answer`,
        { method: 'POST', body: JSON.stringify(body) },
      ),
    completeSession: (sessionId: string, durationSeconds: number) =>
      apiFetch<SessionCompleteResult>(`/sessions/${sessionId}/complete`, {
        method: 'POST',
        body: JSON.stringify({ durationSeconds }),
      }),
    dueWords: () => apiFetch<VocabularyItem[]>('/review/due'),
    reviewWord: (wordId: string, rating: SrsRating, mode = 'flashcard') =>
      apiFetch<{ vocabularyId: string; isCorrect: boolean; xpAwarded: number; state: UserVocabulary }>(
        `/review/${wordId}`,
        { method: 'POST', body: JSON.stringify({ rating, mode }) },
      ),
  },
  practice: {
    list: (params?: { type?: PracticeType; exam?: ExamType; level?: LevelType }) => {
      const sp = new URLSearchParams();
      if (params?.type) sp.set('type', params.type);
      if (params?.exam) sp.set('exam', params.exam);
      if (params?.level) sp.set('level', params.level);
      const q = sp.toString();
      return apiFetch<PracticeListItem[]>(`/practice${q ? `?${q}` : ''}`);
    },
    detail: (id: string) => apiFetch<PracticeDetail>(`/practice/${id}`),
    submitObjective: (id: string, answers: Record<string, string>, durationSeconds: number) =>
      apiFetch<ObjectiveSubmitResult>(`/practice/${id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers, durationSeconds }),
      }),
    submitWriting: (id: string, text: string, durationSeconds: number) =>
      apiFetch<WritingSubmitResult>(`/practice/writing/${id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ text, durationSeconds }),
      }),
  },
  leaderboard: {
    get: (board: 'xp' | 'streak', period: 'weekly' | 'monthly' | 'all') =>
      apiFetch<LeaderboardResponse>(`/leaderboard?board=${board}&period=${period}`),
  },
  challenge: {
    createRoom: (body: {
      mode?: ChallengeMode;
      difficulty?: DifficultyLevel;
      questionCount?: number;
      timeLimitSeconds?: number;
      maxPlayers?: number;
    }) => apiFetch<ChallengeRoom>('/challenge/rooms', { method: 'POST', body: JSON.stringify(body) }),
    joinRoom: (code: string) =>
      apiFetch<ChallengeRoom>(`/challenge/rooms/${code}/join`, { method: 'POST' }),
    leaveRoom: (code: string) =>
      apiFetch<{ left: boolean }>(`/challenge/rooms/${code}/leave`, { method: 'POST' }),
    getRoom: (code: string) => apiFetch<ChallengeRoom>(`/challenge/rooms/${code}`),
    history: () => apiFetch<ChallengeHistoryItem[]>('/challenge/matches'),
    matchDetail: (id: string) => apiFetch<ChallengeMatchResult>(`/challenge/matches/${id}`),
  },
};
