export type AuthProvider = 'EMAIL' | 'GOOGLE';
export type UserRole = 'USER' | 'MODERATOR' | 'CONTENT_EDITOR' | 'ADMIN';
export type ExamType = 'IELTS' | 'TOEIC' | 'GENERAL';
export type LevelType =
  | 'BEGINNER'
  | 'FOUNDATION'
  | 'INTERMEDIATE'
  | 'UPPER_INTERMEDIATE'
  | 'ADVANCED';
export type VocabStatus = 'NEW' | 'LEARNING' | 'REVIEW' | 'MASTERED' | 'DIFFICULT';
export type SrsRating = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';
export type SkillTag = 'READING' | 'LISTENING' | 'WRITING' | 'SPEAKING' | 'VOCABULARY';
export type ChallengeMode = 'CORRECT_DICTATION' | 'LISTENING_CHALLENGE';
export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD';
export type RoomStatus = 'WAITING' | 'COUNTDOWN' | 'IN_PROGRESS' | 'FINISHED';
export type PracticeType = 'READING' | 'LISTENING' | 'WRITING';
export type AccentKey = 'teal' | 'navy' | 'emerald' | 'indigo' | 'amber' | 'rose';
export type ThemeMode = 'light' | 'dark' | 'system';
export type BgPreset = 'warm' | 'slate' | 'clean';
export type DensityMode = 'comfortable' | 'compact';

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  threads?: string;
  x?: string;
  linkedin?: string;
  youtube?: string;
  github?: string;
  website?: string;
}

export interface ProfilePostItem {
  id: string;
  content: string;
  mood: string | null;
  likesCount: number;
  likedByMe: boolean;
  createdAt: string;
  author: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
    xp: number;
    level: number;
  };
}

export interface PublicProfileResponse {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
  createdAt: string;
  isOwner: boolean;
  profile: {
    bio: string | null;
    quote: string | null;
    targetExam: ExamType;
    targetScore: string | null;
    currentLevel: LevelType;
    xp: number;
    level: number;
    levelTitle: string;
    viewCount: number;
    socialLinks: SocialLinks;
  };
  streak: {
    current: number;
    best: number;
  };
  badges: Array<{
    key: string;
    name: string;
    description: string;
    frameStyle: string | null;
    unlockedAt: string;
  }>;
  stats: {
    totalWordsLearned: number;
    totalSessions: number;
    challengeWins: number;
    postCount: number;
  };
  heatmap: HeatmapResponse;
  posts: ProfilePostItem[];
}

export interface UserProfile {
  userId: string;
  bio: string | null;
  quote: string | null;
  targetExam: ExamType;
  targetScore: string | null;
  currentLevel: LevelType;
  timezone: string;
  xp: number;
  level: number;
  levelTitle: string;
  viewCount?: number;
  socialLinks?: SocialLinks;
}

export interface LearningGoal {
  userId: string;
  wordsPerDay: number;
  minutesPerDay: number;
  weeklySessions: number;
  targetDate: string | null;
}

export interface UserSettings {
  userId: string;
  theme: ThemeMode;
  accent: AccentKey;
  bgPreset: BgPreset;
  density: DensityMode;
  locale: 'vi' | 'en';
  reminderTime: string | null;
  audioAutoplay: boolean;
  audioSpeed: number;
  maxReplays: number | null;
  explainLang: 'vi' | 'en' | 'both';
  showOnRanking: boolean;
  showStreak: boolean;
}

export interface StreakInfo {
  userId: string;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string | null;
}

export interface User {
  id: string;
  provider: AuthProvider;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
  createdAt: string;
  onboarded: boolean;
  profile: UserProfile | null;
  goal: LearningGoal | null;
  settings: UserSettings | null;
  streak: StreakInfo | null;
}

export interface UserVocabulary {
  vocabularyId: string;
  status: VocabStatus;
  confidence: number;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
  correctCount: number;
  wrongCount: number;
  isSaved: boolean;
  note: string | null;
}

