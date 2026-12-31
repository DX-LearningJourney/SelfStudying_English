import { Module } from '@nestjs/common';
import { ChallengeModule } from '../challenge/challenge.module.js';
import { LeaderboardModule } from '../leaderboard/leaderboard.module.js';
import { JobsService } from './jobs.service.js';

@Module({
  imports: [LeaderboardModule, ChallengeModule],
  providers: [JobsService],
})
export class JobsModule {}
