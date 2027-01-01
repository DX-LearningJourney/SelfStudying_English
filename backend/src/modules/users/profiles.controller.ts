import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { addUtcDays, levelTitle } from '../../common/utils/date.util.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateProfilePostDto, UpdateSocialLinksDto } from './dto/users.dto.js';

function sanitizeExternalUrl(raw?: string): string | undefined {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return undefined;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

@ApiTags('profiles')
@ApiBearerAuth()
@Controller('profiles')
export class ProfilesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':userId')
  async getPublicProfile(
    @CurrentUser() viewer: AuthUser,
    @Param('userId') userIdParam: string,
    @Query('year') yearParam?: string,
  ) {
    const targetUserId = userIdParam === 'me' ? viewer.id : userIdParam;
    const year = yearParam ? Number(yearParam) : new Date().getUTCFullYear();
    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year, 11, 31));

    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        displayName: true,
        avatarUrl: true,
        role: true,
        createdAt: true,
        deletedAt: true,
        profile: true,
        streak: true,
        badges: {
          include: { badge: true },
          orderBy: { unlockedAt: 'desc' },
        },
      },
    });

    if (!user || user.deletedAt) {
      throw new NotFoundException('Không tìm thấy hồ sơ người dùng.');
    }

    const [
      activities,
      posts,
      totalWordsLearned,
      totalSessions,
      challengeWins,
    ] = await Promise.all([
      this.prisma.dailyActivity.findMany({
        where: { userId: targetUserId, date: { gte: start, lte: end } },
        orderBy: { date: 'asc' },
      }),
      this.prisma.profilePost.findMany({
        where: { userId: targetUserId },
        orderBy: { createdAt: 'desc' },
        take: 30,
        include: {
          likes: {
            where: { userId: viewer.id },
            select: { userId: true },
          },
        },
      }),
      this.prisma.userVocabulary.count({
        where: { userId: targetUserId, status: { in: ['LEARNING', 'REVIEW', 'MASTERED'] } },
      }),
      this.prisma.studySession.count({
        where: { userId: targetUserId, completedAt: { not: null } },
      }),
      this.prisma.matchPlayer.count({
        where: { userId: targetUserId, rank: 1, match: { isSolo: false, isFlagged: false } },
      }),
    ]);

    const actMap = new Map(activities.map((r) => [r.date.toISOString().slice(0, 10), r]));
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
      const r = actMap.get(key);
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

    const totalXp = user.profile?.totalXp ?? 0;
    const lv = user.profile?.level ?? 1;
    const socialLinks = (user.profile?.socialLinks as Record<string, string> | null) ?? {};

    return {
      id: user.id,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      createdAt: user.createdAt.toISOString(),
      isOwner: viewer.id === user.id,
      profile: {
        bio: user.profile?.bio ?? null,
        quote: user.profile?.quote ?? null,
        targetExam: user.profile?.targetExam ?? 'IELTS',
        targetScore: user.profile?.targetScore ?? null,
        currentLevel: user.profile?.currentLevel ?? 'BEGINNER',
        xp: totalXp,
        level: lv,
        levelTitle: levelTitle(lv),
        viewCount: user.profile?.viewCount ?? 0,
        socialLinks,
      },
      streak: {
        current: user.streak?.currentStreak ?? 0,
        best: user.streak?.bestStreak ?? 0,
      },
      badges: user.badges.map((b) => ({
        key: b.badge.key,
        name: b.badge.name,
        description: b.badge.description,
        frameStyle: b.badge.frameStyle,
        unlockedAt: b.unlockedAt.toISOString(),
      })),
      stats: {
        totalWordsLearned,
        totalSessions,
        challengeWins,
        postCount: posts.length,
      },
      heatmap: {
        year,
        activeDays: days.filter((d) => d.isActiveLearningDay).length,
        days,
      },
      posts: posts.map((p) => ({
        id: p.id,
        content: p.content,
        mood: p.mood,
        likesCount: p.likesCount,
        likedByMe: p.likes.length > 0,
        createdAt: p.createdAt.toISOString(),
        author: {
          id: user.id,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
          xp: totalXp,
          level: lv,
        },
      })),
    };
  }

  @HttpCode(200)
  @Post(':userId/view')
  async recordProfileView(
    @CurrentUser() viewer: AuthUser,
    @Param('userId') userIdParam: string,
  ) {
    const targetUserId = userIdParam === 'me' ? viewer.id : userIdParam;
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, deletedAt: true },
    });
    if (!target || target.deletedAt) {
      throw new NotFoundException('Không tìm thấy hồ sơ người dùng.');
    }

    // Don't inflate viewCount when the owner views their own profile
    if (viewer.id === targetUserId) {
      const p = await this.prisma.userProfile.findUnique({
        where: { userId: targetUserId },
        select: { viewCount: true },
      });
      return { viewCount: p?.viewCount ?? 0, incremented: false };
    }

    const updated = await this.prisma.userProfile.upsert({
      where: { userId: targetUserId },
      update: { viewCount: { increment: 1 } },
      create: { userId: targetUserId, viewCount: 1 },
      select: { viewCount: true },
    });
    return { viewCount: updated.viewCount, incremented: true };
  }

  @Patch('me/social-links')
  async updateSocialLinks(@CurrentUser() user: AuthUser, @Body() dto: UpdateSocialLinksDto) {
    const cleaned: Record<string, string> = {};
    const keys: Array<keyof UpdateSocialLinksDto> = [
      'facebook',
      'instagram',
      'threads',
      'x',
      'linkedin',
      'youtube',
      'github',
      'website',
    ];
    for (const k of keys) {
      const url = sanitizeExternalUrl(dto[k]);
      if (url) cleaned[k] = url;
    }

    const updated = await this.prisma.userProfile.upsert({
      where: { userId: user.id },
      update: { socialLinks: cleaned },
      create: { userId: user.id, socialLinks: cleaned },
      select: { socialLinks: true },
    });

    return { socialLinks: (updated.socialLinks as Record<string, string> | null) ?? {} };
  }

  @Post('me/posts')
  async createPost(@CurrentUser() user: AuthUser, @Body() dto: CreateProfilePostDto) {
    const content = dto.content.trim();
    if (!content) {
      throw new BadRequestException('Nội dung bài viết không được để trống.');
    }
    const post = await this.prisma.profilePost.create({
      data: {
        userId: user.id,
        content,
        mood: dto.mood?.trim() || null,
      },
      include: {
        user: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
            profile: { select: { totalXp: true, level: true } },
          },
        },
      },
    });
    return {
      id: post.id,
      content: post.content,
      mood: post.mood,
      likesCount: post.likesCount,
      likedByMe: false,
      createdAt: post.createdAt.toISOString(),
      author: {
        id: post.user.id,
        displayName: post.user.displayName,
        avatarUrl: post.user.avatarUrl,
        xp: post.user.profile?.totalXp ?? 0,
        level: post.user.profile?.level ?? 1,
      },
    };
  }

  @Delete('me/posts/:postId')
  async deletePost(@CurrentUser() user: AuthUser, @Param('postId') postId: string) {
    const post = await this.prisma.profilePost.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Không tìm thấy bài viết.');
    if (post.userId !== user.id) {
      throw new ForbiddenException('Bạn không có quyền xóa bài viết này.');
    }
    await this.prisma.profilePost.delete({ where: { id: postId } });
    return { deleted: true };
  }

  @HttpCode(200)
  @Post('posts/:postId/like')
  async toggleLike(@CurrentUser() user: AuthUser, @Param('postId') postId: string) {
    const post = await this.prisma.profilePost.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Không tìm thấy bài viết.');

    const existing = await this.prisma.profilePostLike.findUnique({
      where: { postId_userId: { postId, userId: user.id } },
    });

    if (existing) {
      const [, updated] = await this.prisma.$transaction([
        this.prisma.profilePostLike.delete({
          where: { postId_userId: { postId, userId: user.id } },
        }),
        this.prisma.profilePost.update({
          where: { id: postId },
          data: { likesCount: { decrement: 1 } },
          select: { likesCount: true },
        }),
      ]);
      return { likedByMe: false, likesCount: Math.max(0, updated.likesCount) };
    }

    const [, updated] = await this.prisma.$transaction([
      this.prisma.profilePostLike.create({ data: { postId, userId: user.id } }),
      this.prisma.profilePost.update({
        where: { id: postId },
        data: { likesCount: { increment: 1 } },
        select: { likesCount: true },
      }),
    ]);
    return { likedByMe: true, likesCount: updated.likesCount };
  }
}