export interface VocabularyItem {
  id: string;
  courseId: string;
  topicId: string;
  topicTitle?: string | null;
  courseTitle?: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  definitionEn: string;
  collocations: string[];
  wordFamily: Array<{ word: string; pos: string }>;
  synonyms: string[];
  antonyms: string[];
  examples: Array<{ en: string; vi: string; audioUrl?: string }>;
  examContext: string | null;
  commonMistake: string | null;
  audioUrl: string | null;
  level: LevelType;
  examTags: ExamType[];
  skillTags: string[];
  userState: UserVocabulary;
  isNewInSession?: boolean;
}

export interface CourseSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  exam: ExamType;
  level: LevelType;
  estMinutes: number;
  topicCount: number;
  totalWords: number;
  learnedWords: number;
  masteredWords: number;
  progressPct: number;
}

export interface CourseDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  exam: ExamType;
  level: LevelType;
  estMinutes: number;
  topics: Array<{
    id: string;
    slug: string;
    title: string;
    items: VocabularyItem[];
  }>;
}

export interface DashboardSummary {
  user: { displayName: string; avatarUrl?: string | null; quote: string | null; targetExam: ExamType };
  dailyGoal: {
    wordsCompleted: number;
    wordsTarget: number;
    minutesCompleted: number;
    minutesTarget: number;
    pct: number;
  };
  streak: {
    current: number;
    best: number;
    activeToday: boolean;
    weekStrip: Array<{ date: string; active: boolean }>;
  };
  xp: {
    total: number;
    level: number;
    levelTitle: string;
    currentLevelXp: number;
    nextLevelXp: number;
    progressPct: number;
  };
  thisWeek: { learnedWords: number; reviewedWords: number };
  dueCount: number;
  skillProgress: {
    reading: { done: number; total: number; pct: number };
    listening: { done: number; total: number; pct: number };
    writing: { done: number; total: number; pct: number };
    speaking: { status: 'COMING_SOON' };
  };
  badges: Array<{
    key: string;
    name: string;
    description: string;
    frameStyle: string | null;
    unlockedAt: string;
  }>;
  recentActivity: Array<{
    id: string;
    type: 'LEARN_NEW' | 'REVIEW' | 'MIXED';
    itemsReviewed: number;
    correctCount: number;
    accuracy: number;
    durationSeconds: number;
    xpEarned: number;
    completedAt: string | null;
  }>;
  recommendedNextStep: {
    kind: 'REVIEW' | 'LEARN';
    count: number;
    label: string;
  };
}

export interface AnalyticsResponse {
  range: string;
  totals: { learnedWords: number; reviewedWords: number; learningMinutes: number };
  series: Array<{
    date: string;
    learnedWords: number;
    reviewedWords: number;
    learningMinutes: number;
    xpEarned: number;
  }>;
}

export interface HeatmapResponse {
  year: number;
  activeDays: number;
  days: Array<{
    date: string;
    isActiveLearningDay: boolean;
    level: 0 | 1 | 2 | 3 | 4;
    learningMinutes: number;
    learnedWords: number;
    reviewedWords: number;
    visitCount: number;
  }>;
}

export interface StartedSession {
  sessionId: string;
  type: 'LEARN_NEW' | 'REVIEW' | 'MIXED';
  plannedCount: number;
  newCount: number;
  reviewCount: number;
  items: VocabularyItem[];
  distractors: Array<{ id: string; word: string; meaningVi: string }>;
}

export interface SessionCompleteResult {
  sessionId: string;
  itemsReviewed: number;
  correctCount: number;
  accuracy: number;
  durationSeconds: number;
  xpEarned: number;
  streak?: { current: number; best: number };
  wordsToReview?: Array<{ id: string; word: string; ipa: string; meaningVi: string }>;
}

export interface PracticeListItem {
  id: string;
  type: PracticeType;
  exam: ExamType;
  level: LevelType;
  topic: string;
  title: string;
  durationMinutes: number;
  questionCount: number;
  lastAttempt: { score: number | null; maxScore: number | null; completedAt: string } | null;
}

