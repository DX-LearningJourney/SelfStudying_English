import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service.js';
import { LeaderboardService } from '../leaderboard/leaderboard.service.js';
import { ChallengeService } from '../challenge/challenge.service.js';
import { addUtcDays, getTodayUtcDateOnly } from '../../common/utils/date.util.js';

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly leaderboard: LeaderboardService,
    private readonly challenge: ChallengeService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async rolloverStreaks() {
    const users = await this.prisma.streak.findMany({
      where: { currentStreak: { gt: 0 } },
      include: { user: { include: { profile: { select: { timezone: true } } } } },
    });

    let resetCount = 0;
    for (const s of users) {
      if (!s.lastActiveDate) continue;
      const tz = s.user.profile?.timezone ?? 'Asia/Ho_Chi_Minh';
      const today = getTodayUtcDateOnly(tz);
      const yesterday = addUtcDays(today, -1);
      if (s.lastActiveDate.getTime() < yesterday.getTime()) {
        await this.prisma.streak.update({
          where: { userId: s.userId },
          data: { currentStreak: 0 },
        });
        resetCount += 1;
      }
    }
    if (resetCount > 0) {
      this.logger.log(`Streak rollover reset ${resetCount} inactive streak(s).`);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async snapshotLeaderboards() {
    for (const board of ['XP', 'STREAK'] as const) {
      for (const period of ['WEEKLY', 'MONTHLY', 'ALL_TIME'] as const) {
        const { top50, periodKey } = await this.leaderboard.computeRanking(board, period);
        for (const e of top50) {
          await this.prisma.leaderboardSnapshot.upsert({
            where: {
              board_period_periodKey_userId: { board, period, periodKey, userId: e.userId },
            },
            update: {
              score: board === 'XP' ? e.xp : e.streak,
              activeDays: e.activeDays,
              reachedAt: e.reachedAt,
              rank: e.rank,
              snapshotAt: new Date(),
            },
            create: {
              board,
              period,
              periodKey,
              userId: e.userId,
              score: board === 'XP' ? e.xp : e.streak,
              activeDays: e.activeDays,
              reachedAt: e.reachedAt,
              rank: e.rank,
            },
          });
        }
      }
    }
    this.logger.log('Leaderboard snapshots refreshed.');
  }

  @Cron(CronExpression.EVERY_30_MINUTES)
  async cleanupRooms() {
    this.challenge.cleanupStaleRooms();
  }
}
