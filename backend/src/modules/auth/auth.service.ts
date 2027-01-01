import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import type { CookieOptions } from 'express';
import { PrismaService } from '../../prisma/prisma.service.js';
import { levelTitle, parseSameSite, resolvePublicBaseUrl } from '../../common/utils/date.util.js';
import type { RegisterDto, LoginDto } from './dto/auth.dto.js';

export const REFRESH_COOKIE_NAME = 'refreshToken';
export const RANDOM_AVATAR_COUNT = 12;

export function pickRandomAvatar(): string {
  const idx = randomInt(1, RANDOM_AVATAR_COUNT + 1);
  return `/random_avatar/avatar${idx}.jpg`;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly resetTokens = new Map<string, { userId: string; expiresAt: number }>();
  private readonly verifyTokens = new Map<string, { userId: string; expiresAt: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  isDirectGoogleEnabled(): boolean {
    return Boolean(
      this.config.get<string>('GOOGLE_CLIENT_ID')?.trim() &&
        this.config.get<string>('GOOGLE_CLIENT_SECRET')?.trim(),
    );
  }

  private resolveSupabaseUrl(): string | null {
    const explicit = this.config.get<string>('SUPABASE_URL')?.trim();
    if (explicit) return explicit.replace(/\/+$/, '');
    const dbUrl = this.config.get<string>('DATABASE_URL') ?? '';
    const refMatch =
      dbUrl.match(/postgres\.([a-z0-9]{12,32})[:@]/) ??
      dbUrl.match(/@db\.([a-z0-9]{12,32})\.supabase\.co/);
    return refMatch?.[1] ? `https://${refMatch[1]}.supabase.co` : null;
  }

  isSupabaseGoogleEnabled(): boolean {
    return Boolean(
      this.resolveSupabaseUrl() && this.config.get<string>('SUPABASE_ANON_KEY')?.trim(),
    );
  }

  isGoogleEnabled(): boolean {
    return this.isDirectGoogleEnabled() || this.isSupabaseGoogleEnabled();
  }

  getAuthConfig(): {
    googleEnabled: boolean;
    mode: 'direct' | 'supabase' | null;
    supabaseAuthorizeUrl: string | null;
  } {
    // Prioritize Supabase Google Auth when SUPABASE_ANON_KEY is configured
    const sbUrl = this.resolveSupabaseUrl();
    if (sbUrl && this.config.get<string>('SUPABASE_ANON_KEY')?.trim()) {
      return {
        googleEnabled: true,
        mode: 'supabase',
        supabaseAuthorizeUrl: `${sbUrl}/auth/v1/authorize?provider=google`,
      };
    }
    if (this.isDirectGoogleEnabled()) {
      return { googleEnabled: true, mode: 'direct', supabaseAuthorizeUrl: null };
    }
    return { googleEnabled: false, mode: null, supabaseAuthorizeUrl: null };
  }

  async exchangeSupabaseAccessToken(
    supabaseAccessToken: string,
    meta?: { userAgent?: string; ipAddress?: string },
  ) {
    const sbUrl = this.resolveSupabaseUrl();
    const anonKey = this.config.get<string>('SUPABASE_ANON_KEY')?.trim();
    if (!sbUrl || !anonKey) {
      throw new BadRequestException('Supabase Auth chưa được cấu hình SUPABASE_ANON_KEY.');
    }

    const resp = await fetch(`${sbUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${supabaseAccessToken}`,
        apikey: anonKey,
      },
    });
    if (!resp.ok) {
      throw new UnauthorizedException('Không thể xác thực phiên Google từ Supabase.');
    }

    const sbUser = (await resp.json()) as {
      id?: string;
      email?: string;
      user_metadata?: { full_name?: string; name?: string; avatar_url?: string; picture?: string };
    };
    if (!sbUser.id || !sbUser.email) {
      throw new UnauthorizedException('Tài khoản Google không cung cấp địa chỉ email hợp lệ.');
    }

    const displayName =
      sbUser.user_metadata?.full_name ||
      sbUser.user_metadata?.name ||
      sbUser.email.split('@')[0] ||
      'Learner';
    const avatarUrl = sbUser.user_metadata?.avatar_url || sbUser.user_metadata?.picture || null;

    return this.handleGoogleUser(
      {
        providerId: sbUser.id,
        email: sbUser.email,
        displayName,
        avatarUrl,
      },
      meta,
    );
  }

  getRefreshCookieOptions(): CookieOptions {
    const days = Number(this.config.get<string>('JWT_REFRESH_TTL_DAYS', '30'));
    const rawSecure = this.config.get<string>('COOKIE_SECURE');
    const isVercelHttps =
      process.env.VERCEL_ENV === 'production' || process.env.VERCEL_ENV === 'preview';
    const secure = rawSecure !== undefined ? rawSecure === 'true' : isVercelHttps;
    const sameSite = parseSameSite(this.config.get<string>('COOKIE_SAMESITE', 'lax'));
    return {
      httpOnly: true,
      secure,
      sameSite,
      path: '/api/v1/auth',
      maxAge: days * 24 * 60 * 60 * 1000,
    };
  }

  private hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
  }

  private async signAccessToken(user: { id: string; email: string; role: string }): Promise<string> {
    return this.jwt.signAsync(
      { sub: user.id, email: user.email, role: user.role },
      {
        secret: this.config.get<string>('JWT_ACCESS_SECRET', 'dev-access-secret'),
        expiresIn: (this.config.get<string>('JWT_ACCESS_TTL', '15m') ?? '15m') as '15m',
      },
    );
  }

  private async issueRefreshToken(
    userId: string,
    familyId: string,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<string> {
    const raw = randomBytes(48).toString('base64url');
    const tokenHash = this.hashToken(raw);
    const days = Number(this.config.get<string>('JWT_REFRESH_TTL_DAYS', '30'));
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        familyId,
        userAgent: meta?.userAgent?.slice(0, 255),
        ipAddress: meta?.ipAddress,
        expiresAt,
      },
    });
    return raw;
  }

  async serializeUser(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { profile: true, learningGoal: true, settings: true, streak: true },
    });
    const totalXp = user.profile?.totalXp ?? 0;
    const level = user.profile?.level ?? 1;
    return {
      id: user.id,
      provider: user.provider,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      onboarded: user.onboarded,
      createdAt: user.createdAt.toISOString(),
      profile: user.profile
        ? {
            userId: user.profile.userId,
            bio: user.profile.bio,
            quote: user.profile.quote,
            targetExam: user.profile.targetExam,
            targetScore: user.profile.targetScore,
            currentLevel: user.profile.currentLevel,
            timezone: user.profile.timezone,
            xp: totalXp,
            level,
            levelTitle: levelTitle(level),
            viewCount: user.profile.viewCount ?? 0,
            socialLinks: (user.profile.socialLinks as Record<string, string> | null) ?? {},
          }
        : null,
      goal: user.learningGoal,
      settings: user.settings,
      streak: user.streak,
    };
  }

  async register(dto: RegisterDto, meta?: { userAgent?: string; ipAddress?: string }) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email đã được sử dụng.');
    }

    const passwordHash = await argon2.hash(dto.password);
    const timezone = dto.timezone || this.config.get<string>('APP_TIMEZONE_DEFAULT', 'Asia/Ho_Chi_Minh');

    const user = await this.prisma.user.create({
      data: {
        email,
        provider: 'EMAIL',
        passwordHash,
        displayName: dto.displayName.trim(),
        avatarUrl: pickRandomAvatar(),
        onboarded: false,
        profile: {
          create: { timezone, targetExam: 'IELTS', currentLevel: 'BEGINNER', totalXp: 0, level: 1 },
        },
        learningGoal: {
          create: { wordsPerDay: 20, minutesPerDay: 15, weeklySessions: 5 },
        },
        settings: {
          create: {},
        },
        streak: {
          create: { currentStreak: 0, bestStreak: 0 },
        },
      },
    });

    const verifyToken = randomBytes(24).toString('base64url');
    this.verifyTokens.set(verifyToken, { userId: user.id, expiresAt: Date.now() + 24 * 3600 * 1000 });
    const frontendUrl = resolvePublicBaseUrl(this.config.get<string>('FRONTEND_URL'));
    this.logger.log(`[DEV EMAIL VERIFY] ${email} -> ${frontendUrl}/verify-email?token=${verifyToken}`);

    const accessToken = await this.signAccessToken(user);
    const refreshToken = await this.issueRefreshToken(user.id, randomUUID(), meta);
    return {
      accessToken,
      refreshToken,
      user: await this.serializeUser(user.id),
    };
  }

  async login(dto: LoginDto, meta?: { userAgent?: string; ipAddress?: string }) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.deletedAt || !user.passwordHash) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
    }

    const ok = await argon2.verify(user.passwordHash, dto.password);
    if (!ok) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
    }

    if (!user.avatarUrl) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { avatarUrl: pickRandomAvatar() },
      });
    }

    const accessToken = await this.signAccessToken(user);
    const refreshToken = await this.issueRefreshToken(user.id, randomUUID(), meta);
    return {
      accessToken,
      refreshToken,
      user: await this.serializeUser(user.id),
    };
  }

  async handleGoogleUser(
    profile: { providerId: string; email: string; displayName: string; avatarUrl: string | null },
    meta?: { userAgent?: string; ipAddress?: string },
  ) {
    const email = profile.email.trim().toLowerCase();
    let user = await this.prisma.user.findFirst({
      where: {
        OR: [{ provider: 'GOOGLE', providerId: profile.providerId }, { email }],
      },
    });

    if (!user) {
      const tz = this.config.get<string>('APP_TIMEZONE_DEFAULT', 'Asia/Ho_Chi_Minh');
      user = await this.prisma.user.create({
        data: {
          email,
          provider: 'GOOGLE',
          providerId: profile.providerId,
          displayName: profile.displayName,
          avatarUrl: profile.avatarUrl || pickRandomAvatar(),
          emailVerifiedAt: new Date(),
          onboarded: false,
          profile: { create: { timezone: tz, totalXp: 0, level: 1 } },
          learningGoal: { create: {} },
          settings: { create: {} },
          streak: { create: {} },
        },
      });
    } else if (!user.providerId || !user.avatarUrl) {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          provider: user.providerId ? user.provider : 'GOOGLE',
          providerId: user.providerId ?? profile.providerId,
          avatarUrl: user.avatarUrl || profile.avatarUrl || pickRandomAvatar(),
          emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
        },
      });
    }

    const accessToken = await this.signAccessToken(user);
    const refreshToken = await this.issueRefreshToken(user.id, randomUUID(), meta);
    return { accessToken, refreshToken, user: await this.serializeUser(user.id) };
  }

  async refresh(rawToken: string | undefined, meta?: { userAgent?: string; ipAddress?: string }) {
    if (!rawToken) {
      throw new UnauthorizedException('Missing refresh token.');
    }
    const tokenHash = this.hashToken(rawToken);
    const stored = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored) {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    // Reuse detection: if already revoked, revoke entire family
    if (stored.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: stored.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token reuse detected. Please log in again.');
    }

    if (stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token expired.');
    }

    const user = await this.prisma.user.findUnique({ where: { id: stored.userId } });
    if (!user || user.deletedAt) {
      throw new UnauthorizedException('User account is inactive.');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const newRefreshToken = await this.issueRefreshToken(user.id, stored.familyId, meta);
    const accessToken = await this.signAccessToken(user);
    return {
      accessToken,
      refreshToken: newRefreshToken,
      user: await this.serializeUser(user.id),
    };
  }

  async logout(rawToken: string | undefined) {
    if (rawToken) {
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash: this.hashToken(rawToken), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return { loggedOut: true };
  }

  async forgotPassword(email: string) {
    const normalized = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email: normalized } });
    if (user && !user.deletedAt) {
      const token = randomBytes(24).toString('base64url');
      this.resetTokens.set(token, { userId: user.id, expiresAt: Date.now() + 60 * 60 * 1000 });
      const frontendUrl = resolvePublicBaseUrl(this.config.get<string>('FRONTEND_URL'));
      this.logger.log(`[DEV PASSWORD RESET] ${normalized} -> ${frontendUrl}/reset-password?token=${token}`);
    }
    return { message: 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.' };
  }

  async resetPassword(token: string, newPassword: string) {
    const entry = this.resetTokens.get(token);
    if (!entry || entry.expiresAt < Date.now()) {
      throw new BadRequestException('Token không hợp lệ hoặc đã hết hạn.');
    }
    const passwordHash = await argon2.hash(newPassword);
    await this.prisma.user.update({ where: { id: entry.userId }, data: { passwordHash } });
    await this.prisma.refreshToken.updateMany({
      where: { userId: entry.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    this.resetTokens.delete(token);
    return { message: 'Đặt lại mật khẩu thành công.' };
  }

  async verifyEmail(token: string) {
    const entry = this.verifyTokens.get(token);
    if (!entry || entry.expiresAt < Date.now()) {
      throw new BadRequestException('Token xác thực không hợp lệ hoặc đã hết hạn.');
    }
    await this.prisma.user.update({
      where: { id: entry.userId },
      data: { emailVerifiedAt: new Date() },
    });
    this.verifyTokens.delete(token);
    return { verified: true };
  }
}
