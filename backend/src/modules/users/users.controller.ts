import { Body, Controller, Delete, Get, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthService, REFRESH_COOKIE_NAME } from '../auth/auth.service.js';
import {
  OnboardingDto,
  UpdateGoalDto,
  UpdateProfileDto,
  UpdateSettingsDto,
} from './dto/users.dto.js';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users/me')
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  async getMe(@CurrentUser() user: AuthUser) {
    return this.auth.serializeUser(user.id);
  }

  @Patch('profile')
  async updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    const { displayName, avatarUrl, ...profileFields } = dto;
    if (displayName !== undefined || avatarUrl !== undefined) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          ...(displayName !== undefined ? { displayName: displayName.trim() } : {}),
          ...(avatarUrl !== undefined ? { avatarUrl: avatarUrl || null } : {}),
        },
      });
    }
    if (Object.keys(profileFields).length > 0) {
      await this.prisma.userProfile.upsert({
        where: { userId: user.id },
        update: profileFields,
        create: { userId: user.id, ...profileFields },
      });
    }
    return this.auth.serializeUser(user.id);
  }

  @Patch('goal')
  async updateGoal(@CurrentUser() user: AuthUser, @Body() dto: UpdateGoalDto) {
    const data = {
      ...(dto.wordsPerDay !== undefined ? { wordsPerDay: dto.wordsPerDay } : {}),
      ...(dto.minutesPerDay !== undefined ? { minutesPerDay: dto.minutesPerDay } : {}),
      ...(dto.weeklySessions !== undefined ? { weeklySessions: dto.weeklySessions } : {}),
      ...(dto.targetDate !== undefined
        ? { targetDate: dto.targetDate ? new Date(dto.targetDate) : null }
        : {}),
    };
    return this.prisma.learningGoal.upsert({
      where: { userId: user.id },
      update: data,
      create: { userId: user.id, ...data },
    });
  }

  @Patch('settings')
  async updateSettings(@CurrentUser() user: AuthUser, @Body() dto: UpdateSettingsDto) {
    return this.prisma.userSettings.upsert({
      where: { userId: user.id },
      update: dto,
      create: { userId: user.id, ...dto },
    });
  }

  @Post('onboarding')
  async completeOnboarding(@CurrentUser() user: AuthUser, @Body() dto: OnboardingDto) {
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: user.id }, data: { onboarded: true } }),
      this.prisma.userProfile.upsert({
        where: { userId: user.id },
        update: {
          targetExam: dto.targetExam,
          targetScore: dto.targetScore ?? null,
          currentLevel: dto.currentLevel,
        },
        create: {
          userId: user.id,
          targetExam: dto.targetExam,
          targetScore: dto.targetScore ?? null,
          currentLevel: dto.currentLevel,
        },
      }),
      this.prisma.learningGoal.upsert({
        where: { userId: user.id },
        update: {
          wordsPerDay: dto.wordsPerDay,
          minutesPerDay: dto.minutesPerDay,
          targetDate: dto.targetDate ? new Date(dto.targetDate) : null,
        },
        create: {
          userId: user.id,
          wordsPerDay: dto.wordsPerDay,
          minutesPerDay: dto.minutesPerDay,
          targetDate: dto.targetDate ? new Date(dto.targetDate) : null,
        },
      }),
    ]);
    return this.auth.serializeUser(user.id);
  }

  @Get('export')
  async exportData(@CurrentUser() user: AuthUser) {
    const [fullUser, vocab, sessions, activities, attempts] = await Promise.all([
      this.auth.serializeUser(user.id),
      this.prisma.userVocabulary.findMany({ where: { userId: user.id } }),
      this.prisma.studySession.findMany({ where: { userId: user.id }, orderBy: { startedAt: 'desc' } }),
      this.prisma.dailyActivity.findMany({ where: { userId: user.id }, orderBy: { date: 'desc' } }),
      this.prisma.practiceAttempt.findMany({ where: { userId: user.id }, orderBy: { startedAt: 'desc' } }),
    ]);
    return {
      exportedAt: new Date().toISOString(),
      user: fullUser,
      vocabularyProgress: vocab,
      studySessions: sessions,
      dailyActivities: activities,
      practiceAttempts: attempts,
    };
  }

  @Delete()
  async deleteAccount(@CurrentUser() user: AuthUser, @Res({ passthrough: true }) res: Response) {
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: user.id }, data: { deletedAt: new Date() } }),
      this.prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.auditLog.create({
        data: { actorId: user.id, action: 'user.deleted', targetType: 'User', targetId: user.id },
      }),
    ]);
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
    return { deleted: true };
  }
}
