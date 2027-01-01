import {
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  NotFoundException,
  Post,
  Req,
  Res,
  UseGuards,
  type ExecutionContext,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Public } from '../../common/decorators/auth.decorators.js';
import { resolvePublicBaseUrl } from '../../common/utils/date.util.js';
import { AuthService, REFRESH_COOKIE_NAME } from './auth.service.js';
import {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  SupabaseExchangeDto,
  VerifyEmailDto,
} from './dto/auth.dto.js';

@Injectable()
class GoogleAuthGuard extends AuthGuard('google') {
  constructor(private readonly auth: AuthService) {
    super();
  }
  canActivate(context: ExecutionContext) {
    if (!this.auth.isDirectGoogleEnabled()) {
      throw new NotFoundException('Google OAuth trực tiếp chưa được cấu hình.');
    }
    return super.canActivate(context);
  }
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Get('config')
  getConfig() {
    return this.auth.getAuthConfig();
  }

  @Public()
  @HttpCode(200)
  @Post('supabase/exchange')
  async supabaseExchange(
    @Body() dto: SupabaseExchangeDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.exchangeSupabaseAccessToken(dto.accessToken, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, this.auth.getRefreshCookieOptions());
    return { accessToken: result.accessToken, user: result.user };
  }

  @Public()
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @Post('register')
  async register(@Body() dto: RegisterDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.register(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, this.auth.getRefreshCookieOptions());
    return { accessToken: result.accessToken, user: result.user };
  }

  @Public()
  @HttpCode(200)
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @Post('login')
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.login(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, this.auth.getRefreshCookieOptions());
    return { accessToken: result.accessToken, user: result.user };
  }

  @Public()
  @Get('google')
  @UseGuards(GoogleAuthGuard)
  googleAuth() {
    return;
  }

  @Public()
  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    const profile = req.user as {
      providerId: string;
      email: string;
      displayName: string;
      avatarUrl: string | null;
    };
    const result = await this.auth.handleGoogleUser(profile, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, this.auth.getRefreshCookieOptions());
    const rawFrontend = this.config.get<string>('FRONTEND_URL');
    const redirectTarget = rawFrontend
      ? `${resolvePublicBaseUrl(rawFrontend)}/auth/callback`
      : '/auth/callback';
    return res.redirect(redirectTarget);
  }

  @Public()
  @HttpCode(200)
  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const raw = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const result = await this.auth.refresh(raw, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, this.auth.getRefreshCookieOptions());
    return { accessToken: result.accessToken, user: result.user };
  }

  @HttpCode(200)
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const raw = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await this.auth.logout(raw);
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
    return { loggedOut: true };
  }

  @Public()
  @HttpCode(200)
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto.email);
  }

  @Public()
  @HttpCode(200)
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto.token, dto.newPassword);
  }

  @Public()
  @HttpCode(200)
  @Post('verify-email')
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.auth.verifyEmail(dto.token);
  }
}
