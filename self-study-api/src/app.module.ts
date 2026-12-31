import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { JwtAuthGuard } from './modules/auth/jwt-auth.guard.js';
import { UsersModule } from './modules/users/users.module.js';
import { VocabularyModule } from './modules/vocabulary/vocabulary.module.js';
import { LearningModule } from './modules/learning/learning.module.js';
import { GamificationModule } from './modules/gamification/gamification.module.js';
import { PracticeModule } from './modules/practice/practice.module.js';
import { LeaderboardModule } from './modules/leaderboard/leaderboard.module.js';
import { ChallengeModule } from './modules/challenge/challenge.module.js';
import { AdminCmsModule } from './modules/admin-cms/admin-cms.module.js';
import { JobsModule } from './modules/jobs/jobs.module.js';
import { ResponseEnvelopeInterceptor } from './common/interceptors/response-envelope.interceptor.js';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    PrismaModule,
    GamificationModule,
    HealthModule,
    AuthModule,
    UsersModule,
    VocabularyModule,
    LearningModule,
    PracticeModule,
    LeaderboardModule,
    ChallengeModule,
    AdminCmsModule,
    JobsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
