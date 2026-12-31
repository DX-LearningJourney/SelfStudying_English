import { Injectable, NotFoundException } from '@nestjs/common';
import type { SessionType, SrsRating } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { GamificationService } from '../gamification/gamification.service.js';
import { VocabularyService } from '../vocabulary/vocabulary.service.js';
import { applySrsReview } from './srs.js';

@Injectable()
export class LearningService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly vocab: VocabularyService,
    private readonly gamification: GamificationService,
  ) {}

  async getDueWords(userId: string, limit = 30) {
    const now = new Date();
    const dueRows = await this.prisma.userVocabulary.findMany({
      where: {
        userId,
        OR: [{ status: 'DIFFICULT' }, { nextReviewAt: { lte: now } }],
      },
      include: {
        vocabulary: {
          include: { topic: { select: { courseId: true, title: true } } },
        },
      },
      orderBy: [{ status: 'asc' }, { nextReviewAt: 'asc' }],
      take: limit,
    });

    // Put DIFFICULT first explicitly
    dueRows.sort((a, b) => {
      if (a.status === 'DIFFICULT' && b.status !== 'DIFFICULT') return -1;
      if (b.status === 'DIFFICULT' && a.status !== 'DIFFICULT') return 1;
      return (a.nextReviewAt?.getTime() ?? 0) - (b.nextReviewAt?.getTime() ?? 0);
    });

    return dueRows.map((row) =>
      this.vocab.formatWord(row.vocabulary, row.vocabulary.topic.courseId, row, row.vocabulary.topic.title),
    );
  }

  async reviewSingleWord(
    userId: string,
    wordId: string,
    rating: SrsRating,
    mode = 'flashcard',
    sessionId?: string,
    responseMs?: number,
  ) {
    const word = await this.prisma.vocabularyItem.findUnique({ where: { id: wordId } });
    if (!word) throw new NotFoundException('Vocabulary item not found.');

    const prev = await this.prisma.userVocabulary.findUnique({
      where: { userId_vocabularyId: { userId, vocabularyId: wordId } },
    });

    const now = new Date();
    const srs = applySrsReview(prev ?? {}, rating, now, prev?.status === 'DIFFICULT');

    const updated = await this.prisma.userVocabulary.upsert({
      where: { userId_vocabularyId: { userId, vocabularyId: wordId } },
      update: {
        status: srs.status,
        confidence: srs.confidence,
        easeFactor: srs.easeFactor,
        intervalDays: srs.intervalDays,
        repetitions: srs.repetitions,
        consecutiveCorrect: srs.consecutiveCorrect,
        lastReviewedAt: now,
        nextReviewAt: srs.nextReviewAt,
        correctCount: { increment: srs.isCorrect ? 1 : 0 },
        wrongCount: { increment: srs.isCorrect ? 0 : 1 },
      },
      create: {
        userId,
        vocabularyId: wordId,
        status: srs.status,
        confidence: srs.confidence,
        easeFactor: srs.easeFactor,
        intervalDays: srs.intervalDays,
        repetitions: srs.repetitions,
        consecutiveCorrect: srs.consecutiveCorrect,
        lastReviewedAt: now,
        nextReviewAt: srs.nextReviewAt,
        correctCount: srs.isCorrect ? 1 : 0,
        wrongCount: srs.isCorrect ? 0 : 1,
      },
    });

    await this.prisma.reviewLog.create({
      data: {
        userId,
        vocabularyId: wordId,
        sessionId: sessionId ?? null,
        mode,
        rating,
        isCorrect: srs.isCorrect,
        responseMs: responseMs ?? null,
        prevInterval: prev?.intervalDays ?? 0,
        nextInterval: srs.intervalDays,
      },
    });

    // If standalone review (no sessionId), record XP (+2 if correct) & active learning immediately
    let xpAwarded = 0;
    if (!sessionId) {
      if (srs.isCorrect) {
        const res = await this.gamification.awardXp({
          userId,
          sourceType: 'REVIEW_CORRECT',
          amount: 2,
          idempotencyKey: `review:${userId}:${wordId}:${now.toISOString().slice(0, 13)}`,
          sourceId: wordId,
        });
        xpAwarded = res.awarded;
      }
      await this.gamification.recordActiveLearning({
        userId,
        reviewedWords: 1,
        learningMinutes: 1,
      });
    }

    return {
      vocabularyId: wordId,
      rating,
      isCorrect: srs.isCorrect,
      xpAwarded,
      state: {
        vocabularyId: wordId,
        status: updated.status,
        confidence: updated.confidence,
        easeFactor: updated.easeFactor,
        intervalDays: updated.intervalDays,
        repetitions: updated.repetitions,
        lastReviewedAt: updated.lastReviewedAt?.toISOString() ?? null,
        nextReviewAt: updated.nextReviewAt?.toISOString() ?? null,
        correctCount: updated.correctCount,
        wrongCount: updated.wrongCount,
        isSaved: updated.isSaved,
        note: updated.note,
      },
    };
  }

  async startSession(
    userId: string,
    params: { courseId?: string; type?: SessionType; newCount?: number; reviewCount?: number },
  ) {
    const type: SessionType = params.type ?? 'MIXED';
    const wantNew = type === 'REVIEW' ? 0 : Math.min(30, params.newCount ?? 10);
    const wantReview = type === 'LEARN_NEW' ? 0 : Math.min(30, params.reviewCount ?? 8);

    const profile = await this.prisma.userProfile.findUnique({ where: { userId } });
    const targetExam = profile?.targetExam ?? 'IELTS';

    // 1. Due words
    const dueItems = wantReview > 0 ? await this.getDueWords(userId, wantReview) : [];
    const usedIds = new Set(dueItems.map((i) => i.id));

    // 2. New words from course or targetExam
    let courseFilter: { topic?: { courseId?: string }; examTags?: { has: typeof targetExam } } = {};
    if (params.courseId) {
      const course = await this.prisma.course.findFirst({
        where: { OR: [{ id: params.courseId }, { slug: params.courseId }] },
      });
      if (course) courseFilter = { topic: { courseId: course.id } };
    } else {
      courseFilter = { examTags: { has: targetExam } };
    }

    const learnedRows = await this.prisma.userVocabulary.findMany({
      where: { userId, status: { not: 'NEW' } },
      select: { vocabularyId: true },
    });
    const learnedSet = new Set(learnedRows.map((r) => r.vocabularyId));

    const candidates =
      wantNew > 0
        ? await this.prisma.vocabularyItem.findMany({
            where: { status: 'PUBLISHED', ...courseFilter },
            include: { topic: { select: { courseId: true, title: true } } },
            take: 80,
          })
        : [];

    let newRaw = candidates.filter((c) => !learnedSet.has(c.id) && !usedIds.has(c.id)).slice(0, wantNew);
    // Fallback if user learned everything in chosen course/exam
    if (newRaw.length < wantNew && wantNew > 0) {
      const extra = await this.prisma.vocabularyItem.findMany({
        where: { status: 'PUBLISHED', id: { notIn: [...usedIds, ...newRaw.map((r) => r.id)] } },
        include: { topic: { select: { courseId: true, title: true } } },
        take: wantNew - newRaw.length,
      });
      newRaw = [...newRaw, ...extra];
    }

    const newItems = newRaw.map((item) =>
      this.vocab.formatWord(item, item.topic.courseId, undefined, item.topic.title),
    );

    const items = [
      ...newItems.map((item) => ({ ...item, isNewInSession: true })),
      ...dueItems.map((item) => ({ ...item, isNewInSession: false })),
    ];

    // Distractor pool for MCQ / Matching modes
    const distractorPool = await this.prisma.vocabularyItem.findMany({
      where: { status: 'PUBLISHED' },
      select: { id: true, word: true, meaningVi: true },
      take: 60,
    });

    const session = await this.prisma.studySession.create({
      data: {
        userId,
        courseId: params.courseId ?? null,
        type,
        plannedCount: Math.max(1, items.length),
      },
    });

    return {
      sessionId: session.id,
      type,
      plannedCount: items.length,
      newCount: newItems.length,
      reviewCount: dueItems.length,
      items,
      distractors: distractorPool,
    };
  }

  async answerSessionItem(
    userId: string,
    sessionId: string,
    body: { vocabularyId: string; rating: SrsRating; mode?: string; responseMs?: number },
  ) {
    const session = await this.prisma.studySession.findFirst({ where: { id: sessionId, userId } });
    if (!session) throw new NotFoundException('Study session not found.');

    const res = await this.reviewSingleWord(
      userId,
      body.vocabularyId,
      body.rating,
      body.mode ?? 'flashcard',
      sessionId,
      body.responseMs,
    );

    return res;
  }

  async completeSession(userId: string, sessionId: string, durationSeconds?: number) {
    const session = await this.prisma.studySession.findFirst({ where: { id: sessionId, userId } });
    if (!session) throw new NotFoundException('Study session not found.');

    if (session.completedAt) {
      return {
        sessionId: session.id,
        itemsReviewed: session.itemsReviewed,
        correctCount: session.correctCount,
        accuracy: session.accuracy,
        durationSeconds: session.durationSeconds,
        xpEarned: session.xpEarned,
        alreadyCompleted: true,
      };
    }

    const logs = await this.prisma.reviewLog.findMany({ where: { sessionId } });
    const itemsReviewed = logs.length;
    const correctCount = logs.filter((l) => l.isCorrect).length;
    const accuracy = itemsReviewed > 0 ? Math.round((correctCount / itemsReviewed) * 100) : 0;
    const dur = durationSeconds ?? Math.max(30, Math.round((Date.now() - session.startedAt.getTime()) / 1000));

    // Award XP: +10 session bonus + +2 per unique correct item
    let totalAwarded = 0;
    if (itemsReviewed >= 1) {
      const sXp = await this.gamification.awardXp({
        userId,
        sourceType: 'STUDY_SESSION',
        amount: 10,
        idempotencyKey: `session:${sessionId}`,
        sourceId: sessionId,
        note: 'Hoàn thành phiên học',
      });
      totalAwarded += sXp.awarded;

      const uniqueCorrectIds = new Set(logs.filter((l) => l.isCorrect).map((l) => l.vocabularyId));
      const reviewXpAmt = Math.min(60, uniqueCorrectIds.size) * 2;
      if (reviewXpAmt > 0) {
        const rXp = await this.gamification.awardXp({
          userId,
          sourceType: 'REVIEW_CORRECT',
          amount: reviewXpAmt,
          idempotencyKey: `session_review:${sessionId}`,
          sourceId: sessionId,
          note: `Ôn tập đúng ${uniqueCorrectIds.size} từ`,
        });
        totalAwarded += rXp.awarded;
      }
    }

    const completed = await this.prisma.studySession.update({
      where: { id: sessionId },
      data: {
        itemsReviewed,
        correctCount,
        accuracy,
        durationSeconds: dur,
        xpEarned: totalAwarded,
        completedAt: new Date(),
      },
    });

    const newLearned = session.type === 'REVIEW' ? 0 : Math.min(itemsReviewed, Math.ceil(itemsReviewed / 2));
    const reviewed = Math.max(0, itemsReviewed - newLearned);
    const streakRes = await this.gamification.recordActiveLearning({
      userId,
      learnedWords: newLearned,
      reviewedWords: reviewed,
      learningMinutes: Math.max(1, Math.round(dur / 60)),
      completedSessions: 1,
    });

    const wrongIds = [...new Set(logs.filter((l) => !l.isCorrect).map((l) => l.vocabularyId))];
    const wordsToReview =
      wrongIds.length > 0
        ? await this.prisma.vocabularyItem.findMany({
            where: { id: { in: wrongIds } },
            select: { id: true, word: true, ipa: true, meaningVi: true },
          })
        : [];

    return {
      sessionId: completed.id,
      itemsReviewed,
      correctCount,
      accuracy,
      durationSeconds: dur,
      xpEarned: totalAwarded + streakRes.dailyGoalXp,
      streak: { current: streakRes.currentStreak, best: streakRes.bestStreak },
      wordsToReview,
    };
  }
}
