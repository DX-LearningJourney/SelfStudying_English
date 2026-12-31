import type { ExamType, LevelType, PracticeType } from '@prisma/client';

export interface SeedWord {
  word: string;
  ipa: string;
  pos: string;
  meaningVi: string;
  defEn: string;
  collocations: [string, string];
  wordFamily: Array<{ word: string; pos: string }>;
  synonyms: string[];
  antonyms?: string[];
  examples: Array<{ en: string; vi: string }>;
  examContext: string;
  skillTags: string[];
  commonMistake?: string;
}

export interface SeedTopic {
  slug: string;
  title: string;
  words: SeedWord[];
}

export interface SeedCourse {
  slug: string;
  title: string;
  description: string;
  exam: ExamType;
  level: LevelType;
  estMinutes: number;
  orderIndex: number;
  topics: SeedTopic[];
}

export interface SeedPracticeQuestion {
  id: string;
  kind: 'mcq' | 'tfng' | 'gap';
  prompt: string;
  options?: string[];
  answer: string;
  explanation: string;
}

export interface SeedPracticeItem {
  id: string;
  type: PracticeType;
  exam: ExamType;
  level: LevelType;
  topic: string;
  title: string;
  durationMinutes: number;
  contentJson: Record<string, unknown>;
  questionsJson: SeedPracticeQuestion[];
}
