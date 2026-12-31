import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SessionType, SrsRating } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { LearningService } from './learning.service.js';

class StartSessionDto {
  @IsOptional()
  @IsString()
  courseId?: string;

  @IsOptional()
  @IsEnum(SessionType)
  type?: SessionType;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(30)
  newCount?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(30)
  reviewCount?: number;
}

class SessionAnswerDto {
  @IsString()
  vocabularyId: string;

  @IsEnum(SrsRating)
  rating: SrsRating;

  @IsOptional()
  @IsString()
  mode?: string;

  @IsOptional()
  @IsInt()
  responseMs?: number;
}

class CompleteSessionDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  durationSeconds?: number;
}

class ReviewWordDto {
  @IsEnum(SrsRating)
  rating: SrsRating;

  @IsOptional()
  @IsString()
  mode?: string;

  @IsOptional()
  @IsInt()
  responseMs?: number;
}

@ApiTags('learning')
@ApiBearerAuth()
@Controller()
export class LearningController {
  constructor(private readonly learning: LearningService) {}

  @Post('sessions')
  startSession(@CurrentUser() user: AuthUser, @Body() dto: StartSessionDto) {
    return this.learning.startSession(user.id, dto);
  }

  @Post('sessions/:id/answer')
  answerSession(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: SessionAnswerDto,
  ) {
    return this.learning.answerSessionItem(user.id, id, dto);
  }

  @Post('sessions/:id/complete')
  completeSession(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CompleteSessionDto,
  ) {
    return this.learning.completeSession(user.id, id, dto.durationSeconds);
  }

  @Get('review/due')
  getDue(@CurrentUser() user: AuthUser, @Query('limit') limit?: string) {
    return this.learning.getDueWords(user.id, limit ? Number(limit) : 30);
  }

  @Post('review/:wordId')
  reviewWord(
    @CurrentUser() user: AuthUser,
    @Param('wordId') wordId: string,
    @Body() dto: ReviewWordDto,
  ) {
    return this.learning.reviewSingleWord(user.id, wordId, dto.rating, dto.mode, undefined, dto.responseMs);
  }
}
