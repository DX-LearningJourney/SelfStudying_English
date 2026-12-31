import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ContentStatus, type ExamType, type LevelType, type ChallengeMode, type DifficultyLevel } from '@prisma/client';
import { IsArray, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { Roles } from '../../common/decorators/auth.decorators.js';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { PrismaService } from '../../prisma/prisma.service.js';

class TransitionDto {
  @IsEnum(ContentStatus)
  status: ContentStatus;
}

class ImportVocabDto {
  @IsString()
  topicId: string;

  @IsArray()
  items: Array<{
    word: string;
    ipa: string;
    partOfSpeech: string;
    meaningVi: string;
    definitionEn: string;
    collocations?: string[];
    synonyms?: string[];
    examples?: Array<{ en: string; vi: string }>;
    level: LevelType;
    examTags: ExamType[];
    skillTags?: string[];
  }>;
}

class CreateCourseDto {
  @IsString() slug: string;
  @IsString() title: string;
  @IsString() description: string;
  @IsString() exam: ExamType;
  @IsString() level: LevelType;
  @IsOptional() @IsInt() estMinutes?: number;
}

class CreateTopicDto {
  @IsString() courseId: string;
  @IsString() slug: string;
  @IsString() title: string;
  @IsOptional() @IsInt() orderIndex?: number;
}

class CreateQuestionDto {
  @IsString() code: string;
  @IsString() mode: ChallengeMode;
  @IsString() difficulty: DifficultyLevel;
  @IsString() exam: ExamType;
  @IsString() level: LevelType;
  @IsString() topic: string;
  @IsString() promptText: string;
  @IsString() answer: string;
  @IsArray() acceptedAnswers: string[];
  @IsString() explanation: string;
}

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Roles('ADMIN', 'CONTENT_EDITOR')
@Controller('admin')
export class AdminCmsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('courses')
  async createCourse(@CurrentUser() actor: AuthUser, @Body() dto: CreateCourseDto) {
    const course = await this.prisma.course.create({ data: { ...dto, status: 'DRAFT' } });
    await this.prisma.auditLog.create({
      data: { actorId: actor.id, action: 'course.created', targetType: 'Course', targetId: course.id },
    });
    return course;
  }

  @Patch('courses/:id')
  updateCourse(@Param('id') id: string, @Body() body: Partial<CreateCourseDto>) {
    return this.prisma.course.update({ where: { id }, data: body });
  }

  @Delete('courses/:id')
  deleteCourse(@Param('id') id: string) {
    return this.prisma.course.delete({ where: { id } });
  }

  @Post('topics')
  createTopic(@Body() dto: CreateTopicDto) {
    return this.prisma.topic.create({ data: { ...dto, status: 'DRAFT' } });
  }

  @Delete('topics/:id')
  deleteTopic(@Param('id') id: string) {
    return this.prisma.topic.delete({ where: { id } });
  }

  @Post('questions')
  createQuestion(@Body() dto: CreateQuestionDto) {
    return this.prisma.question.create({
      data: {
        ...dto,
        promptType: 'audio',
        status: 'DRAFT',
      },
    });
  }

  @Delete('questions/:id')
  deleteQuestion(@Param('id') id: string) {
    return this.prisma.question.delete({ where: { id } });
  }

  @Post('import/vocabulary')
  async importVocabulary(@CurrentUser() actor: AuthUser, @Body() dto: ImportVocabDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('No vocabulary items provided.');
    }
    const created: string[] = [];
    const errors: Array<{ index: number; word: string; reason: string }> = [];

    for (let i = 0; i < dto.items.length; i++) {
      const it = dto.items[i];
      if (!it.word || !it.meaningVi || !it.definitionEn) {
        errors.push({ index: i, word: it.word ?? '', reason: 'Missing required fields.' });
        continue;
      }
      const dup = await this.prisma.vocabularyItem.findFirst({
        where: { topicId: dto.topicId, word: it.word },
      });
      if (dup) {
        errors.push({ index: i, word: it.word, reason: 'Duplicate word in topic.' });
        continue;
      }
      const rec = await this.prisma.vocabularyItem.create({
        data: {
          topicId: dto.topicId,
          word: it.word,
          ipa: it.ipa ?? '',
          partOfSpeech: it.partOfSpeech ?? 'noun',
          meaningVi: it.meaningVi,
          definitionEn: it.definitionEn,
          collocations: it.collocations ?? [],
          wordFamily: [],
          synonyms: it.synonyms ?? [],
          antonyms: [],
          examples: it.examples ?? [],
          level: it.level,
          examTags: it.examTags,
          skillTags: it.skillTags ?? ['VOCABULARY'],
          status: 'DRAFT',
        },
      });
      created.push(rec.id);
    }

    await this.prisma.auditLog.create({
      data: {
        actorId: actor.id,
        action: 'vocabulary.imported',
        targetType: 'Topic',
        targetId: dto.topicId,
        metadata: { createdCount: created.length, errorCount: errors.length },
      },
    });
    return { createdCount: created.length, errors };
  }

  @Post('content/:entity/:id/transition')
  async transitionStatus(
    @CurrentUser() actor: AuthUser,
    @Param('entity') entity: string,
    @Param('id') id: string,
    @Body() dto: TransitionDto,
  ) {
    let result: unknown;
    switch (entity) {
      case 'course':
        result = await this.prisma.course.update({ where: { id }, data: { status: dto.status } });
        break;
      case 'topic':
        result = await this.prisma.topic.update({ where: { id }, data: { status: dto.status } });
        break;
      case 'word':
        result = await this.prisma.vocabularyItem.update({ where: { id }, data: { status: dto.status } });
        break;
      case 'question':
        result = await this.prisma.question.update({ where: { id }, data: { status: dto.status } });
        break;
      case 'practice':
        result = await this.prisma.practiceItem.update({ where: { id }, data: { status: dto.status } });
        break;
      default:
        throw new BadRequestException(`Unknown entity type: ${entity}`);
    }
    await this.prisma.auditLog.create({
      data: {
        actorId: actor.id,
        action: `content.${dto.status.toLowerCase()}`,
        targetType: entity,
        targetId: id,
      },
    });
    return result;
  }

  @Roles('ADMIN', 'MODERATOR')
  @Get('audit-logs')
  getAuditLogs() {
    return this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  }
}
