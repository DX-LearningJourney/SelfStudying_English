import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { UsersController } from './users.controller.js';
import { ProfilesController } from './profiles.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [UsersController, ProfilesController],
})
export class UsersModule {}
