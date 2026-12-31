import { Injectable } from '@nestjs/common';
import type { LeaderboardBoard, LeaderboardPeriod } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  formatIsoWeekKey,
  getStartOfIsoWeek,
  getStartOfMonth,
} from '../../common/utils/date.util.js';

export interface RankedEntry {
  rank: number;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  level: number;
  xp: number;
  streak: number;
  activeDays: number;
  frameBadge: string | null;
  reachedAt: Date;
  isCurrentUser?: boolean;
}

@Injectable()
export class LeaderboardService {
  constructor(private readonly prisma: PrismaService) {}

  async computeRanking(
    board: LeaderboardBoard,
    period: LeaderboardPeriod,
    currentUserId?: string,
  ): Promise<{ top50: RankedEntry[]; me: RankedEntry | null; periodKey: string }> {
    const now = new Date();
    const periodKey =
      period === 'WEEKLY'
        ? formatIsoWeekKey(now)
        : period === 'MONTHLY'
          ? `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`
          : 'all';

    const since =
      period === 'WEEKLY'
        ? getStartOfIsoWeek(now)
        : period === 'MONTHLY'
          ? getStartOfMonth(now)
          : null;

    // Fetch public users (showOnRanking != false, not soft-deleted) — NEVER select email!
    const users = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        OR: [{ settings: { showOnRanking: true } }, { settings: null }],
      },
      select: {
        id: true,
        displayName: true,
        avatarUrl: true,
        createdAt: true,
        profile: { select: { totalXp: true, level: true } },
        streak: { select: { currentStreak: true, bestStreak: true, updatedAt: true } },
        badges: {
          include: { badge: { select: { frameStyle: true, key: true } } },
          orderBy: { unlockedAt: 'desc' },
          take: 1,
        },
      },
    });

    const activeDaysRows = await this.prisma.dailyActivity.groupBy({
      by: ['userId'],
      where: {
        isActiveLearningDay: true,
        ...(since ? { date: { gte: since } } : {}),
      },
      _count: { date: true },
    });
    const activeMap = new Map(activeDaysRows.map((r) => [r.userId, r._count.date]));

    let xpPeriodMap = new Map<string, { sum: number; lastAt: Date }>();
    if (board === 'XP' && since) {
      const grouped = await this.prisma.xpLedger.groupBy({
        by: ['userId'],
        where: { createdAt: { gte: since } },
        _sum: { amount: true },
        _max: { createdAt: true },
      });
      xpPeriodMap = new Map(
        grouped.map((g) => [g.userId, { sum: g._sum.amount ?? 0, lastAt: g._max.createdAt ?? now }]),
      );
    }

    const entries: RankedEntry[] = users.map((u) => {
      const periodXp = since ? (xpPeriodMap.get(u.id)?.sum ?? 0) : (u.profile?.totalXp ?? 0);
      const streakVal = u.streak?.currentStreak ?? 0;
      const reachedAt =
        board === 'XP'
          ? (since ? (xpPeriodMap.get(u.id)?.lastAt ?? u.createdAt) : u.createdAt)
          : (u.streak?.updatedAt ?? u.createdAt);

      return {
        rank: 0,
        userId: u.id,
        displayName: u.displayName,
        avatarUrl: u.avatarUrl,
        level: u.profile?.level ?? 1,
        xp: periodXp,
        streak: streakVal,
        activeDays: activeMap.get(u.id) ?? 0,
        frameBadge: u.badges[0]?.badge.frameStyle ?? null,
        reachedAt,
        isCurrentUser: u.id === currentUserId,
      };
    });

    // Tie-breaker: score DESC -> activeDays DESC -> reachedAt ASC
    entries.sort((a, b) => {
      const sa = board === 'XP' ? a.xp : a.streak;
      const sb = board === 'XP' ? b.xp : b.streak;
      if (sb !== sa) return sb - sa;
      if (b.activeDays !== a.activeDays) return b.activeDays - a.activeDays;
      return a.reachedAt.getTime() - b.reachedAt.getTime();
    });

    entries.forEach((e, idx) => {
      e.rank = idx + 1;
    });

    const top50 = entries.slice(0, 50);
    const me = currentUserId ? (entries.find((e) => e.userId === currentUserId) ?? null) : null;
    return { top50, me, periodKey };
  }
}
