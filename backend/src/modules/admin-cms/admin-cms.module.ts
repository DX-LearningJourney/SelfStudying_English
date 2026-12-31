import { Module } from '@nestjs/common';
import { AdminCmsController } from './admin-cms.controller.js';

@Module({
  controllers: [AdminCmsController],
})
export class AdminCmsModule {}
