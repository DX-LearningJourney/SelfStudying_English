import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import type { ChallengeMode, DifficultyLevel, Question } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { GamificationService } from '../gamification/gamification.service.js';
import {
  CHALLENGE_CONFIG,
  calculateQuestionScore,
  isAcceptedAnswer,
  shouldFlagAnswers,
} from './scoring.js';

export const BOT_USER_ID = 'lexibot-system';

export interface LiveRoomPlayer {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  level: number;
  isReady: boolean;
  isHost: boolean;
  isBot?: boolean;
  socketId?: string;
}

export interface LiveRoom {
  id: string;
  roomCode: string;
  hostId: string;
  mode: ChallengeMode;
  difficulty: DifficultyLevel;
  maxPlayers: number;
  questionCount: number;
  timeLimitSeconds: number;
  status: 'WAITING' | 'COUNTDOWN' | 'IN_PROGRESS' | 'FINISHED';
  players: LiveRoomPlayer[];
  createdAt: number;
}

export interface ActiveMatchState {
  matchId: string;
  roomCode: string;
  mode: ChallengeMode;
  difficulty: DifficultyLevel;
  isSolo: boolean;
  questions: Question[];
  currentIndex: number;
  questionShownAt: number;
  timeLimitSeconds: number;
  players: LiveRoomPlayer[];
  scores: Map<string, { score: number; correctCount: number; totalResponseMs: number; answerCount: number }>;
  currentAnswers: Map<string, { submittedText: string; isCorrect: boolean; responseMs: number; pointsAwarded: number }>;
  allAnswers: Array<{
    userId: string;
    questionId: string;
    submittedText: string;
    isCorrect: boolean;
    responseMs: number;
    pointsAwarded: number;
  }>;
  timerHandle?: ReturnType<typeof setTimeout>;
  botTimerHandle?: ReturnType<typeof setTimeout>;
}

@Injectable()
export class ChallengeService {
  private readonly logger = new Logger(ChallengeService.name);
  readonly rooms = new Map<string, LiveRoom>();
  readonly matches = new Map<string, ActiveMatchState>();
  readonly queue: Array<{
    userId: string;
    displayName: string;
    level: number;
    socketId: string;
    mode: ChallengeMode;
    difficulty: DifficultyLevel;
    joinedAt: number;
    botOfferTimer?: ReturnType<typeof setTimeout>;
  }> = [];

  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  private genRoomCode(): string {
    return randomBytes(3).toString('hex').toUpperCase();
  }

  async createRoom(
    host: { id: string; displayName: string; level: number; avatarUrl?: string | null; socketId?: string },
    opts: {
      mode?: ChallengeMode;
      difficulty?: DifficultyLevel;
      questionCount?: number;
      timeLimitSeconds?: number;
      maxPlayers?: number;
    },
  ): Promise<LiveRoom> {
    const difficulty: DifficultyLevel = opts.difficulty ?? 'EASY';
    const mode: ChallengeMode = opts.mode ?? 'LISTENING_CHALLENGE';
    const cfg = CHALLENGE_CONFIG[difficulty];
    const roomCode = this.genRoomCode();
    const questionCount = Math.min(15, Math.max(5, opts.questionCount ?? cfg.defaultQuestions));
    const timeLimitSeconds = [10, 15, 20, 25, 30].includes(opts.timeLimitSeconds ?? 0)
      ? opts.timeLimitSeconds!
      : cfg.defaultTimeLimit;
    const maxPlayers = Math.min(4, Math.max(2, opts.maxPlayers ?? 4));

    const dbRoom = await this.prisma.challengeRoom.create({
      data: {
        roomCode,
        hostId: host.id,
        mode,
        difficulty,
        maxPlayers,
        questionCount,
        timeLimitSeconds,
        status: 'WAITING',
        expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
      },
    });

    const room: LiveRoom = {
      id: dbRoom.id,
      roomCode,
      hostId: host.id,
      mode,
      difficulty,
      maxPlayers,
      questionCount,
      timeLimitSeconds,
      status: 'WAITING',
      players: [
        {
          userId: host.id,
          displayName: host.displayName,
          avatarUrl: host.avatarUrl ?? null,
          level: host.level,
          isReady: true,
          isHost: true,
          socketId: host.socketId,
        },
      ],
      createdAt: Date.now(),
    };
    this.rooms.set(roomCode, room);
    return room;
  }

