import { BadRequestException, Controller, Get, NotFoundException, Param, Post, Body, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { ExamType, LevelType, PracticeType } from '@prisma/client';
import { IsInt, IsObject, IsOptional, IsString, Min } from 'class-validator';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { GamificationService } from '../gamification/gamification.service.js';
import { normalizeAnswer } from '../challenge/scoring.js';

interface RawQuestion {
  id: string;
  kind: 'mcq' | 'tfng' | 'gap';
  prompt: string;
  options?: string[];
  answer: string;
  explanation: string;
}

class SubmitPracticeDto {
  @IsObject()
  answers: Record<string, string>;

  @IsOptional()
  @IsInt()
  @Min(0)
  durationSeconds?: number;
}

class SubmitWritingDto {
  @IsString()
  text: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  durationSeconds?: number;
}

@ApiTags('practice')
@ApiBearerAuth()
@Controller('practice')
export class PracticeController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  @Get()
  async list(
    @CurrentUser() user: AuthUser,
    @Query('type') type?: PracticeType,
    @Query('exam') exam?: ExamType,
    @Query('level') level?: LevelType,
    @Query('topic') topic?: string,
  ) {
    const [items, attempts] = await Promise.all([
      this.prisma.practiceItem.findMany({
        where: {
          status: 'PUBLISHED',
          ...(type ? { type } : {}),
          ...(exam ? { exam } : {}),
          ...(level ? { level } : {}),
          ...(topic ? { topic: { contains: topic, mode: 'insensitive' } } : {}),
        },
        orderBy: [{ type: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.practiceAttempt.findMany({
        where: { userId: user.id, submittedAt: { not: null } },
        orderBy: { submittedAt: 'desc' },
      }),
    ]);

    const bestMap = new Map<string, { score: number | null; maxScore: number | null; completedAt: string }>();
    for (const a of attempts) {
      if (!bestMap.has(a.practiceItemId)) {
        bestMap.set(a.practiceItemId, {
          score: a.score,
          maxScore: a.maxScore,
          completedAt: a.submittedAt!.toISOString(),
        });
      }
    }

    return items.map((item) => {
      const qs = (item.questionsJson as unknown as RawQuestion[]) ?? [];
      return {
        id: item.id,
        type: item.type,
        exam: item.exam,
        level: item.level,
        topic: item.topic,
        title: item.title,
        durationMinutes: item.durationMinutes,
        questionCount: qs.length,
        lastAttempt: bestMap.get(item.id) ?? null,
      };
    });
  }

  @Get(':id')
  async getDetail(@Param('id') id: string) {
    const item = await this.prisma.practiceItem.findFirst({ where: { id, status: 'PUBLISHED' } });
    if (!item) throw new NotFoundException('Practice item not found.');

    const rawQuestions = (item.questionsJson as unknown as RawQuestion[]) ?? [];
    const safeQuestions = rawQuestions.map(({ id: qid, kind, prompt, options }) => ({
      id: qid,
      kind,
      prompt,
      ...(options ? { options } : {}),
    }));

    const content = item.contentJson as Record<string, unknown>;
    // Listening: keep transcript locked before submit, expose ttsScript strictly for audio playback UI
    const safeContent =
      item.type === 'LISTENING'
        ? {
            maxReplays: content.maxReplays ?? 3,
            audioScriptForTts: content.script, // consumed strictly by Web Speech API player
            transcriptLocked: true,
          }
        : content;

    return {
      id: item.id,
      type: item.type,
      exam: item.exam,
      level: item.level,
      topic: item.topic,
      title: item.title,
      durationMinutes: item.durationMinutes,
      content: safeContent,
      questions: safeQuestions,
    };
  }

  @Post(':id/submit')
  async submitObjective(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: SubmitPracticeDto,
  ) {
    const item = await this.prisma.practiceItem.findFirst({ where: { id, status: 'PUBLISHED' } });
    if (!item) throw new NotFoundException('Practice item not found.');
    if (item.type === 'WRITING') {
      throw new BadRequestException('Use POST /practice/writing/:id/submit for writing items.');
    }

    const questions = (item.questionsJson as unknown as RawQuestion[]) ?? [];
    let correct = 0;
    const results = questions.map((q) => {
      const userAns = dto.answers?.[q.id] ?? '';
      const isCorrect = normalizeAnswer(userAns) === normalizeAnswer(q.answer);
      if (isCorrect) correct += 1;
      return {
        id: q.id,
        userAnswer: userAns,
        correctAnswer: q.answer,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const maxScore = questions.length;
    const baseXp = Math.min(25, Math.max(10, item.durationMinutes * 2));
    const sourceType = item.type === 'READING' ? 'PRACTICE_READING' : 'PRACTICE_LISTENING';

    const xpRes = await this.gamification.awardXp({
      userId: user.id,
      sourceType,
      amount: baseXp,
      idempotencyKey: `practice:${user.id}:${id}:${new Date().toISOString().slice(0, 10)}`,
      sourceId: id,
      note: `Hoàn thành bài ${item.type}`,
    });

    const attempt = await this.prisma.practiceAttempt.create({
      data: {
        userId: user.id,
        practiceItemId: id,
        answersJson: dto.answers as never,
        score: correct,
        maxScore,
        durationSeconds: dto.durationSeconds ?? 180,
        xpEarned: xpRes.awarded,
        submittedAt: new Date(),
      },
    });

    await this.gamification.recordActiveLearning({
      userId: user.id,
      learningMinutes: Math.max(2, Math.round((dto.durationSeconds ?? 180) / 60)),
    });

    const content = item.contentJson as Record<string, unknown>;
    return {
      attemptId: attempt.id,
      score: correct,
      maxScore,
      accuracy: maxScore > 0 ? Math.round((correct / maxScore) * 100) : 0,
      xpEarned: xpRes.awarded,
      results,
      ...(item.type === 'LISTENING' ? { transcript: content.script } : {}),
    };
  }

  @Post('writing/:id/submit')
  async submitWriting(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: SubmitWritingDto,
  ) {
    const item = await this.prisma.practiceItem.findFirst({
      where: { id, type: 'WRITING', status: 'PUBLISHED' },
    });
    if (!item) throw new NotFoundException('Writing prompt not found.');

    const content = item.contentJson as { minWords?: number; rubric?: string[] };
    const minWords = content.minWords ?? 60;
    const words = dto.text
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const wordCount = words.length;

    if (wordCount < minWords) {
      throw new BadRequestException(`Bài viết cần tối thiểu ${minWords} từ (hiện tại: ${wordCount} từ).`);
    }

    const xpRes = await this.gamification.awardXp({
      userId: user.id,
      sourceType: 'PRACTICE_WRITING',
      amount: 15,
      idempotencyKey: `writing:${user.id}:${id}:${new Date().toISOString().slice(0, 10)}`,
      sourceId: id,
      note: 'Nộp bài luyện Writing',
    });

    const attempt = await this.prisma.practiceAttempt.create({
      data: {
        userId: user.id,
        practiceItemId: id,
        answersJson: {},
        writingText: dto.text.trim(),
        wordCount,
        score: null, // No fake AI score in MVP
        maxScore: null,
        durationSeconds: dto.durationSeconds ?? 600,
        xpEarned: xpRes.awarded,
        submittedAt: new Date(),
      },
    });

    await this.gamification.recordActiveLearning({
      userId: user.id,
      learningMinutes: Math.max(5, Math.round((dto.durationSeconds ?? 600) / 60)),
    });

    return {
      attemptId: attempt.id,
      wordCount,
      xpEarned: xpRes.awarded,
      message: 'Bài viết đã được lưu. Chấm điểm AI sẽ có ở phiên bản tiếp theo — vui lòng dùng bảng Tự đánh giá (Demo).',
      rubric: content.rubric ?? [],
    };
  }
}
