import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { ChallengeMode, DifficultyLevel } from '@prisma/client';
import type { Server, Socket } from 'socket.io';
import { PrismaService } from '../../prisma/prisma.service.js';
import { parseAllowedOrigins } from '../../common/utils/date.util.js';
import {
  BOT_USER_ID,
  ChallengeService,
  type ActiveMatchState,
  type LiveRoom,
} from './challenge.service.js';
import { TIMER_GRACE_MS } from './scoring.js';

interface SocketUser {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  level: number;
  characterId: string;
}

const ALLOWED_CHARACTERS = new Set(['knight', 'mage', 'archer', 'cyber', 'alchemist', 'cat']);

@WebSocketGateway({
  namespace: '/challenge',
  cors: {
    origin: (origin: string | undefined, cb: (err: Error | null, allow?: boolean) => void) => {
      const allowed = parseAllowedOrigins(process.env.FRONTEND_URL);
      if (!origin || allowed.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
  },
})
export class ChallengeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChallengeGateway.name);

  constructor(
    private readonly challenge: ChallengeService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = (client.handshake.auth?.token as string | undefined) || '';
      if (!token) {
        client.emit('challenge:error', { code: 'UNAUTHORIZED', message: 'Missing access token.' });
        client.disconnect();
        return;
      }
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET', 'dev-access-secret'),
      });
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, displayName: true, avatarUrl: true, profile: { select: { level: true } } },
      });
      if (!user) {
        client.disconnect();
        return;
      }
      const rawChar = (client.handshake.auth?.characterId as string | undefined) || 'knight';
      const characterId = ALLOWED_CHARACTERS.has(rawChar) ? rawChar : 'knight';

      client.data.user = {
        id: user.id,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        level: user.profile?.level ?? 1,
        characterId,
      } satisfies SocketUser;

      await client.join('lobby');
      this.challenge.lobbyPlayers.set(user.id, {
        userId: user.id,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        level: user.profile?.level ?? 1,
        characterId,
        status: 'LOBBY',
        socketId: client.id,
      });
      client.emit('chat:history', { channel: 'lobby', messages: this.challenge.lobbyChat });
      this.broadcastLobbyState();
    } catch {
      client.emit('challenge:error', { code: 'UNAUTHORIZED', message: 'Invalid token.' });
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const user = client.data.user as SocketUser | undefined;
    if (!user) return;
    // Remove from queue & lobby presence
    this.removeFromQueue(user.id);
    const cur = this.challenge.lobbyPlayers.get(user.id);
    if (cur && cur.socketId === client.id) {
      this.challenge.lobbyPlayers.delete(user.id);
      this.broadcastLobbyState();
    }
  }

  private broadcastLobbyState() {
    const onlinePlayers = Array.from(this.challenge.lobbyPlayers.values()).map(
      ({ socketId: _s, ...p }) => p,
    );
    const openRooms = this.challenge.getPublicOpenRooms();
    this.server.to('lobby').emit('lobby:state', { onlinePlayers, openRooms });
  }

  @SubscribeMessage('lobby:join')
  async handleLobbyJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() body?: { characterId?: string },
  ) {
    const user = client.data.user as SocketUser | undefined;
    if (!user) return;
    if (body?.characterId && ALLOWED_CHARACTERS.has(body.characterId)) {
      user.characterId = body.characterId;
    }
    await client.join('lobby');
    this.challenge.lobbyPlayers.set(user.id, {
      userId: user.id,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      level: user.level,
      characterId: user.characterId,
      status: 'LOBBY',
      socketId: client.id,
    });
    client.emit('chat:history', { channel: 'lobby', messages: this.challenge.lobbyChat });
    this.broadcastLobbyState();
  }

  @SubscribeMessage('character:select')
  handleCharacterSelect(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { characterId: string; roomCode?: string },
  ) {
    const user = client.data.user as SocketUser | undefined;
    if (!user || !ALLOWED_CHARACTERS.has(body?.characterId)) return;
    user.characterId = body.characterId;
    const lp = this.challenge.lobbyPlayers.get(user.id);
    if (lp) lp.characterId = body.characterId;
    if (body.roomCode) {
      const room = this.challenge.getRoom(body.roomCode);
      const rp = room?.players.find((p) => p.userId === user.id);
      if (room && rp) {
        rp.characterId = body.characterId;
        this.server.to(room.roomCode).emit('room:state', this.sanitizeRoom(room));
      }
    }
    this.broadcastLobbyState();
  }

  @SubscribeMessage('chat:send')
  handleChatSend(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { channel?: string; text?: string },
  ) {
    const user = client.data.user as SocketUser | undefined;
    const cleanText = (body?.text ?? '').trim().slice(0, 240);
    if (!user || !cleanText) return;

    const channel = body?.channel && body.channel !== 'lobby' ? body.channel.toUpperCase() : 'lobby';
    const msg = this.challenge.appendChat(channel, {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      channel,
      userId: user.id,
      displayName: user.displayName,
      characterId: user.characterId,
      level: user.level,
      text: cleanText,
      createdAt: new Date().toISOString(),
    });
    this.server.to(channel).emit('chat:message', msg);
  }

  private removeFromQueue(userId: string) {
    const idx = this.challenge.queue.findIndex((q) => q.userId === userId);
    if (idx !== -1) {
      const entry = this.challenge.queue[idx];
      if (entry.botOfferTimer) clearTimeout(entry.botOfferTimer);
      this.challenge.queue.splice(idx, 1);
    }
  }

  private sanitizeRoom(room: LiveRoom) {
    return {
      ...room,
      players: room.players.map(({ socketId: _s, ...rest }) => rest),
    };
  }

  @SubscribeMessage('queue:join')
  async handleQueueJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { mode?: ChallengeMode; difficulty?: DifficultyLevel },
  ) {
    const user = client.data.user as SocketUser | undefined;
    if (!user) return;

    const mode: ChallengeMode = body?.mode ?? 'LISTENING_CHALLENGE';
    const difficulty: DifficultyLevel = body?.difficulty ?? 'EASY';
    this.removeFromQueue(user.id);

    // Try matching with another waiting player with same mode/difficulty
    const opponentIdx = this.challenge.queue.findIndex(
      (q) => q.mode === mode && q.difficulty === difficulty && q.userId !== user.id,
    );

    if (opponentIdx !== -1) {
      const opp = this.challenge.queue.splice(opponentIdx, 1)[0];
      if (opp.botOfferTimer) clearTimeout(opp.botOfferTimer);

      const room: LiveRoom = {
        id: `q-${Date.now()}`,
        roomCode: `Q${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        hostId: opp.userId,
        mode,
        difficulty,
        maxPlayers: 2,
        questionCount: difficulty === 'EASY' ? 8 : difficulty === 'MEDIUM' ? 10 : 12,
        timeLimitSeconds: difficulty === 'EASY' ? 25 : difficulty === 'MEDIUM' ? 20 : 15,
        status: 'COUNTDOWN',
        players: [
          { userId: opp.userId, displayName: opp.displayName, avatarUrl: null, level: opp.level, isReady: true, isHost: true, socketId: opp.socketId },
          { userId: user.id, displayName: user.displayName, avatarUrl: user.avatarUrl, level: user.level, isReady: true, isHost: false, socketId: client.id },
        ],
        createdAt: Date.now(),
      };
      this.challenge.rooms.set(room.roomCode, room);

      const oppSocket = this.server.sockets.sockets.get(opp.socketId);
      await oppSocket?.join(room.roomCode);
      await client.join(room.roomCode);

      const state = await this.challenge.createActiveMatch(room, false);
      this.server.to(room.roomCode).emit('match:found', {
        matchId: state.matchId,
        roomCode: room.roomCode,
        isSolo: false,
        players: this.sanitizeRoom(room).players,
      });
      this.runCountdownAndStart(state);
      return;
    }

    // No opponent yet — queue and launch LexiBot match after 8s
    const entry = {
      userId: user.id,
      displayName: user.displayName,
      level: user.level,
      socketId: client.id,
      mode,
      difficulty,
      joinedAt: Date.now(),
      botOfferTimer: undefined as ReturnType<typeof setTimeout> | undefined,
    };
    entry.botOfferTimer = setTimeout(async () => {
      const stillWaiting = this.challenge.queue.find((q) => q.userId === user.id);
      if (!stillWaiting) return;
      this.removeFromQueue(user.id);
      const room: LiveRoom = {
        id: `q-bot-${Date.now()}`,
        roomCode: `BOT${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
        hostId: user.id,
        mode,
        difficulty,
        maxPlayers: 2,
        questionCount: 6,
        timeLimitSeconds: difficulty === 'EASY' ? 25 : difficulty === 'MEDIUM' ? 20 : 15,
        status: 'COUNTDOWN',
        players: [
          { userId: user.id, displayName: user.displayName, avatarUrl: user.avatarUrl, level: user.level, isReady: true, isHost: true, socketId: client.id },
        ],
        createdAt: Date.now(),
      };
      this.challenge.rooms.set(room.roomCode, room);
      await client.join(room.roomCode);
      const state = await this.challenge.createActiveMatch(room, true);
      this.server.to(room.roomCode).emit('match:found', {
        matchId: state.matchId,
        roomCode: room.roomCode,
        isSolo: true,
        players: state.players.map(({ socketId: _s, ...p }) => p),
      });
      this.runCountdownAndStart(state);
    }, 8000);
    this.challenge.queue.push(entry);
  }

  @SubscribeMessage('queue:leave')
  handleQueueLeave(@ConnectedSocket() client: Socket) {
    const user = client.data.user as SocketUser | undefined;
    if (user) this.removeFromQueue(user.id);
  }

  @SubscribeMessage('room:create')
  async handleRoomCreate(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    body: {
      mode?: ChallengeMode;
      difficulty?: DifficultyLevel;
      questionCount?: number;
      timeLimitSeconds?: number;
      maxPlayers?: number;
    },
  ) {
    const user = client.data.user as SocketUser | undefined;
    if (!user) return;
    const room = await this.challenge.createRoom({ ...user, socketId: client.id }, body ?? {});
    await client.join(room.roomCode);
    const lp = this.challenge.lobbyPlayers.get(user.id);
    if (lp) {
      lp.status = 'IN_ROOM';
      lp.roomCode = room.roomCode;
    }
    this.server.to(room.roomCode).emit('room:state', this.sanitizeRoom(room));
    client.emit('chat:history', {
      channel: room.roomCode,
      messages: this.challenge.roomChats.get(room.roomCode) ?? [],
    });
    this.broadcastLobbyState();
  }

  @SubscribeMessage('room:join')
  async handleRoomJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { roomCode: string; characterId?: string },
  ) {
    const user = client.data.user as SocketUser | undefined;
    if (!user) return;
    if (body?.characterId && ALLOWED_CHARACTERS.has(body.characterId)) {
      user.characterId = body.characterId;
    }
    try {
      const room = this.challenge.joinRoom(body.roomCode, { ...user, socketId: client.id });
      await client.join(room.roomCode);
      const lp = this.challenge.lobbyPlayers.get(user.id);
      if (lp) {
        lp.status = 'IN_ROOM';
        lp.roomCode = room.roomCode;
        lp.characterId = user.characterId;
      }
      this.server.to(room.roomCode).emit('room:state', this.sanitizeRoom(room));
      client.emit('chat:history', {
        channel: room.roomCode,
        messages: this.challenge.roomChats.get(room.roomCode) ?? [],
      });
      this.broadcastLobbyState();
    } catch (err) {
      client.emit('challenge:error', { code: 'ROOM_ERROR', message: (err as Error).message });
    }
  }

  @SubscribeMessage('room:update')
  handleRoomUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    body: {
      roomCode: string;
      settings: Partial<Pick<LiveRoom, 'mode' | 'difficulty' | 'questionCount' | 'timeLimitSeconds' | 'maxPlayers'>>;
    },
  ) {
    const user = client.data.user as SocketUser | undefined;
    const room = this.challenge.getRoom(body.roomCode);
    if (!user || !room || room.hostId !== user.id || room.status !== 'WAITING') return;
    Object.assign(room, body.settings);
    this.server.to(room.roomCode).emit('room:state', this.sanitizeRoom(room));
  }

  @SubscribeMessage('room:ready')
  handleRoomReady(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { roomCode: string; isReady: boolean },
  ) {
    const user = client.data.user as SocketUser | undefined;
    const room = this.challenge.getRoom(body.roomCode);
    if (!user || !room) return;
    const p = room.players.find((x) => x.userId === user.id);
    if (p) p.isReady = Boolean(body.isReady);
    this.server.to(room.roomCode).emit('room:state', this.sanitizeRoom(room));
  }

  @SubscribeMessage('room:start')
  async handleRoomStart(@ConnectedSocket() client: Socket, @MessageBody() body: { roomCode: string }) {
    const user = client.data.user as SocketUser | undefined;
    const room = this.challenge.getRoom(body.roomCode);
    if (!user || !room || room.hostId !== user.id || room.status !== 'WAITING') return;

    room.status = 'COUNTDOWN';
    // Allow starting alone against LexiBot (isSolo=true, no XP)
    const state = await this.challenge.createActiveMatch(room, room.players.length < 2);
    this.server.to(room.roomCode).emit('match:found', {
      matchId: state.matchId,
      roomCode: room.roomCode,
      isSolo: state.isSolo,
      players: state.players.map(({ socketId: _s, ...p }) => p),
    });
    this.runCountdownAndStart(state);
  }

  @SubscribeMessage('answer:submit')
  handleAnswerSubmit(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { matchId: string; questionId: string; answer: string },
  ) {
    const user = client.data.user as SocketUser | undefined;
    if (!user) return;
    const state = this.challenge.matches.get(body.matchId);
    if (!state) return;

    const entry = this.challenge.recordAnswer(state, user.id, body.questionId, body.answer ?? '');
    if (!entry) return;

    client.emit('answer:ack', {
      questionId: body.questionId,
      receivedAt: new Date().toISOString(),
    });

    // Reveal early if every player (including bot) has answered
    if (state.currentAnswers.size >= state.players.length) {
      if (state.timerHandle) clearTimeout(state.timerHandle);
      void this.revealAndAdvance(state);
    }
  }

  @SubscribeMessage('rematch:request')
  async handleRematch(@ConnectedSocket() client: Socket, @MessageBody() body: { roomCode?: string }) {
    const user = client.data.user as SocketUser | undefined;
    if (!user || !body?.roomCode) return;
    const prevRoom = this.challenge.getRoom(body.roomCode);
    if (!prevRoom) return;
    prevRoom.status = 'COUNTDOWN';
    const state = await this.challenge.createActiveMatch(prevRoom, prevRoom.players.length < 2);
    this.server.to(prevRoom.roomCode).emit('match:found', {
      matchId: state.matchId,
      roomCode: prevRoom.roomCode,
      isSolo: state.isSolo,
      players: state.players.map(({ socketId: _s, ...p }) => p),
    });
    this.runCountdownAndStart(state);
  }

  private runCountdownAndStart(state: ActiveMatchState) {
    let sec = 3;
    const tick = () => {
      if (sec > 0) {
        this.server.to(state.roomCode).emit('match:countdown', { seconds: sec });
        sec -= 1;
        setTimeout(tick, 1000);
      } else {
        this.emitCurrentQuestion(state);
      }
    };
    tick();
  }

  private emitCurrentQuestion(state: ActiveMatchState) {
    const q = state.questions[state.currentIndex];
    if (!q) {
      void this.finishMatch(state);
      return;
    }

    state.currentAnswers.clear();
    state.questionShownAt = Date.now();

    const payload = this.challenge.toClientQuestion(
      q,
      state.currentIndex,
      state.questions.length,
      state.questionShownAt,
      state.timeLimitSeconds,
    );
    this.server.to(state.roomCode).emit('question:show', payload);

    // Schedule LexiBot answer if bot is in the match (60% accuracy, random delay)
    const hasBot = state.players.some((p) => p.isBot);
    if (hasBot) {
      const delayMs = 2000 + Math.floor(Math.random() * Math.min(7000, state.timeLimitSeconds * 500));
      state.botTimerHandle = setTimeout(() => {
        const correct = Math.random() < 0.6;
        const botAnswer = correct ? q.answer : 'wrong answer';
        this.challenge.recordAnswer(state, BOT_USER_ID, q.id, botAnswer);
        if (state.currentAnswers.size >= state.players.length) {
          if (state.timerHandle) clearTimeout(state.timerHandle);
          void this.revealAndAdvance(state);
        }
      }, delayMs);
    }

    state.timerHandle = setTimeout(() => {
      void this.revealAndAdvance(state);
    }, state.timeLimitSeconds * 1000 + TIMER_GRACE_MS);
  }

  private async revealAndAdvance(state: ActiveMatchState) {
    if (state.botTimerHandle) clearTimeout(state.botTimerHandle);
    const q = state.questions[state.currentIndex];
    if (!q) return;

    const playerResults = state.players.map((p) => {
      const ans = state.currentAnswers.get(p.userId);
      return {
        userId: p.userId,
        displayName: p.displayName,
        isCorrect: ans?.isCorrect ?? false,
        submittedText: ans?.submittedText ?? '',
        pointsAwarded: ans?.pointsAwarded ?? 0,
        responseMs: ans?.responseMs ?? state.timeLimitSeconds * 1000,
      };
    });

    this.server.to(state.roomCode).emit('question:reveal', {
      questionId: q.id,
      answer: q.answer,
      explanation: q.explanation,
      playerResults,
    });
    this.server.to(state.roomCode).emit('match:scoreboard', {
      rankings: this.challenge.buildScoreboard(state),
    });

    state.currentIndex += 1;
    setTimeout(() => {
      if (state.currentIndex < state.questions.length) {
        this.emitCurrentQuestion(state);
      } else {
        void this.finishMatch(state);
      }
    }, 2800);
  }

  private async finishMatch(state: ActiveMatchState) {
    try {
      const result = await this.challenge.finalizeMatch(state);
      this.server.to(state.roomCode).emit('match:end', result);
    } catch (err) {
      this.logger.error(`Failed to finalize match ${state.matchId}`, err);
    }
  }
}
