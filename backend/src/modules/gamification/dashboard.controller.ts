import { Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  addUtcDays,
  getTodayUtcDateOnly,
  levelTitle,
  xpForLevel,
} from '../../common/utils/date.util.js';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('summary')
  async getSummary(@CurrentUser() user: AuthUser) {
    const [dbUser, profile, goal, streak, dueCount, badges, recentSessions, allPractice, myAttempts] =
      await Promise.all([
        this.prisma.user.findUnique({
          where: { id: user.id },
          select: { displayName: true, avatarUrl: true },
        }),
        this.prisma.userProfile.findUnique({ where: { userId: user.id } }),
        this.prisma.learningGoal.findUnique({ where: { userId: user.id } }),
        this.prisma.streak.findUnique({ where: { userId: user.id } }),
        this.prisma.userVocabulary.count({
          where: {
            userId: user.id,
            OR: [{ status: 'DIFFICULT' }, { nextReviewAt: { lte: new Date() } }],
          },
        }),
        this.prisma.userBadge.findMany({
          where: { userId: user.id },
          include: { badge: true },
          orderBy: { unlockedAt: 'desc' },
        }),
        this.prisma.studySession.findMany({
          where: { userId: user.id, completedAt: { not: null } },
          orderBy: { completedAt: 'desc' },
          take: 5,
        }),
        this.prisma.practiceItem.findMany({
          where: { status: 'PUBLISHED' },
          select: { id: true, type: true },
        }),
        this.prisma.practiceAttempt.findMany({
          where: { userId: user.id, submittedAt: { not: null } },
          select: { practiceItemId: true },
          distinct: ['practiceItemId'],
        }),
      ]);

    const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
    const today = getTodayUtcDateOnly(tz);
    const weekStart = addUtcDays(today, -6);

    const [todayAct, weekActs] = await Promise.all([
      this.prisma.dailyActivity.findUnique({
        where: { userId_date: { userId: user.id, date: today } },
      }),
      this.prisma.dailyActivity.findMany({
        where: { userId: user.id, date: { gte: weekStart, lte: today } },
      }),
    ]);

    const totalXp = profile?.totalXp ?? 0;
    const level = profile?.level ?? 1;
    const currentLevelXp = xpForLevel(level);
    const nextLevelXp = xpForLevel(level + 1);
    const wordsPerDay = goal?.wordsPerDay ?? 20;
    const todayWords = (todayAct?.learnedWords ?? 0);

    // Week strip Mon..Sun (or last 7 days ending today)
    const weekMap = new Map(weekActs.map((a) => [a.date.toISOString().slice(0, 10), a.isActiveLearningDay]));
    const weekStrip = Array.from({ length: 7 }, (_, i) => {
      const d = addUtcDays(today, -(6 - i));
      const key = d.toISOString().slice(0, 10);
      return { date: key, active: weekMap.get(key) ?? false };
    });

    // Skill progress
    const completedSet = new Set(myAttempts.map((a) => a.practiceItemId));
    const countSkill = (type: 'READING' | 'LISTENING' | 'WRITING') => {
      const total = allPractice.filter((p) => p.type === type).length;
      const done = allPractice.filter((p) => p.type === type && completedSet.has(p.id)).length;
      return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
    };

    const weekLearned = weekActs.reduce((sum, a) => sum + a.learnedWords, 0);
    const weekReviewed = weekActs.reduce((sum, a) => sum + a.reviewedWords, 0);

    return {
      user: {
        displayName: dbUser?.displayName ?? user.displayName,
        avatarUrl: dbUser?.avatarUrl ?? null,
        quote: profile?.quote ?? null,
        targetExam: profile?.targetExam ?? 'IELTS',
      },
      dailyGoal: {
        wordsCompleted: todayWords,
        wordsTarget: wordsPerDay,
        minutesCompleted: todayAct?.learningMinutes ?? 0,
        minutesTarget: goal?.minutesPerDay ?? 15,
        pct: Math.min(100, Math.round((todayWords / Math.max(1, wordsPerDay)) * 100)),
      },
      streak: {
        current: streak?.currentStreak ?? 0,
        best: streak?.bestStreak ?? 0,
        activeToday: todayAct?.isActiveLearningDay ?? false,
        weekStrip,
      },
      xp: {
        total: totalXp,
        level,
        levelTitle: levelTitle(level),
        currentLevelXp,
        nextLevelXp,
        progressPct:
          nextLevelXp > currentLevelXp
            ? Math.min(100, Math.round(((totalXp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100))
            : 100,
      },
      thisWeek: { learnedWords: weekLearned, reviewedWords: weekReviewed },
      dueCount,
      skillProgress: {
        reading: countSkill('READING'),
        listening: countSkill('LISTENING'),
        writing: countSkill('WRITING'),
        speaking: { status: 'COMING_SOON' as const },
      },
      badges: badges.map((b) => ({
        key: b.badge.key,
        name: b.badge.name,
        description: b.badge.description,
        frameStyle: b.badge.frameStyle,
        unlockedAt: b.unlockedAt.toISOString(),
      })),
      recentActivity: recentSessions.map((s) => ({
        id: s.id,
        type: s.type,
        itemsReviewed: s.itemsReviewed,
        correctCount: s.correctCount,
        accuracy: s.accuracy,
        durationSeconds: s.durationSeconds,
        xpEarned: s.xpEarned,
        completedAt: s.completedAt?.toISOString() ?? null,
      })),
      recommendedNextStep:
        dueCount > 0
          ? { kind: 'REVIEW' as const, count: dueCount, label: `Ôn tập ${dueCount} từ đến hạn hôm nay` }
          : { kind: 'LEARN' as const, count: 10, label: 'Học 10 từ mới theo mục tiêu của bạn' },
    };
  }

  @Get('analytics')
  async getAnalytics(@CurrentUser() user: AuthUser, @Query('range') range?: string) {
    const days = range === '90d' ? 90 : range === '30d' ? 30 : 7;
    const profile = await this.prisma.userProfile.findUnique({ where: { userId: user.id } });
    const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
    const today = getTodayUtcDateOnly(tz);
    const start = addUtcDays(today, -(days - 1));

    const rows = await this.prisma.dailyActivity.findMany({
      where: { userId: user.id, date: { gte: start, lte: today } },
      orderBy: { date: 'asc' },
    });
    const map = new Map(rows.map((r) => [r.date.toISOString().slice(0, 10), r]));

    const series = Array.from({ length: days }, (_, i) => {
      const d = addUtcDays(start, i);
      const key = d.toISOString().slice(0, 10);
      const r = map.get(key);
      return {
        date: key,
        learnedWords: r?.learnedWords ?? 0,
        reviewedWords: r?.reviewedWords ?? 0,
        learningMinutes: r?.learningMinutes ?? 0,
        xpEarned: r?.xpEarned ?? 0,
      };
    });

    return {
      range: `${days}d`,
      totals: {
        learnedWords: series.reduce((a, b) => a + b.learnedWords, 0),
        reviewedWords: series.reduce((a, b) => a + b.reviewedWords, 0),
        learningMinutes: series.reduce((a, b) => a + b.learningMinutes, 0),
      },
      series,
    };
  }

  @Get('heatmap')
  async getHeatmap(@CurrentUser() user: AuthUser, @Query('year') yearParam?: string) {
    const year = yearParam ? Number(yearParam) : new Date().getUTCFullYear();
    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year, 11, 31));

    const rows = await this.prisma.dailyActivity.findMany({
      where: { userId: user.id, date: { gte: start, lte: end } },
      orderBy: { date: 'asc' },
    });
    const map = new Map(rows.map((r) => [r.date.toISOString().slice(0, 10), r]));

    const days: Array<{
      date: string;
      isActiveLearningDay: boolean;
      level: 0 | 1 | 2 | 3 | 4;
      learningMinutes: number;
      learnedWords: number;
      reviewedWords: number;
      visitCount: number;
    }> = [];

    for (let d = new Date(start); d <= end; d = addUtcDays(d, 1)) {
      const key = d.toISOString().slice(0, 10);
      const r = map.get(key);
      const words = (r?.learnedWords ?? 0) + (r?.reviewedWords ?? 0);
      const active = r?.isActiveLearningDay ?? false;
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (active) {
        if (words >= 30) level = 4;
        else if (words >= 20) level = 3;
        else if (words >= 10) level = 2;
        else level = 1;
      }
      days.push({
        date: key,
        isActiveLearningDay: active,
        level,
        learningMinutes: r?.learningMinutes ?? 0,
        learnedWords: r?.learnedWords ?? 0,
        reviewedWords: r?.reviewedWords ?? 0,
        visitCount: r?.visitCount ?? 0,
      });
    }

    return {
      year,
      activeDays: days.filter((d) => d.isActiveLearningDay).length,
      days,
    };
  }

  @HttpCode(200)
  @Post('visit')
  async recordVisit(@CurrentUser() user: AuthUser) {
    const profile = await this.prisma.userProfile.findUnique({ where: { userId: user.id } });
    const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
    const today = getTodayUtcDateOnly(tz);
    // Explicitly ONLY increments visitCount — NEVER marks isActiveLearningDay or streak
    const row = await this.prisma.dailyActivity.upsert({
      where: { userId_date: { userId: user.id, date: today } },
      update: { visitCount: { increment: 1 } },
      create: { userId: user.id, date: today, visitCount: 1, isActiveLearningDay: false },
    });
    return { date: today.toISOString().slice(0, 10), visitCount: row.visitCount };
  }
}
