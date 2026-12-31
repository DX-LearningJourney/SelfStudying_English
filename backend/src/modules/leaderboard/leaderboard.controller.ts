import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { LeaderboardBoard, LeaderboardPeriod } from '@prisma/client';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { LeaderboardService } from './leaderboard.service.js';

@ApiTags('leaderboard')
@ApiBearerAuth()
@Controller('leaderboard')
export class LeaderboardController {
  constructor(private readonly leaderboard: LeaderboardService) {}

  @Get()
  async getBoard(
    @CurrentUser() user: AuthUser,
    @Query('period') periodParam?: string,
    @Query('board') boardParam?: string,
  ) {
    const period: LeaderboardPeriod =
      periodParam === 'monthly' ? 'MONTHLY' : periodParam === 'all' ? 'ALL_TIME' : 'WEEKLY';
    const board: LeaderboardBoard = boardParam === 'streak' ? 'STREAK' : 'XP';

    const { top50, me, periodKey } = await this.leaderboard.computeRanking(board, period, user.id);

    const serialize = ({ reachedAt: _r, ...rest }: (typeof top50)[number]) => rest;
    return {
      board,
      period,
      periodKey,
      entries: top50.map(serialize),
      me: me ? serialize(me) : null,
    };
  }
}