export interface PracticeDetail {
  id: string;
  type: PracticeType;
  exam: ExamType;
  level: LevelType;
  topic: string;
  title: string;
  durationMinutes: number;
  content: {
    passage?: string;
    maxReplays?: number;
    audioScriptForTts?: string;
    transcriptLocked?: boolean;
    prompt?: string;
    minWords?: number;
    targetWords?: number;
    checklist?: string[];
    rubric?: string[];
  };
  questions: Array<{
    id: string;
    kind: 'mcq' | 'tfng' | 'gap';
    prompt: string;
    options?: string[];
  }>;
}

export interface ObjectiveSubmitResult {
  attemptId: string;
  score: number;
  maxScore: number;
  accuracy: number;
  xpEarned: number;
  transcript?: string;
  results: Array<{
    id: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export interface WritingSubmitResult {
  attemptId: string;
  wordCount: number;
  xpEarned: number;
  message: string;
  rubric: string[];
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  level: number;
  xp: number;
  streak: number;
  activeDays: number;
  frameBadge: string | null;
  isCurrentUser?: boolean;
}

export interface LeaderboardResponse {
  board: 'XP' | 'STREAK';
  period: 'WEEKLY' | 'MONTHLY' | 'ALL_TIME';
  periodKey: string;
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | null;
}

export interface ChallengeRoom {
  id: string;
  roomCode: string;
  hostId: string;
  mode: ChallengeMode;
  difficulty: DifficultyLevel;
  maxPlayers: number;
  questionCount: number;
  timeLimitSeconds: number;
  status: RoomStatus;
  players: Array<{
    userId: string;
    displayName: string;
    avatarUrl: string | null;
    level: number;
    characterId?: string;
    isReady: boolean;
    isHost: boolean;
    isBot?: boolean;
  }>;
}

export interface ChallengeLobbyPlayer {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  level: number;
  characterId: string;
  status: 'LOBBY' | 'IN_ROOM' | 'IN_MATCH';
  roomCode?: string;
}

export interface ChallengeOpenRoom {
  roomCode: string;
  mode: ChallengeMode;
  difficulty: DifficultyLevel;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  questionCount: number;
  timeLimitSeconds: number;
}

export interface ChallengeChatMessage {
  id: string;
  channel: string;
  userId: string;
  displayName: string;
  characterId: string;
  level: number;
  text: string;
  createdAt: string;
}

export interface ClientChallengeQuestion {
  questionId: string;
  index: number;
  total: number;
  mode: ChallengeMode;
  exam: ExamType;
  level: LevelType;
  topic: string;
  promptType: string;
  promptAsset: string | null;
  promptText: string | null;
  options?: string[];
  hint: string | null;
  timeLimitSeconds: number;
  basePoints: number;
  serverStartedAt: string;
  wordId: string | null;
}

export interface ChallengeMatchResult {
  id: string;
  roomCode?: string;
  mode: ChallengeMode;
  difficulty: DifficultyLevel;
  isSolo: boolean;
  isFlagged: boolean;
  startedAt?: string;
  endedAt: string | null;
  players: Array<{
    userId: string;
    displayName: string;
    avatarUrl: string | null;
    isBot?: boolean;
    score: number;
    correctCount: number;
    avgResponseMs: number;
    xpEarned: number;
    rank: number;
  }>;
  review: Array<{
    questionId: string;
    promptText: string | null;
    answer: string;
    explanation: string;
    wordId: string | null;
  }>;
}

export interface ChallengeHistoryItem {
  id: string;
  mode: ChallengeMode;
  difficulty: DifficultyLevel;
  isSolo: boolean;
  isFlagged: boolean;
  startedAt: string;
  endedAt: string | null;
  myRank: number;
  myScore: number;
  myCorrect: number;
  xpEarned: number;
  players: Array<{ userId: string; displayName: string; score: number; rank: number }>;
}
