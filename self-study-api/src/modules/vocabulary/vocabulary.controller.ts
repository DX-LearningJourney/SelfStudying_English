import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ExamType, LevelType, VocabStatus } from '@prisma/client';
import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { VocabularyService } from './vocabulary.service.js';

class UpdateWordStateDto {
  @IsOptional()
  @IsBoolean()
  isSaved?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;

  @IsOptional()
  @IsEnum(VocabStatus)
  status?: VocabStatus;

  @IsOptional()
  @IsBoolean()
  markLearned?: boolean;
}

@ApiTags('vocabulary')
@ApiBearerAuth()
@Controller()
export class VocabularyController {
  constructor(private readonly vocab: VocabularyService) {}

  @Get('courses')
  listCourses(
    @CurrentUser() user: AuthUser,
    @Query('exam') exam?: ExamType,
    @Query('level') level?: LevelType,
  ) {
    return this.vocab.listCourses(user.id, { exam, level });
  }

  @Get('courses/:courseId')
  getCourseDetail(@CurrentUser() user: AuthUser, @Param('courseId') courseId: string) {
    return this.vocab.getCourseDetail(user.id, courseId);
  }

  @Get('words')
  searchWords(
    @CurrentUser() user: AuthUser,
    @Query('q') q?: string,
    @Query('exam') exam?: ExamType,
    @Query('level') level?: LevelType,
    @Query('topicId') topicId?: string,
    @Query('skill') skill?: string,
    @Query('status') status?: VocabStatus,
    @Query('saved') saved?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.vocab.searchWords(user.id, {
      q,
      exam,
      level,
      topicId,
      skill,
      status,
      saved: saved === 'true',
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('words/:wordId')
  getWordDetail(@CurrentUser() user: AuthUser, @Param('wordId') wordId: string) {
    return this.vocab.getWordDetail(user.id, wordId);
  }

  @Patch('words/:wordId/state')
  updateWordState(
    @CurrentUser() user: AuthUser,
    @Param('wordId') wordId: string,
    @Body() dto: UpdateWordStateDto,
  ) {
    return this.vocab.updateWordState(user.id, wordId, dto);
  }
}
