import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type Profile } from 'passport-google-oauth20';
import { resolvePublicBaseUrl } from '../../common/utils/date.util.js';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(config: ConfigService) {
    const defaultBase = resolvePublicBaseUrl(config.get<string>('FRONTEND_URL'));
    super({
      clientID: config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      clientSecret: config.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
      callbackURL:
        config.get<string>('GOOGLE_CALLBACK_URL')?.trim() ||
        `${defaultBase}/api/v1/auth/google/callback`,
      scope: ['openid', 'email', 'profile'],
    });
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): { providerId: string; email: string; displayName: string; avatarUrl: string | null } {
    const email = profile.emails?.[0]?.value ?? '';
    return {
      providerId: profile.id,
      email,
      displayName: profile.displayName || email.split('@')[0] || 'Learner',
      avatarUrl: profile.photos?.[0]?.value ?? null,
    };
  }
}
