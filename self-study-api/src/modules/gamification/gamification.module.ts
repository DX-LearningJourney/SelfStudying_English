import { Global, Module } from '@nestjs/common';
import { GamificationService } from './gamification.service.js';
import { DashboardController } from './dashboard.controller.js';

@Global()
@Module({
  controllers: [DashboardController],
  providers: [GamificationService],
  exports: [GamificationService],
})
export class GamificationModule {}
