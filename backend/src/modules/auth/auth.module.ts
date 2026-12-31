import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './jwt.strategy.js';
import { GoogleStrategy } from './google.strategy.js';

const googleStrategyProvider = {
  provide: 'GOOGLE_STRATEGY_OPTIONAL',
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const id = config.get<string>('GOOGLE_CLIENT_ID')?.trim();
    const secret = config.get<string>('GOOGLE_CLIENT_SECRET')?.trim();
    if (!id || !secret) return null;
    return new GoogleStrategy(config);
  },
};

@Module({
  imports: [PassportModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, googleStrategyProvider],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
