import { Injectable } from '@nestjs/common';
import type { XpSourceType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  addUtcDays,
  getTodayUtcDateOnly,
  levelFromXp,
} from '../../common/utils/date.util.js';

export const DAILY_XP_CAP = 300;

@Injectable()
export class GamificationService {
  constructor(private readonly prisma: PrismaService) {}

  async awardXp(params: {
    userId: string;
    sourceType: XpSourceType;
    amount: number;
    idempotencyKey: string;
    sourceId?: string;
    note?: string;
    timeZone?: string;
  }): Promise<{ awarded: number; capped: boolean; totalXp: number; level: number }> {
    if (params.amount <= 0) {
      const profile = await this.prisma.userProfile.findUnique({ where: { userId: params.userId } });
      return {
        awarded: 0,
        capped: false,
        totalXp: profile?.totalXp ?? 0,
        level: profile?.level ?? 1,
      };
    }

    return this.prisma.$transaction(async (tx) => {
      // Idempotency check
      const exists = await tx.xpLedger.findUnique({
        where: { idempotencyKey: params.idempotencyKey },
      });
      if (exists) {
        const profile = await tx.userProfile.findUnique({ where: { userId: params.userId } });
        return {
          awarded: 0,
          capped: false,
          totalXp: profile?.totalXp ?? 0,
          level: profile?.level ?? 1,
        };
      }

      const profile = await tx.userProfile.findUnique({ where: { userId: params.userId } });
      const tz = params.timeZone ?? profile?.timezone ?? 'Asia/Ho_Chi_Minh';
      const today = getTodayUtcDateOnly(tz);

      const activity = await tx.dailyActivity.findUnique({
        where: { userId_date: { userId: params.userId, date: today } },
      });
      const earnedToday = activity?.xpEarned ?? 0;
      const room = Math.max(0, DAILY_XP_CAP - earnedToday);
      const awarded = Math.min(params.amount, room);
      const capped = awarded < params.amount;

      if (awarded > 0) {
        await tx.xpLedger.create({
          data: {
            userId: params.userId,
            sourceType: params.sourceType,
            sourceId: params.sourceId ?? null,
            amount: awarded,
            idempotencyKey: params.idempotencyKey,
            note: params.note ?? null,
          },
        });
      }

      const newTotalXp = (profile?.totalXp ?? 0) + awarded;
      const newLevel = levelFromXp(newTotalXp);

      await tx.userProfile.upsert({
        where: { userId: params.userId },
        update: { totalXp: newTotalXp, level: newLevel },
        create: { userId: params.userId, timezone: tz, totalXp: newTotalXp, level: newLevel },
      });

      await tx.dailyActivity.upsert({
        where: { userId_date: { userId: params.userId, date: today } },
        update: { xpEarned: { increment: awarded } },
        create: { userId: params.userId, date: today, xpEarned: awarded },
      });

      return { awarded, capped, totalXp: newTotalXp, level: newLevel };
    });
  }

  async recordActiveLearning(params: {
    userId: string;
    learnedWords?: number;
    reviewedWords?: number;
    learningMinutes?: number;
    completedSessions?: number;
    now?: Date;
  }) {
    const profile = await this.prisma.userProfile.findUnique({ where: { userId: params.userId } });
    const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
    const today = getTodayUtcDateOnly(tz, params.now);
    const yesterday = addUtcDays(today, -1);

    const updated = await this.prisma.dailyActivity.upsert({
      where: { userId_date: { userId: params.userId, date: today } },
      update: {
        learnedWords: { increment: params.learnedWords ?? 0 },
        reviewedWords: { increment: params.reviewedWords ?? 0 },
        learningMinutes: { increment: params.learningMinutes ?? 0 },
        completedSessions: { increment: params.completedSessions ?? 0 },
        isActiveLearningDay: true,
      },
      create: {
        userId: params.userId,
        date: today,
        learnedWords: params.learnedWords ?? 0,
        reviewedWords: params.reviewedWords ?? 0,
        learningMinutes: params.learningMinutes ?? 0,
        completedSessions: params.completedSessions ?? 0,
        isActiveLearningDay: true,
      },
    });

    // Update streak
    const streak = await this.prisma.streak.findUnique({ where: { userId: params.userId } });
    const lastKey = streak?.lastActiveDate?.toISOString().slice(0, 10) ?? null;
    const todayKey = today.toISOString().slice(0, 10);
    const yesterdayKey = yesterday.toISOString().slice(0, 10);

    let currentStreak = streak?.currentStreak ?? 0;
    if (lastKey === todayKey) {
      currentStreak = Math.max(1, currentStreak);
    } else if (lastKey === yesterdayKey) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
    }
    const bestStreak = Math.max(streak?.bestStreak ?? 0, currentStreak);

    await this.prisma.streak.upsert({
      where: { userId: params.userId },
      update: { currentStreak, bestStreak, lastActiveDate: today },
      create: { userId: params.userId, currentStreak, bestStreak, lastActiveDate: today },
    });

    // Check daily goal bonus (+5 XP idempotent per day)
    const goal = await this.prisma.learningGoal.findUnique({ where: { userId: params.userId } });
    const targetWords = goal?.wordsPerDay ?? 20;
    let dailyGoalXp = 0;
    if (updated.learnedWords + updated.reviewedWords >= targetWords) {
      const bonus = await this.awardXp({
        userId: params.userId,
        sourceType: 'DAILY_GOAL',
        amount: 5,
        idempotencyKey: `daily_goal:${params.userId}:${todayKey}`,
        note: 'Hoàn thành mục tiêu ngày',
        timeZone: tz,
      });
      dailyGoalXp = bonus.awarded;
    }

    await this.checkAndUnlockBadges(params.userId, currentStreak);

    return { currentStreak, bestStreak, dailyGoalXp, activity: updated };
  }

  async checkAndUnlockBadges(userId: string, currentStreak: number) {
    const [sessionsCount, vocabCount, winCount] = await Promise.all([
      this.prisma.studySession.count({ where: { userId, completedAt: { not: null } } }),
      this.prisma.userVocabulary.count({ where: { userId, status: { not: 'NEW' } } }),
      this.prisma.matchPlayer.count({ where: { userId, rank: 1, match: { isSolo: false, isFlagged: false } } }),
    ]);

    const unlocks: string[] = [];
    if (sessionsCount >= 1) unlocks.push('newcomer');
    if (currentStreak >= 7) unlocks.push('consistent_learner');
    if (vocabCount >= 40) unlocks.push('vocabulary_explorer');
    if (winCount >= 1) unlocks.push('challenge_champion');

    for (const key of unlocks) {
      const badge = await this.prisma.badge.findUnique({ where: { key } });
      if (!badge) continue;
      await this.prisma.userBadge.upsert({
        where: { userId_badgeId: { userId, badgeId: badge.id } },
        update: {},
        create: { userId, badgeId: badge.id },
      });
    }
  }
}