  getRoom(roomCode: string): LiveRoom | undefined {
    return this.rooms.get(roomCode.toUpperCase());
  }

  joinRoom(
    roomCode: string,
    player: { id: string; displayName: string; level: number; avatarUrl?: string | null; socketId?: string },
  ): LiveRoom {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) throw new NotFoundException('Phòng không tồn tại hoặc đã đóng.');
    const existing = room.players.find((p) => p.userId === player.id);
    if (existing) {
      existing.socketId = player.socketId ?? existing.socketId;
      return room;
    }
    if (room.status !== 'WAITING') {
      throw new BadRequestException('Trận đấu đã bắt đầu.');
    }
    if (room.players.length >= room.maxPlayers) {
      throw new BadRequestException('Phòng đã đầy.');
    }
    room.players.push({
      userId: player.id,
      displayName: player.displayName,
      avatarUrl: player.avatarUrl ?? null,
      level: player.level,
      isReady: false,
      isHost: false,
      socketId: player.socketId,
    });
    return room;
  }

  leaveRoom(roomCode: string, userId: string): LiveRoom | null {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return null;
    room.players = room.players.filter((p) => p.userId !== userId && !p.isBot);
    if (room.players.length === 0) {
      this.rooms.delete(room.roomCode);
      return null;
    }
    if (room.hostId === userId) {
      room.hostId = room.players[0].userId;
      room.players[0].isHost = true;
      room.players[0].isReady = true;
    }
    return room;
  }

  async pickQuestions(mode: ChallengeMode, difficulty: DifficultyLevel, count: number): Promise<Question[]> {
    const pool = await this.prisma.question.findMany({
      where: { mode, difficulty, status: 'PUBLISHED' },
    });
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, shuffled.length));
  }

  toClientQuestion(q: Question, index: number, total: number, serverStartedAt: number, timeLimitSeconds: number) {
    // STRICT: NEVER include answer or acceptedAnswers here
    const wordTag = q.tags.find((t) => t.startsWith('word:'));
    return {
      questionId: q.id,
      index,
      total,
      mode: q.mode,
      exam: q.exam,
      level: q.level,
      topic: q.topic,
      promptType: q.promptType,
      promptAsset: null,
      promptText: q.promptText, // used by client Web Speech API TTS
      options: q.mode === 'LISTENING_CHALLENGE' ? (q.optionsJson as string[] | null) ?? undefined : undefined,
      hint: q.hint,
      timeLimitSeconds,
      basePoints: q.basePoints,
      serverStartedAt: new Date(serverStartedAt).toISOString(),
      wordId: wordTag ? wordTag.slice(5) : null,
    };
  }

  async createActiveMatch(room: LiveRoom, addBotIfSolo: boolean): Promise<ActiveMatchState> {
    let players = [...room.players.filter((p) => !p.isBot)];
    let isSolo = false;

    if (players.length < 2 && addBotIfSolo) {
      isSolo = true;
      players.push({
        userId: BOT_USER_ID,
        displayName: 'LexiBot',
        avatarUrl: null,
        level: players[0]?.level ?? 3,
        isReady: true,
        isHost: false,
        isBot: true,
      });
    }

    const questions = await this.pickQuestions(room.mode, room.difficulty, room.questionCount);
    if (questions.length === 0) {
      throw new BadRequestException('Không đủ câu hỏi cho chế độ này.');
    }

    const dbMatch = await this.prisma.challengeMatch.create({
      data: {
        roomId: room.id.startsWith('q-') ? null : room.id,
        mode: room.mode,
        difficulty: room.difficulty,
        questionIds: questions.map((q) => q.id),
        isSolo,
      },
    });

    const scores = new Map<
      string,
      { score: number; correctCount: number; totalResponseMs: number; answerCount: number }
    >();
    for (const p of players) {
      scores.set(p.userId, { score: 0, correctCount: 0, totalResponseMs: 0, answerCount: 0 });
    }

    const state: ActiveMatchState = {
      matchId: dbMatch.id,
      roomCode: room.roomCode,
      mode: room.mode,
      difficulty: room.difficulty,
      isSolo,
      questions,
      currentIndex: 0,
      questionShownAt: Date.now(),
      timeLimitSeconds: room.timeLimitSeconds,
      players,
      scores,
      currentAnswers: new Map(),
      allAnswers: [],
    };
    this.matches.set(dbMatch.id, state);
    return state;
  }

  recordAnswer(state: ActiveMatchState, userId: string, questionId: string, submittedText: string) {
    const q = state.questions[state.currentIndex];
    if (!q || q.id !== questionId) return null;
    if (state.currentAnswers.has(userId)) return null; // block duplicate submit

    const responseMs = Math.max(0, Date.now() - state.questionShownAt);
    const isCorrect =
      q.mode === 'LISTENING_CHALLENGE'
        ? submittedText.trim().toLowerCase() === q.answer.trim().toLowerCase()
        : isAcceptedAnswer(submittedText, q.answer, q.acceptedAnswers);

    const { points } = calculateQuestionScore({
      isCorrect,
      difficulty: state.difficulty,
      responseMs,
      timeLimitSeconds: state.timeLimitSeconds,
      basePointsOverride: q.basePoints,
    });

    const entry = { submittedText, isCorrect, responseMs, pointsAwarded: points };
    state.currentAnswers.set(userId, entry);
    state.allAnswers.push({ userId, questionId, ...entry });

    const s = state.scores.get(userId);
    if (s) {
      s.score += points;
      if (isCorrect) s.correctCount += 1;
      s.totalResponseMs += responseMs;
      s.answerCount += 1;
    }

    return entry;
  }

  buildScoreboard(state: ActiveMatchState) {
    return state.players
      .map((p) => {
        const s = state.scores.get(p.userId) ?? { score: 0, correctCount: 0, totalResponseMs: 0, answerCount: 0 };
        return {
          userId: p.userId,
          displayName: p.displayName,
          avatarUrl: p.avatarUrl,
          isBot: Boolean(p.isBot),
          score: s.score,
          correctCount: s.correctCount,
          avgResponseMs: s.answerCount > 0 ? Math.round(s.totalResponseMs / s.answerCount) : 0,
        };
      })
      .sort((a, b) => b.score - a.score || a.avgResponseMs - b.avgResponseMs)
      .map((row, idx) => ({ ...row, rank: idx + 1 }));
  }

  async finalizeMatch(state: ActiveMatchState) {
    if (state.timerHandle) clearTimeout(state.timerHandle);
    if (state.botTimerHandle) clearTimeout(state.botTimerHandle);

    const rankings = this.buildScoreboard(state);
    const humanPlayers = rankings.filter((r) => !r.isBot);

    let isFlagged = false;
    let flagReason: string | null = null;
    for (const hp of humanPlayers) {
      const pAns = state.allAnswers.filter((a) => a.userId === hp.userId);
      if (shouldFlagAnswers(pAns)) {
        isFlagged = true;
        flagReason = `Suspicious ultra-fast correct answers by user ${hp.userId}`;
        await this.prisma.auditLog.create({
          data: {
            actorId: hp.userId,
            action: 'challenge.flagged',
            targetType: 'ChallengeMatch',
            targetId: state.matchId,
            metadata: { reason: flagReason },
          },
        });
      }
    }

    // Persist MatchPlayer & MatchAnswer for real users only
    const resultPlayers = [];
    for (const r of rankings) {
      let xpEarned = 0;
      if (!r.isBot && !state.isSolo && !isFlagged && r.rank === 1 && humanPlayers.length >= 2) {
        const xpRes = await this.gamification.awardXp({
          userId: r.userId,
          sourceType: 'CHALLENGE_WIN',
          amount: 10,
          idempotencyKey: `challenge_win:${state.matchId}:${r.userId}`,
          sourceId: state.matchId,
          note: 'Thắng trận Thách đấu',
        });
        xpEarned = xpRes.awarded;
      }

      if (!r.isBot) {
        await this.prisma.matchPlayer.upsert({
          where: { matchId_userId: { matchId: state.matchId, userId: r.userId } },
          update: {
            score: r.score,
            correctCount: r.correctCount,
            avgResponseMs: r.avgResponseMs,
            rank: r.rank,
            xpEarned,
          },
          create: {
            matchId: state.matchId,
            userId: r.userId,
            score: r.score,
            correctCount: r.correctCount,
            avgResponseMs: r.avgResponseMs,
            rank: r.rank,
            xpEarned,
          },
        });

        await this.gamification.recordActiveLearning({
          userId: r.userId,
          learningMinutes: Math.max(1, Math.round((state.questions.length * 15) / 60)),
        });
      }

      resultPlayers.push({ ...r, xpEarned });
    }

    const humanAnswers = state.allAnswers.filter((a) => a.userId !== BOT_USER_ID);
    if (humanAnswers.length > 0) {
      await this.prisma.matchAnswer.createMany({
        data: humanAnswers.map((a) => ({ matchId: state.matchId, ...a })),
        skipDuplicates: true,
      });
    }

    await this.prisma.challengeMatch.update({
      where: { id: state.matchId },
      data: { endedAt: new Date(), isFlagged, flagReason },
    });

    const room = this.rooms.get(state.roomCode);
    if (room) {
      room.status = 'FINISHED';
      if (!room.id.startsWith('q-')) {
        await this.prisma.challengeRoom
          .update({ where: { id: room.id }, data: { status: 'FINISHED' } })
          .catch(() => {});
      }
    }

    this.matches.delete(state.matchId);
    this.logger.log(`Match ${state.matchId} finished (solo=${state.isSolo}, flagged=${isFlagged})`);

    const review = state.questions.map((q) => {
      const wordTag = q.tags.find((t) => t.startsWith('word:'));
      return {
        questionId: q.id,
        promptText: q.promptText,
        answer: q.answer,
        explanation: q.explanation,
        wordId: wordTag ? wordTag.slice(5) : null,
      };
    });

    return {
      id: state.matchId,
      roomCode: state.roomCode,
      mode: state.mode,
      difficulty: state.difficulty,
      isSolo: state.isSolo,
      isFlagged,
      endedAt: new Date().toISOString(),
      players: resultPlayers,
      review,
    };
  }

  async getMatchHistory(userId: string) {
    const rows = await this.prisma.matchPlayer.findMany({
      where: { userId },
      include: {
        match: {
          include: {
            players: { include: { user: { select: { id: true, displayName: true, avatarUrl: true } } } },
          },
        },
      },
      orderBy: { match: { startedAt: 'desc' } },
      take: 20,
    });
    return rows.map((r) => ({
      id: r.match.id,
      mode: r.match.mode,
      difficulty: r.match.difficulty,
      isSolo: r.match.isSolo,
      isFlagged: r.match.isFlagged,
      startedAt: r.match.startedAt.toISOString(),
      endedAt: r.match.endedAt?.toISOString() ?? null,
      myRank: r.rank,
      myScore: r.score,
      myCorrect: r.correctCount,
      xpEarned: r.xpEarned,
      players: r.match.players.map((p) => ({
        userId: p.userId,
        displayName: p.user.displayName,
        score: p.score,
        rank: p.rank,
      })),
    }));
  }

  async getMatchDetail(matchId: string) {
    const match = await this.prisma.challengeMatch.findUnique({
      where: { id: matchId },
      include: {
        players: { include: { user: { select: { id: true, displayName: true, avatarUrl: true } } } },
        answers: { include: { question: true } },
      },
    });
    if (!match) throw new NotFoundException('Match not found.');
    const questions = await this.prisma.question.findMany({ where: { id: { in: match.questionIds } } });
    return {
      id: match.id,
      mode: match.mode,
      difficulty: match.difficulty,
      isSolo: match.isSolo,
      isFlagged: match.isFlagged,
      startedAt: match.startedAt.toISOString(),
      endedAt: match.endedAt?.toISOString() ?? null,
      players: match.players.map((p) => ({
        userId: p.userId,
        displayName: p.user.displayName,
        avatarUrl: p.user.avatarUrl,
        score: p.score,
        correctCount: p.correctCount,
        avgResponseMs: p.avgResponseMs,
        rank: p.rank,
        xpEarned: p.xpEarned,
      })),
      review: questions.map((q) => {
        const wordTag = q.tags.find((t) => t.startsWith('word:'));
        return {
          questionId: q.id,
          promptText: q.promptText,
          answer: q.answer,
          explanation: q.explanation,
          wordId: wordTag ? wordTag.slice(5) : null,
        };
      }),
    };
  }

  cleanupStaleRooms() {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000;
    for (const [code, room] of this.rooms.entries()) {
      if (room.createdAt < cutoff || room.status === 'FINISHED') {
        this.rooms.delete(code);
      }
    }
  }
}
