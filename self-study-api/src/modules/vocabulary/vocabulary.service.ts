import { Injectable, NotFoundException } from '@nestjs/common';
import type { ExamType, LevelType, VocabStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class VocabularyService {
  constructor(private readonly prisma: PrismaService) {}

  async listCourses(userId: string, filters: { exam?: ExamType; level?: LevelType }) {
    const courses = await this.prisma.course.findMany({
      where: {
        status: 'PUBLISHED',
        ...(filters.exam ? { exam: filters.exam } : {}),
        ...(filters.level ? { level: filters.level } : {}),
      },
      orderBy: { orderIndex: 'asc' },
      include: {
        topics: {
          where: { status: 'PUBLISHED' },
          include: {
            items: {
              where: { status: 'PUBLISHED' },
              select: { id: true },
            },
          },
        },
      },
    });

    const userVocab = await this.prisma.userVocabulary.findMany({
      where: { userId },
      select: { vocabularyId: true, status: true },
    });
    const statusMap = new Map(userVocab.map((uv) => [uv.vocabularyId, uv.status]));

    return courses.map((c) => {
      const wordIds = c.topics.flatMap((t) => t.items.map((i) => i.id));
      const totalWords = wordIds.length;
      const learnedWords = wordIds.filter((id) => {
        const s = statusMap.get(id);
        return s && s !== 'NEW';
      }).length;
      const masteredWords = wordIds.filter((id) => statusMap.get(id) === 'MASTERED').length;

      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        description: c.description,
        exam: c.exam,
        level: c.level,
        estMinutes: c.estMinutes,
        topicCount: c.topics.length,
        totalWords,
        learnedWords,
        masteredWords,
        progressPct: totalWords > 0 ? Math.round((learnedWords / totalWords) * 100) : 0,
      };
    });
  }

  async getCourseDetail(userId: string, courseId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        status: 'PUBLISHED',
        OR: [{ id: courseId }, { slug: courseId }],
      },
      include: {
        topics: {
          where: { status: 'PUBLISHED' },
          orderBy: { orderIndex: 'asc' },
          include: {
            items: {
              where: { status: 'PUBLISHED' },
              orderBy: { word: 'asc' },
            },
          },
        },
      },
    });
    if (!course) throw new NotFoundException('Course not found.');

    const wordIds = course.topics.flatMap((t) => t.items.map((i) => i.id));
    const userVocab = await this.prisma.userVocabulary.findMany({
      where: { userId, vocabularyId: { in: wordIds } },
    });
    const uvMap = new Map(userVocab.map((uv) => [uv.vocabularyId, uv]));

    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      description: course.description,
      exam: course.exam,
      level: course.level,
      estMinutes: course.estMinutes,
      topics: course.topics.map((t) => ({
        id: t.id,
        slug: t.slug,
        title: t.title,
        items: t.items.map((item) => this.formatWord(item, course.id, uvMap.get(item.id))),
      })),
    };
  }

  async searchWords(
    userId: string,
    params: {
      q?: string;
      exam?: ExamType;
      level?: LevelType;
      topicId?: string;
      skill?: string;
      status?: VocabStatus;
      saved?: boolean;
      page?: number;
      limit?: number;
    },
  ) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(100, Math.max(1, params.limit ?? 24));

    const items = await this.prisma.vocabularyItem.findMany({
      where: {
        status: 'PUBLISHED',
        ...(params.topicId ? { topicId: params.topicId } : {}),
        ...(params.level ? { level: params.level } : {}),
        ...(params.exam ? { examTags: { has: params.exam } } : {}),
        ...(params.skill ? { skillTags: { has: params.skill } } : {}),
        ...(params.q
          ? {
              OR: [
                { word: { contains: params.q, mode: 'insensitive' } },
                { meaningVi: { contains: params.q, mode: 'insensitive' } },
                { definitionEn: { contains: params.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        topic: { select: { courseId: true, title: true } },
        userVocabularies: { where: { userId } },
      },
      orderBy: { word: 'asc' },
    });

    const filtered = items.filter((item) => {
      const uv = item.userVocabularies[0];
      if (params.saved && !uv?.isSaved) return false;
      if (params.status) {
        const s = uv?.status ?? 'NEW';
        if (s !== params.status) return false;
      }
      return true;
    });

    const total = filtered.length;
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return {
      data: paged.map((item) =>
        this.formatWord(item, item.topic.courseId, item.userVocabularies[0], item.topic.title),
      ),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getWordDetail(userId: string, wordId: string) {
    const item = await this.prisma.vocabularyItem.findFirst({
      where: { id: wordId, status: 'PUBLISHED' },
      include: {
        topic: { select: { courseId: true, title: true, course: { select: { title: true, exam: true } } } },
        userVocabularies: { where: { userId } },
      },
    });
    if (!item) throw new NotFoundException('Vocabulary word not found.');

    return {
      ...this.formatWord(item, item.topic.courseId, item.userVocabularies[0], item.topic.title),
      courseTitle: item.topic.course.title,
    };
  }

  async updateWordState(
    userId: string,
    wordId: string,
    patch: { isSaved?: boolean; note?: string | null; status?: VocabStatus; markLearned?: boolean },
  ) {
    const word = await this.prisma.vocabularyItem.findUnique({ where: { id: wordId } });
    if (!word) throw new NotFoundException('Vocabulary word not found.');

    const existing = await this.prisma.userVocabulary.findUnique({
      where: { userId_vocabularyId: { userId, vocabularyId: wordId } },
    });

    let nextStatus = patch.status ?? existing?.status ?? 'NEW';
    let nextReviewAt = existing?.nextReviewAt ?? null;
    if (patch.markLearned && nextStatus === 'NEW') {
      nextStatus = 'LEARNING';
      nextReviewAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    } else if (patch.status === 'DIFFICULT') {
      nextReviewAt = new Date(); // push into due queue immediately
    }

    return this.prisma.userVocabulary.upsert({
      where: { userId_vocabularyId: { userId, vocabularyId: wordId } },
      update: {
        ...(patch.isSaved !== undefined ? { isSaved: patch.isSaved } : {}),
        ...(patch.note !== undefined ? { note: patch.note } : {}),
        status: nextStatus,
        nextReviewAt,
      },
      create: {
        userId,
        vocabularyId: wordId,
        isSaved: patch.isSaved ?? false,
        note: patch.note ?? null,
        status: nextStatus,
        nextReviewAt,
      },
    });
  }

  formatWord(
    item: {
      id: string;
      topicId: string;
      word: string;
      ipa: string;
      partOfSpeech: string;
      meaningVi: string;
      definitionEn: string;
      collocations: string[];
      wordFamily: unknown;
      synonyms: string[];
      antonyms: string[];
      examples: unknown;
      examContext: string | null;
      commonMistake: string | null;
      level: LevelType;
      examTags: ExamType[];
      skillTags: string[];
    },
    courseId: string,
    uv?: {
      status: VocabStatus;
      confidence: number;
      easeFactor: number;
      intervalDays: number;
      repetitions: number;
      lastReviewedAt: Date | null;
      nextReviewAt: Date | null;
      correctCount: number;
      wrongCount: number;
      isSaved: boolean;
      note: string | null;
    },
    topicTitle?: string,
  ) {
    return {
      id: item.id,
      courseId,
      topicId: item.topicId,
      topicTitle: topicTitle ?? null,
      word: item.word,
      ipa: item.ipa,
      partOfSpeech: item.partOfSpeech,
      meaningVi: item.meaningVi,
      definitionEn: item.definitionEn,
      collocations: item.collocations,
      wordFamily: item.wordFamily,
      synonyms: item.synonyms,
      antonyms: item.antonyms,
      examples: item.examples,
      examContext: item.examContext,
      commonMistake: item.commonMistake,
      audioUrl: null,
      level: item.level,
      examTags: item.examTags,
      skillTags: item.skillTags,
      userState: {
        vocabularyId: item.id,
        status: uv?.status ?? 'NEW',
        confidence: uv?.confidence ?? 0,
        easeFactor: uv?.easeFactor ?? 2.5,
        intervalDays: uv?.intervalDays ?? 0,
        repetitions: uv?.repetitions ?? 0,
        lastReviewedAt: uv?.lastReviewedAt?.toISOString() ?? null,
        nextReviewAt: uv?.nextReviewAt?.toISOString() ?? null,
        correctCount: uv?.correctCount ?? 0,
        wrongCount: uv?.wrongCount ?? 0,
        isSaved: uv?.isSaved ?? false,
        note: uv?.note ?? null,
      },
    };
  }
}
