import { Body, Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ChallengeMode, DifficultyLevel } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ChallengeService } from './challenge.service.js';

class CreateRoomDto {
  @IsOptional()
  @IsEnum(ChallengeMode)
  mode?: ChallengeMode;

  @IsOptional()
  @IsEnum(DifficultyLevel)
  difficulty?: DifficultyLevel;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(15)
  questionCount?: number;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(30)
  timeLimitSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(4)
  maxPlayers?: number;
}

@ApiTags('challenge')
@ApiBearerAuth()
@Controller('challenge')
export class ChallengeController {
  constructor(
    private readonly challenge: ChallengeService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('rooms')
  async createRoom(@CurrentUser() user: AuthUser, @Body() dto: CreateRoomDto) {
    const profile = await this.prisma.userProfile.findUnique({ where: { userId: user.id } });
    const room = await this.challenge.createRoom(
      { id: user.id, displayName: user.displayName, level: profile?.level ?? 1 },
      dto,
    );
    return {
      ...room,
      players: room.players.map(({ socketId: _s, ...p }) => p),
    };
  }

  @Post('rooms/:code/join')
  async joinRoom(@CurrentUser() user: AuthUser, @Param('code') code: string) {
    const profile = await this.prisma.userProfile.findUnique({ where: { userId: user.id } });
    const room = this.challenge.joinRoom(code, {
      id: user.id,
      displayName: user.displayName,
      level: profile?.level ?? 1,
    });
    return {
      ...room,
      players: room.players.map(({ socketId: _s, ...p }) => p),
    };
  }

  @Post('rooms/:code/leave')
  leaveRoom(@CurrentUser() user: AuthUser, @Param('code') code: string) {
    const room = this.challenge.leaveRoom(code, user.id);
    return { left: true, roomCode: code.toUpperCase(), active: Boolean(room) };
  }

  @Get('rooms/:code')
  getRoom(@Param('code') code: string) {
    const room = this.challenge.getRoom(code);
    if (!room) throw new NotFoundException('Phòng không tồn tại hoặc đã đóng.');
    return {
      ...room,
      players: room.players.map(({ socketId: _s, ...p }) => p),
    };
  }

  @Get('matches')
  getHistory(@CurrentUser() user: AuthUser) {
    return this.challenge.getMatchHistory(user.id);
  }

  @Get('matches/:id')
  getMatch(@Param('id') id: string) {
    return this.challenge.getMatchDetail(id);
  }
}
