import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ChallengeController } from './challenge.controller.js';
import { ChallengeGateway } from './challenge.gateway.js';
import { ChallengeService } from './challenge.service.js';

@Module({
  imports: [AuthModule],
  controllers: [ChallengeController],
  providers: [ChallengeService, ChallengeGateway],
  exports: [ChallengeService],
})
export class ChallengeModule {}
