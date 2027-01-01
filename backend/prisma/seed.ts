import { PrismaClient, type DifficultyLevel, type ExamType, type LevelType } from '@prisma/client';
import * as argon2 from 'argon2';
import { generalCourses } from './seed-data/courses-general.js';
import { ieltsCourses } from './seed-data/courses-ielts.js';
import { toeicCourses } from './seed-data/courses-toeic.js';
import { practiceItems } from './seed-data/practice-items.js';

const prisma = new PrismaClient();

// Deterministic PRNG (mulberry32)
function createRng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(xp / 50)) + 1;
}

function toUtcDateOnly(daysAgo: number): Date {
  const now = new Date();
  // Use Asia/Ho_Chi_Minh local date (+7h) as UTC midnight date
  const hcmNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const d = new Date(Date.UTC(hcmNow.getUTCFullYear(), hcmNow.getUTCMonth(), hcmNow.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d;
}

function formatDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

const DEMO_USERS: Array<{
  email: string;
  displayName: string;
  targetExam: ExamType;
  level: LevelType;
  targetXp: number;
  streakDays: number;
  bestStreak: number;
  bio: string;
  quote: string;
  role?: 'ADMIN' | 'USER';
}> = [
  {
    email: 'alex@demo.selfstudying.local',
    displayName: 'Alex',
    targetExam: 'IELTS',
    level: 'INTERMEDIATE',
    targetXp: 1280, // Level 6 - Word Explorer
    streakDays: 7,
    bestStreak: 14,
    bio: 'Preparing for IELTS Academic while building a steady 15-minute daily habit.',
    quote: 'Small daily progress beats occasional perfection.',
    role: 'ADMIN',
  },
  { email: 'minh.anh@demo.selfstudying.local', displayName: 'Minh Anh', targetExam: 'IELTS', level: 'UPPER_INTERMEDIATE', targetXp: 2450, streakDays: 21, bestStreak: 28, bio: 'IELTS 7.5 goal', quote: 'Consistency is my superpower.' },
  { email: 'hoang.nam@demo.selfstudying.local', displayName: 'Hoàng Nam', targetExam: 'TOEIC', level: 'INTERMEDIATE', targetXp: 2180, streakDays: 16, bestStreak: 22, bio: 'Business English daily', quote: 'Learn one phrase, use it today.' },
  { email: 'linh.chi@demo.selfstudying.local', displayName: 'Linh Chi', targetExam: 'IELTS', level: 'ADVANCED', targetXp: 1960, streakDays: 12, bestStreak: 19, bio: 'Collocations enthusiast', quote: 'Context makes every word stick.' },
  { email: 'duc.anh@demo.selfstudying.local', displayName: 'Đức Anh', targetExam: 'TOEIC', level: 'UPPER_INTERMEDIATE', targetXp: 1740, streakDays: 11, bestStreak: 18, bio: 'Targeting TOEIC 850', quote: 'Morning commute = review time.' },
  { email: 'thao.vy@demo.selfstudying.local', displayName: 'Thảo Vy', targetExam: 'IELTS', level: 'INTERMEDIATE', targetXp: 1580, streakDays: 9, bestStreak: 15, bio: 'University senior', quote: 'Keep the streak alive.' },
  { email: 'quoc.bao@demo.selfstudying.local', displayName: 'Quốc Bảo', targetExam: 'GENERAL', level: 'FOUNDATION', targetXp: 1420, streakDays: 8, bestStreak: 14, bio: 'Speaking better every week', quote: 'Progress over perfection.' },
  { email: 'khanh.huyen@demo.selfstudying.local', displayName: 'Khánh Huyền', targetExam: 'IELTS', level: 'INTERMEDIATE', targetXp: 1190, streakDays: 6, bestStreak: 12, bio: 'Reading speed focus', quote: 'Ten focused minutes a day.' },
  { email: 'tuan.kiet@demo.selfstudying.local', displayName: 'Tuấn Kiệt', targetExam: 'TOEIC', level: 'FOUNDATION', targetXp: 1050, streakDays: 5, bestStreak: 11, bio: 'Office vocabulary builder', quote: 'Better than yesterday.' },
  { email: 'gia.han@demo.selfstudying.local', displayName: 'Gia Hân', targetExam: 'IELTS', level: 'FOUNDATION', targetXp: 920, streakDays: 4, bestStreak: 10, bio: 'Academic vocabulary', quote: 'Curiosity drives fluency.' },
  { email: 'phuc.nguyen@demo.selfstudying.local', displayName: 'Phúc Nguyên', targetExam: 'TOEIC', level: 'INTERMEDIATE', targetXp: 830, streakDays: 4, bestStreak: 9, bio: 'Listening Part 3–4 drill', quote: 'Sharpen your ear daily.' },
  { email: 'ngoc.mai@demo.selfstudying.local', displayName: 'Ngọc Mai', targetExam: 'GENERAL', level: 'BEGINNER', targetXp: 720, streakDays: 3, bestStreak: 8, bio: 'Starting from basics', quote: 'Every expert was once a beginner.' },
  { email: 'viet.hung@demo.selfstudying.local', displayName: 'Việt Hùng', targetExam: 'TOEIC', level: 'FOUNDATION', targetXp: 610, streakDays: 3, bestStreak: 7, bio: 'Steady learner', quote: 'Never miss two days.' },
  { email: 'phuong.linh@demo.selfstudying.local', displayName: 'Phương Linh', targetExam: 'IELTS', level: 'FOUNDATION', targetXp: 480, streakDays: 2, bestStreak: 6, bio: 'Flashcard fan', quote: 'Recall beats rereading.' },
  { email: 'hai.dang@demo.selfstudying.local', displayName: 'Hải Đăng', targetExam: 'GENERAL', level: 'BEGINNER', targetXp: 350, streakDays: 2, bestStreak: 5, bio: 'Travel English', quote: 'Words open new worlds.' },
  { email: 'bao.tram@demo.selfstudying.local', displayName: 'Bảo Trâm', targetExam: 'TOEIC', level: 'BEGINNER', targetXp: 210, streakDays: 1, bestStreak: 3, bio: 'Day one momentum', quote: 'Show up and start.' },
];

const BADGES = [
  { key: 'newcomer', name: 'Newcomer', description: 'Hoàn thành phiên học đầu tiên.', frameStyle: 'slate' },
  { key: 'consistent_learner', name: 'Consistent Learner', description: 'Đạt chuỗi 7 ngày học liên tiếp.', frameStyle: 'teal-lime' },
  { key: 'vocabulary_explorer', name: 'Vocabulary Explorer', description: 'Học hoặc thành thạo từ vựng chăm chỉ (≥ 40 từ đã ôn).', frameStyle: 'navy' },
  { key: 'challenge_champion', name: 'Challenge Champion', description: 'Thắng trận Thách đấu hợp lệ.', frameStyle: 'amber' },
];

function detectActiveSchema(): string {
  const raw = process.env.DATABASE_URL ?? process.env.DIRECT_URL ?? '';
  try {
    const url = new URL(raw);
    return url.searchParams.get('schema') || 'public';
  } catch {
    const match = raw.match(/[?&]schema=([^&]+)/);
    return match?.[1] ?? 'public';
  }
}

async function main() {
  const rng = createRng(20261231);
  const targetSchema = detectActiveSchema();
  console.log(`🌱 Seeding Self-Studying database (PostgreSQL schema: "${targetSchema}")...`);

  // 1. Badges
  const badgeMap = new Map<string, string>();
  for (const b of BADGES) {
    const rec = await prisma.badge.upsert({
      where: { key: b.key },
      update: { name: b.name, description: b.description, frameStyle: b.frameStyle },
      create: b,
    });
    badgeMap.set(b.key, rec.id);
  }

  // 2. Courses, Topics & Vocabulary
  const allCourses = [...ieltsCourses, ...toeicCourses, ...generalCourses];
  const createdWords: Array<{
    id: string;
    word: string;
    meaningVi: string;
    pos: string;
    exam: ExamType;
    level: LevelType;
    topic: string;
    collocation: string;
    exampleEn: string;
    defEn: string;
    courseSlug: string;
  }> = [];

  for (const c of allCourses) {
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      update: {
        title: c.title,
        description: c.description,
        exam: c.exam,
        level: c.level,
        estMinutes: c.estMinutes,
        status: 'PUBLISHED',
        orderIndex: c.orderIndex,
      },
      create: {
        slug: c.slug,
        title: c.title,
        description: c.description,
        exam: c.exam,
        level: c.level,
        estMinutes: c.estMinutes,
        status: 'PUBLISHED',
        orderIndex: c.orderIndex,
      },
    });

    for (let tIdx = 0; tIdx < c.topics.length; tIdx++) {
      const t = c.topics[tIdx];
      const topic = await prisma.topic.upsert({
        where: { courseId_slug: { courseId: course.id, slug: t.slug } },
        update: { title: t.title, orderIndex: tIdx, status: 'PUBLISHED' },
        create: { courseId: course.id, slug: t.slug, title: t.title, orderIndex: tIdx, status: 'PUBLISHED' },
      });

      for (const w of t.words) {
        const existing = await prisma.vocabularyItem.findFirst({
          where: { topicId: topic.id, word: w.word },
        });
        const data = {
          topicId: topic.id,
          word: w.word,
          ipa: w.ipa,
          partOfSpeech: w.pos,
          meaningVi: w.meaningVi,
          definitionEn: w.defEn,
          collocations: w.collocations,
          wordFamily: w.wordFamily,
          synonyms: w.synonyms,
          antonyms: w.antonyms ?? [],
          examples: w.examples,
          examContext: w.examContext,
          commonMistake: w.commonMistake ?? null,
          level: c.level,
          examTags: [c.exam],
          skillTags: w.skillTags,
          status: 'PUBLISHED' as const,
        };
        const vocab = existing
          ? await prisma.vocabularyItem.update({ where: { id: existing.id }, data })
          : await prisma.vocabularyItem.create({ data });

        createdWords.push({
          id: vocab.id,
          word: vocab.word,
          meaningVi: vocab.meaningVi,
          pos: vocab.partOfSpeech,
          exam: c.exam,
          level: c.level,
          topic: t.title,
          collocation: w.collocations[0],
          exampleEn: w.examples[0].en,
          defEn: w.defEn,
          courseSlug: c.slug,
        });
      }
    }
  }
  console.log(`   ✔ ${allCourses.length} courses, ${createdWords.length} vocabulary items`);

  // 3. Practice Items
  for (const p of practiceItems) {
    await prisma.practiceItem.upsert({
      where: { id: p.id },
      update: {
        type: p.type,
        exam: p.exam,
        level: p.level,
        topic: p.topic,
        title: p.title,
        durationMinutes: p.durationMinutes,
        contentJson: p.contentJson as never,
        questionsJson: p.questionsJson as never,
        status: 'PUBLISHED',
      },
      create: {
        id: p.id,
        type: p.type,
        exam: p.exam,
        level: p.level,
        topic: p.topic,
        title: p.title,
        durationMinutes: p.durationMinutes,
        contentJson: p.contentJson as never,
        questionsJson: p.questionsJson as never,
        status: 'PUBLISHED',
      },
    });
  }
  console.log(`   ✔ ${practiceItems.length} practice items`);

  // 4. Challenge Questions (generated programmatically from vocabulary: ≥30 per mode per difficulty)
  const difficulties: DifficultyLevel[] = ['EASY', 'MEDIUM', 'HARD'];
  let qCount = 0;

  for (let dIdx = 0; dIdx < difficulties.length; dIdx++) {
    const difficulty = difficulties[dIdx];
    const basePoints = difficulty === 'EASY' ? 100 : difficulty === 'MEDIUM' ? 150 : 200;
    const timeLimit = difficulty === 'EASY' ? 25 : difficulty === 'MEDIUM' ? 20 : 15;

    // Pick 40 words per difficulty across the pool
    const slice = createdWords.slice(dIdx * 40, dIdx * 40 + 40);
    for (let i = 0; i < slice.length; i++) {
      const w = slice[i];
      const dictCode = `DICT-${w.exam}-${difficulty[0]}-${String(i + 1).padStart(3, '0')}`;
      const dictPrompt =
        difficulty === 'EASY'
          ? w.word
          : difficulty === 'MEDIUM'
            ? w.collocation
            : w.exampleEn;
      const dictAnswer = dictPrompt;
      const cleanAnswer = dictAnswer.replace(/[.!?,;:'"’“”]/g, '').trim();

      await prisma.question.upsert({
        where: { code: dictCode },
        update: {},
        create: {
          code: dictCode,
          mode: 'CORRECT_DICTATION',
          difficulty,
          exam: w.exam,
          level: w.level,
          topic: w.topic,
          promptType: 'audio',
          promptText: dictPrompt, // spoken by Web Speech API on client
          answer: dictAnswer,
          acceptedAnswers: Array.from(new Set([dictAnswer, dictAnswer.toLowerCase(), cleanAnswer, cleanAnswer.toLowerCase()])),
          hint: difficulty === 'EASY' ? w.pos : `${w.word} (${w.pos})`,
          timeLimitSeconds: timeLimit,
          basePoints,
          tags: [w.topic.toLowerCase(), `word:${w.id}`],
          explanation: `${w.word} (${w.pos}) — ${w.meaningVi}. ${w.defEn}`,
          status: 'PUBLISHED',
        },
      });
      qCount++;

      // Listening Challenge (MCQ Vietnamese meaning)
      const listCode = `LIST-${w.exam}-${difficulty[0]}-${String(i + 1).padStart(3, '0')}`;
      const distractors: string[] = [];
      let attempts = 0;
      while (distractors.length < 3 && attempts < 100) {
        const candidate = createdWords[Math.floor(rng() * createdWords.length)];
        if (candidate.id !== w.id && candidate.meaningVi !== w.meaningVi && !distractors.includes(candidate.meaningVi)) {
          distractors.push(candidate.meaningVi);
        }
        attempts++;
      }
      const options = [w.meaningVi, ...distractors].sort(() => rng() - 0.5);
      await prisma.question.upsert({
        where: { code: listCode },
        update: {},
        create: {
          code: listCode,
          mode: 'LISTENING_CHALLENGE',
          difficulty,
          exam: w.exam,
          level: w.level,
          topic: w.topic,
          promptType: 'audio',
          promptText: difficulty === 'HARD' ? w.exampleEn : w.word,
          optionsJson: options,
          answer: w.meaningVi,
          acceptedAnswers: [w.meaningVi],
          hint: w.pos,
          timeLimitSeconds: timeLimit,
          basePoints,
          tags: [w.topic.toLowerCase(), `word:${w.id}`],
          explanation: `"${w.word}" (${w.pos}): ${w.meaningVi}. Ví dụ: ${w.exampleEn}`,
          status: 'PUBLISHED',
        },
      });
      qCount++;
    }
  }
  console.log(`   ✔ ${qCount} challenge questions`);

  // 5. Demo Users + 90 days deterministic activity/XP/streak
  const passwordHash = await argon2.hash('Demo@12345');
  const seededUserIds: string[] = [];

  for (let uIdx = 0; uIdx < DEMO_USERS.length; uIdx++) {
    const u = DEMO_USERS[uIdx];
    const defaultAvatar = `/random_avatar/avatar${(uIdx % 12) + 1}.jpg`;
    const existingUser = await prisma.user.findUnique({
      where: { email: u.email },
      select: { avatarUrl: true },
    });
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        displayName: u.displayName,
        role: u.role ?? 'USER',
        onboarded: true,
        ...(existingUser?.avatarUrl ? {} : { avatarUrl: defaultAvatar }),
      },
      create: {
        email: u.email,
        provider: 'EMAIL',
        passwordHash,
        displayName: u.displayName,
        avatarUrl: defaultAvatar,
        role: u.role ?? 'USER',
        onboarded: true,
        emailVerifiedAt: new Date(),
      },
    });
    seededUserIds.push(user.id);

    const level = levelFromXp(u.targetXp);
    await prisma.userProfile.upsert({
      where: { userId: user.id },
      update: { totalXp: u.targetXp, level, targetExam: u.targetExam, currentLevel: u.level },
      create: {
        userId: user.id,
        bio: u.bio,
        quote: u.quote,
        targetExam: u.targetExam,
        targetScore: u.targetExam === 'IELTS' ? '7.5' : u.targetExam === 'TOEIC' ? '800' : null,
        currentLevel: u.level,
        timezone: 'Asia/Ho_Chi_Minh',
        totalXp: u.targetXp,
        level,
      },
    });

    await prisma.learningGoal.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        wordsPerDay: u.displayName === 'Alex' ? 25 : 20,
        minutesPerDay: 15,
        weeklySessions: 5,
      },
    });

    await prisma.userSettings.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        theme: 'system',
        accent: 'teal',
        bgPreset: 'warm',
        density: 'comfortable',
        locale: 'vi',
        audioAutoplay: true,
        audioSpeed: 1.0,
        explainLang: 'vi',
        showOnRanking: true,
        showStreak: true,
      },
    });

    await prisma.streak.upsert({
      where: { userId: user.id },
      update: {
        currentStreak: u.streakDays,
        bestStreak: u.bestStreak,
        lastActiveDate: toUtcDateOnly(0),
      },
      create: {
        userId: user.id,
        currentStreak: u.streakDays,
        bestStreak: u.bestStreak,
        lastActiveDate: toUtcDateOnly(0),
      },
    });

    // Clear and re-seed DailyActivity & XpLedger deterministically for clean resets
    await prisma.dailyActivity.deleteMany({ where: { userId: user.id } });
    await prisma.xpLedger.deleteMany({ where: { userId: user.id } });

    const activeDays: Array<{ date: Date; daysAgo: number }> = [];
    for (let d = 89; d >= 0; d--) {
      const date = toUtcDateOnly(d);
      const isStreakDay = d < u.streakDays;
      // Alex gets a nice realistic 12-month-friendly 90-day pattern, gap at day 7 so streak is exactly 7
      const isActive = isStreakDay || (d !== u.streakDays && rng() < (uIdx === 0 ? 0.62 : 0.45));
      if (isActive) activeDays.push({ date, daysAgo: d });

      const learnedWords = d === 0 && uIdx === 0 ? 18 : isActive ? 6 + Math.floor(rng() * 14) : 0;
      const reviewedWords = d === 0 && uIdx === 0 ? 12 : isActive ? 4 + Math.floor(rng() * 14) : 0;
      const learningMinutes = isActive ? 6 + Math.floor(rng() * 18) : 0;

      await prisma.dailyActivity.create({
        data: {
          userId: user.id,
          date,
          visitCount: isActive ? 1 + Math.floor(rng() * 2) : rng() < 0.25 ? 1 : 0,
          learningMinutes,
          completedSessions: isActive ? 1 + (rng() < 0.3 ? 1 : 0) : 0,
          learnedWords,
          reviewedWords,
          xpEarned: 0,
          isActiveLearningDay: isActive,
        },
      });
    }

    // Distribute targetXp accurately across active days (making sure last 7 days have healthy weekly XP!)
    let remainingXp = u.targetXp;
    const xpEntries: Array<{
      userId: string;
      sourceType: 'STUDY_SESSION' | 'REVIEW_CORRECT' | 'DAILY_GOAL';
      amount: number;
      idempotencyKey: string;
      createdAt: Date;
    }> = [];

    for (let idx = 0; idx < activeDays.length; idx++) {
      const ad = activeDays[idx];
      const left = activeDays.length - idx;
      const share =
        idx === activeDays.length - 1
          ? remainingXp
          : Math.max(10, Math.min(remainingXp - 10 * (left - 1), Math.round(remainingXp / left + (rng() - 0.4) * 12)));
      remainingXp -= share;
      if (share <= 0) continue;

      const createdAt = new Date(ad.date.getTime() + 12 * 60 * 60 * 1000);
      xpEntries.push({
        userId: user.id,
        sourceType: idx % 3 === 0 ? 'REVIEW_CORRECT' : 'STUDY_SESSION',
        amount: share,
        idempotencyKey: `seed:${user.id}:${formatDateKey(ad.date)}`,
        createdAt,
      });

      await prisma.dailyActivity.update({
        where: { userId_date: { userId: user.id, date: ad.date } },
        data: { xpEarned: share },
      });
    }

    if (xpEntries.length > 0) {
      await prisma.xpLedger.createMany({ data: xpEntries });
    }

    // Unlock badges
    const newcomerId = badgeMap.get('newcomer')!;
    await prisma.userBadge.upsert({
      where: { userId_badgeId: { userId: user.id, badgeId: newcomerId } },
      update: {},
      create: { userId: user.id, badgeId: newcomerId },
    });
    if (u.streakDays >= 7) {
      const bid = badgeMap.get('consistent_learner')!;
      await prisma.userBadge.upsert({
        where: { userId_badgeId: { userId: user.id, badgeId: bid } },
        update: {},
        create: { userId: user.id, badgeId: bid },
      });
    }
    if (u.targetXp >= 1200) {
      const bid = badgeMap.get('vocabulary_explorer')!;
      await prisma.userBadge.upsert({
        where: { userId_badgeId: { userId: user.id, badgeId: bid } },
        update: {},
        create: { userId: user.id, badgeId: bid },
      });
    }
  }

  // 6. Rich UserVocabulary, StudySessions & ChallengeMatches for Alex
  const alex = await prisma.user.findUniqueOrThrow({ where: { email: 'alex@demo.selfstudying.local' } });
  await prisma.userVocabulary.deleteMany({ where: { userId: alex.id } });
  await prisma.studySession.deleteMany({ where: { userId: alex.id } });

  const foundationWords = createdWords.filter((w) => w.courseSlug === 'ielts-foundation-vocabulary');
  const toeicOfficeWords = createdWords.filter((w) => w.courseSlug === 'toeic-office-essentials');
  const academicWords = createdWords.filter((w) => w.courseSlug === 'ielts-academic-topics');
  const now = new Date();
  const pastDue = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  const futureDate = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  // 12 words due today (REVIEW + DIFFICULT)
  for (let i = 0; i < 12; i++) {
    const w = foundationWords[i];
    await prisma.userVocabulary.create({
      data: {
        userId: alex.id,
        vocabularyId: w.id,
        status: i < 2 ? 'DIFFICULT' : 'REVIEW',
        confidence: i < 2 ? 35 : 65,
        easeFactor: i < 2 ? 2.1 : 2.5,
        intervalDays: 3,
        repetitions: 2,
        consecutiveCorrect: i < 2 ? 0 : 2,
        lastReviewedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
        nextReviewAt: pastDue,
        correctCount: 3,
        wrongCount: i < 2 ? 2 : 1,
        isSaved: i < 3,
      },
    });
  }

  // Mastered + Learning in Foundation
  for (let i = 12; i < 26; i++) {
    const w = foundationWords[i];
    const mastered = i < 20;
    await prisma.userVocabulary.create({
      data: {
        userId: alex.id,
        vocabularyId: w.id,
        status: mastered ? 'MASTERED' : 'LEARNING',
        confidence: mastered ? 95 : 50,
        easeFactor: mastered ? 2.6 : 2.35,
        intervalDays: mastered ? 24 : 2,
        repetitions: mastered ? 4 : 1,
        consecutiveCorrect: mastered ? 4 : 1,
        lastReviewedAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        nextReviewAt: futureDate(mastered ? 24 : 2),
        correctCount: mastered ? 6 : 2,
        wrongCount: mastered ? 0 : 1,
        isSaved: i === 12,
      },
    });
  }

  // Some progress in TOEIC Office & IELTS Academic
  for (let i = 0; i < 10; i++) {
    await prisma.userVocabulary.create({
      data: {
        userId: alex.id,
        vocabularyId: toeicOfficeWords[i].id,
        status: i < 5 ? 'MASTERED' : 'LEARNING',
        confidence: i < 5 ? 92 : 55,
        easeFactor: 2.5,
        intervalDays: i < 5 ? 21 : 3,
        repetitions: i < 5 ? 3 : 1,
        consecutiveCorrect: i < 5 ? 3 : 1,
        lastReviewedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
        nextReviewAt: futureDate(i < 5 ? 19 : 3),
        correctCount: 4,
        wrongCount: 0,
      },
    });
  }
  for (let i = 0; i < 6; i++) {
    await prisma.userVocabulary.create({
      data: {
        userId: alex.id,
        vocabularyId: academicWords[i].id,
        status: 'LEARNING',
        confidence: 45,
        intervalDays: 2,
        repetitions: 1,
        consecutiveCorrect: 1,
        lastReviewedAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        nextReviewAt: futureDate(2),
        correctCount: 2,
        wrongCount: 1,
      },
    });
  }

  // 4 Recent StudySessions for Alex
  const foundationCourse = await prisma.course.findUnique({ where: { slug: 'ielts-foundation-vocabulary' } });
  const toeicCourse = await prisma.course.findUnique({ where: { slug: 'toeic-office-essentials' } });
  const sessionSeeds = [
    { daysAgo: 0, type: 'MIXED' as const, courseId: foundationCourse?.id, count: 18, correct: 15, dur: 540, xp: 40 },
    { daysAgo: 1, type: 'REVIEW' as const, courseId: foundationCourse?.id, count: 12, correct: 11, dur: 380, xp: 32 },
    { daysAgo: 2, type: 'LEARN_NEW' as const, courseId: toeicCourse?.id, count: 10, correct: 8, dur: 460, xp: 26 },
    { daysAgo: 4, type: 'MIXED' as const, courseId: foundationCourse?.id, count: 15, correct: 12, dur: 510, xp: 34 },
  ];
  for (const s of sessionSeeds) {
    const startedAt = new Date(now.getTime() - s.daysAgo * 24 * 60 * 60 * 1000 - s.dur * 1000);
    await prisma.studySession.create({
      data: {
        userId: alex.id,
        courseId: s.courseId ?? null,
        type: s.type,
        plannedCount: s.count,
        itemsReviewed: s.count,
        correctCount: s.correct,
        accuracy: Math.round((s.correct / s.count) * 100),
        durationSeconds: s.dur,
        xpEarned: s.xp,
        startedAt,
        completedAt: new Date(startedAt.getTime() + s.dur * 1000),
      },
    });
  }

  // 2 Past ChallengeMatches for Alex (re-run safe)
  await prisma.challengeMatch.deleteMany({});
  const sampleQs = await prisma.question.findMany({
    where: { mode: 'LISTENING_CHALLENGE', difficulty: 'EASY' },
    take: 8,
  });
  const rivalId = seededUserIds[1];
  const match = await prisma.challengeMatch.create({
    data: {
      mode: 'LISTENING_CHALLENGE',
      difficulty: 'EASY',
      questionIds: sampleQs.map((q) => q.id),
      isSolo: false,
      startedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      endedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000 + 180 * 1000),
      players: {
        create: [
          { userId: alex.id, score: 860, correctCount: 7, avgResponseMs: 3200, rank: 1, xpEarned: 10 },
          { userId: rivalId, score: 740, correctCount: 6, avgResponseMs: 4100, rank: 2, xpEarned: 0 },
        ],
      },
    },
  });
  const champBadge = badgeMap.get('challenge_champion')!;
  await prisma.userBadge.upsert({
    where: { userId_badgeId: { userId: alex.id, badgeId: champBadge } },
    update: {},
    create: { userId: alex.id, badgeId: champBadge },
  });

  // Also add 1 practice attempt for Alex so Skill Progress looks lively
  await prisma.practiceAttempt.deleteMany({ where: { userId: alex.id } });
  const practiceSeeds = [
    { id: 'prac-read-01', score: 4, max: 4, xp: 15 },
    { id: 'prac-read-02', score: 3, max: 4, xp: 12 },
    { id: 'prac-read-05', score: 4, max: 4, xp: 12 },
    { id: 'prac-read-06', score: 3, max: 4, xp: 12 },
    { id: 'prac-list-01', score: 3, max: 3, xp: 12 },
    { id: 'prac-list-02', score: 2, max: 3, xp: 10 },
    { id: 'prac-list-04', score: 3, max: 3, xp: 12 },
    { id: 'prac-write-04', score: null, max: null, xp: 15 },
  ];
  for (const pa of practiceSeeds) {
    await prisma.practiceAttempt.create({
      data: {
        userId: alex.id,
        practiceItemId: pa.id,
        answersJson: {},
        writingText: pa.id.startsWith('prac-write') ? 'Sample submitted business email for demo progress.' : null,
        wordCount: pa.id.startsWith('prac-write') ? 82 : null,
        score: pa.score,
        maxScore: pa.max,
        durationSeconds: 360,
        xpEarned: pa.xp,
        submittedAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      },
    });
  }

  console.log(`   ✔ ${DEMO_USERS.length} demo users seeded (Alex: alex@demo.selfstudying.local / Demo@12345, match ${match.id})`);
  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
