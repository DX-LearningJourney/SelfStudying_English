import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Headphones,
  Keyboard,
  MessageSquare,
  Play,
  Radio,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api/endpoints';
import { ApiError } from '../lib/api/client';
import { queryKeys } from '../lib/api/queryKeys';
import { getChallengeSocket } from '../lib/socket';
import { useSpeech } from '../hooks/useSpeech';
import { useAuthStore } from '../stores/useAuthStore';
import {
  useChallengeStore,
  type PixelCharacterId,
  type RevealPayload,
  type ScoreboardRow,
} from '../stores/useChallengeStore';
import { useUiStore } from '../stores/useUiStore';
import type {
  ChallengeChatMessage,
  ChallengeLobbyPlayer,
  ChallengeMatchResult,
  ChallengeMode,
  ChallengeOpenRoom,
  ChallengeRoom,
  ClientChallengeQuestion,
  DifficultyLevel,
} from '../types/entities';
import { FocusLayout } from '../components/layout/FocusLayout';
import { EmptyState } from '../components/shared/SharedComponents';
import { PixelSprite } from '../components/challenge/PixelCharacters';
import { getPixelCharacter, PIXEL_CHARACTERS } from '../components/challenge/pixelCharacterData';
import { Badge, Button, Input, Tabs } from '../components/ui/primitives';
import { cn } from '../lib/cn';

const DIFFICULTY_INFO: Array<{
  value: DifficultyLevel;
  label: string;
  tier: string;
  desc: string;
  time: string;
  pts: string;
  bonus: string;
  count: string;
  accent: string;
}> = [
  {
    value: 'EASY',
    label: 'EASY',
    tier: '★☆☆ Tân Thủ',
    desc: 'Từ đơn / cụm ngắn',
    time: '25s',
    pts: '100',
    bonus: '+20',
    count: '8 câu',
    accent: 'text-emerald-400',
  },
  {
    value: 'MEDIUM',
    label: 'MEDIUM',
    tier: '★★☆ Chiến Binh',
    desc: 'Cụm từ / câu ngắn',
    time: '20s',
    pts: '150',
    bonus: '+30',
    count: '10 câu',
    accent: 'text-amber-400',
  },
  {
    value: 'HARD',
    label: 'HARD',
    tier: '★★★ Huyền Thoại',
    desc: 'Câu dài / phản xạ nhanh',
    time: '15s',
    pts: '200',
    bonus: '+40',
    count: '12 câu',
    accent: 'text-rose-400',
  },
];

const QUICK_EMOTES = ['⚔️ Thách đấu nào!', '👋 Xin chào!', '🔥 Sẵn sàng!', '👏 GG!'];
let localChatSeq = 0;

function useChallengeSocketListeners() {
  const navigate = useNavigate();
  const pushToast = useUiStore((s) => s.pushToast);

  useEffect(() => {
    const socket = getChallengeSocket();

    const onConnect = () => {
      useChallengeStore.getState().setSocketConnected(true);
      socket.emit('lobby:join', {
        characterId: useChallengeStore.getState().selectedCharacter,
      });
    };
    const onDisconnect = () => {
      useChallengeStore.getState().setSocketConnected(false);
    };
    const onLobbyState = (payload: {
      onlinePlayers: ChallengeLobbyPlayer[];
      openRooms: ChallengeOpenRoom[];
    }) => {
      useChallengeStore.getState().setLobbyState(payload);
    };
    const onChatHistory = (payload: { channel: string; messages: ChallengeChatMessage[] }) => {
      useChallengeStore.getState().setChatHistory(payload.channel, payload.messages);
    };
    const onChatMessage = (msg: ChallengeChatMessage) => {
      useChallengeStore.getState().pushChatMessage(msg);
    };
    const onRoomState = (room: ChallengeRoom) => {
      useChallengeStore.getState().setRoom(room);
    };
    const onMatchFound = (payload: { matchId: string; roomCode: string; isSolo: boolean }) => {
      useChallengeStore.getState().setMatchFound(payload);
      navigate(`/app/challenge/match/${payload.matchId}`);
    };
    const onCountdown = (payload: { seconds: number }) => {
      useChallengeStore.getState().setCountdown(payload.seconds);
    };
    const onQuestion = (q: ClientChallengeQuestion) => {
      useChallengeStore.getState().setQuestion(q);
    };
    const onReveal = (r: RevealPayload) => {
      useChallengeStore.getState().setReveal(r);
    };
    const onScoreboard = (p: { rankings: ScoreboardRow[] }) => {
      useChallengeStore.getState().setScoreboard(p.rankings);
    };
    const onMatchEnd = (result: ChallengeMatchResult) => {
      useChallengeStore.getState().setFinalResult(result);
    };
    const onError = (err: { code: string; message: string }) => {
      pushToast({ title: 'Lỗi Đấu Trường', description: err.message, variant: 'error' });
    };

    if (socket.connected) onConnect();

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('lobby:state', onLobbyState);
    socket.on('chat:history', onChatHistory);
    socket.on('chat:message', onChatMessage);
    socket.on('room:state', onRoomState);
    socket.on('match:found', onMatchFound);
    socket.on('match:countdown', onCountdown);
    socket.on('question:show', onQuestion);
    socket.on('question:reveal', onReveal);
    socket.on('match:scoreboard', onScoreboard);
    socket.on('match:end', onMatchEnd);
    socket.on('challenge:error', onError);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('lobby:state', onLobbyState);
      socket.off('chat:history', onChatHistory);
      socket.off('chat:message', onChatMessage);
      socket.off('room:state', onRoomState);
      socket.off('match:found', onMatchFound);
      socket.off('match:countdown', onCountdown);
      socket.off('question:show', onQuestion);
      socket.off('question:reveal', onReveal);
      socket.off('match:scoreboard', onScoreboard);
      socket.off('match:end', onMatchEnd);
      socket.off('challenge:error', onError);
    };
  }, [navigate, pushToast]);
}

/** Reusable Pixel Chat Box for Lobby & Waiting Room */
function PixelChatBox({
  channel,
  title,
  messages,
  connected,
}: {
  channel: 'lobby' | string;
  title: string;
  messages: ChallengeChatMessage[];
  connected: boolean;
}) {
  const user = useAuthStore((s) => s.user);
  const selectedCharacter = useChallengeStore((s) => s.selectedCharacter);
  const pushChatMessage = useChallengeStore((s) => s.pushChatMessage);
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const sendText = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    const socket = getChallengeSocket();
    if (socket.connected) {
      socket.emit('chat:send', { channel, text });
    } else if (user) {
      // Graceful local echo when WebSocket server is offline
      pushChatMessage({
        id: `local-${++localChatSeq}`,
        channel,
        userId: user.id,
        displayName: user.displayName,
        characterId: selectedCharacter,
        level: user.profile?.level ?? 1,
        text,
        createdAt: new Date().toISOString(),
      });
    }
    setDraft('');
  };

  return (
    <div className="pixel-panel flex h-[390px] flex-col overflow-hidden bg-surface">
      <div className="flex items-center justify-between border-b-2 border-border bg-navy-950 px-3.5 py-2.5 text-white">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-teal-300" />
          <span className="font-pixel text-xs font-bold tracking-wider uppercase">{title}</span>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-pixel text-[10px]',
            connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300',
          )}
        >
          <span className={cn('h-1.5 w-1.5 rounded-full', connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400')} />
          {connected ? 'LIVE' : 'LOCAL'}
        </span>
      </div>

      {/* Message Feed */}
      <div ref={listRef} className="flex-1 space-y-2.5 overflow-y-auto bg-bg-subtle/50 p-3">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-xs text-text-subtle">
            <PixelSprite characterId="cat" size={44} animate />
            <p className="mt-2 font-semibold text-text-muted">Chưa có tin nhắn nào!</p>
            <p className="mt-0.5 text-[11px]">Gửi lời chào để kết nối với các chiến binh khác nhé.</p>
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.userId === user?.id;
            return (
              <div
                key={m.id}
                className={cn('flex items-start gap-2', isMe && 'flex-row-reverse text-right')}
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded border-2 border-border-strong bg-navy-950">
                  <PixelSprite characterId={m.characterId} size={26} />
                </div>
                <div
                  className={cn(
                    'max-w-[78%] rounded-lg border-2 px-2.5 py-1.5 text-xs',
                    isMe
                      ? 'border-accent/60 bg-accent-soft/60 text-text'
                      : 'border-border bg-surface text-text',
                  )}
                >
                  <div className={cn('flex items-center gap-1.5 text-[10px] font-bold', isMe && 'justify-end')}>
                    <span className="text-accent">{m.displayName}</span>
                    <span className="font-mono text-text-subtle">Lv.{m.level}</span>
                  </div>
                  <p className="mt-0.5 break-words leading-snug">{m.text}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Quick Emotes */}
      <div className="flex gap-1.5 overflow-x-auto border-t border-border bg-surface px-2.5 py-1.5">
        {QUICK_EMOTES.map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => sendText(em)}
            className="shrink-0 rounded border border-border-strong bg-bg-subtle px-2 py-0.5 text-[11px] font-semibold text-text-muted transition hover:border-accent hover:text-accent cursor-pointer"
          >
            {em}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendText(draft);
        }}
        className="flex gap-1.5 border-t-2 border-border bg-surface p-2"
      >
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={240}
          placeholder="Nhập tin nhắn..."
          className="h-9 rounded-md border-2 text-xs"
        />
        <button
          type="submit"
          aria-label="Gửi tin nhắn"
          className="pixel-btn inline-flex h-9 items-center justify-center bg-accent-strong px-3 text-on-accent cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}

/** 6-Hero Pixel Character Roster Bar */
function PixelHeroSelector({
  selected,
  onSelect,
  compact = false,
}: {
  selected: PixelCharacterId;
  onSelect: (id: PixelCharacterId) => void;
  compact?: boolean;
}) {
  return (
    <div className={cn('grid gap-2.5', compact ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-6')}>
      {PIXEL_CHARACTERS.map((hero) => {
        const active = hero.id === selected;
        return (
          <button
            key={hero.id}
            type="button"
            onClick={() => onSelect(hero.id)}
            className={cn(
              'group relative flex flex-col items-center rounded-md border-2 p-2.5 text-center transition-all cursor-pointer',
              active
                ? 'border-accent bg-gradient-to-b shadow-[3px_3px_0px_#081124] -translate-y-0.5 ' + hero.bgClass
                : 'border-border bg-surface hover:border-accent/60 hover:-translate-y-0.5',
            )}
          >
            {active && (
              <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-sm bg-accent-strong text-on-accent">
                <Check className="h-3 w-3 stroke-[3]" />
              </span>
            )}
            <div className="flex h-14 w-14 items-center justify-center rounded border-2 border-white/10 bg-navy-950/90">
              <PixelSprite characterId={hero.id} size={46} animate={active} />
            </div>
            <p className={cn('mt-2 text-xs font-extrabold leading-tight', active ? 'text-white' : 'text-text')}>
              {hero.name}
            </p>
            {!compact && (
              <>
                <p className={cn('mt-0.5 text-[10px]', active ? 'text-teal-200' : 'text-text-subtle')}>
                  {hero.trait}
                </p>
                <span
                  className="mt-1.5 inline-block rounded px-1.5 py-0.5 font-pixel text-[9px] font-bold text-navy-950"
                  style={{ backgroundColor: hero.accentHex }}
                >
                  {hero.badgeText}
                </span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

function PixelTimerBadge({ secondsLeft, totalSeconds }: { secondsLeft: number; totalSeconds: number }) {
  const ratio = Math.max(0, Math.min(100, Math.round((secondsLeft / Math.max(1, totalSeconds)) * 100)));
  const danger = secondsLeft <= 5;
  return (
    <div className="flex items-center gap-2.5">
      <div className="hidden w-24 sm:block">
        <div className="h-3 w-full overflow-hidden rounded-sm border-2 border-navy-900 bg-bg-subtle">
          <div
            className={cn('h-full transition-all duration-150', danger ? 'bg-danger' : 'bg-accent')}
            style={{ width: `${ratio}%` }}
          />
        </div>
      </div>
      <div
        className={cn(
          'pixel-panel px-3 py-1 font-pixel text-sm font-bold tabular-nums',
          danger ? 'bg-danger text-white animate-pulse' : 'bg-navy-950 text-lime-bright',
        )}
      >
        {Math.ceil(secondsLeft)}s
      </div>
    </div>
  );
}

export function ChallengeHubPage() {
  useChallengeSocketListeners();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const pushToast = useUiStore((s) => s.pushToast);

  const selectedCharacter = useChallengeStore((s) => s.selectedCharacter);
  const setSelectedCharacter = useChallengeStore((s) => s.setSelectedCharacter);
  const socketConnected = useChallengeStore((s) => s.socketConnected);
  const onlinePlayers = useChallengeStore((s) => s.onlinePlayers);
  const openRooms = useChallengeStore((s) => s.openRooms);
  const lobbyMessages = useChallengeStore((s) => s.lobbyMessages);
  const inQueue = useChallengeStore((s) => s.inQueue);
  const setQueue = useChallengeStore((s) => s.setQueue);

  const [tab, setTab] = useState<'play' | 'history'>('play');
  const [mode, setMode] = useState<ChallengeMode>('LISTENING_CHALLENGE');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('EASY');
  const [joinCode, setJoinCode] = useState('');
  const [queueSeconds, setQueueSeconds] = useState(0);
  const [creatingRoom, setCreatingRoom] = useState(false);

  const heroMeta = getPixelCharacter(selectedCharacter);

  const historyQ = useQuery({
    queryKey: queryKeys.challengeHistory,
    queryFn: api.challenge.history,
    enabled: tab === 'history',
  });

  useEffect(() => {
    if (!inQueue) return;
    const t = setInterval(() => setQueueSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [inQueue]);

  const handleSelectHero = (id: PixelCharacterId) => {
    setSelectedCharacter(id);
    const socket = getChallengeSocket();
    if (socket.connected) {
      socket.emit('character:select', { characterId: id });
    }
  };

  const handleJoinQueue = () => {
    const socket = getChallengeSocket();
    setQueueSeconds(0);
    setQueue(true);
    socket.emit('queue:join', { mode, difficulty });
  };

  const handleLeaveQueue = () => {
    const socket = getChallengeSocket();
    setQueue(false);
    setQueueSeconds(0);
    socket.emit('queue:leave', {});
  };

  const handleCreateCustomRoom = async () => {
    setCreatingRoom(true);
    try {
      const socket = getChallengeSocket();
      const cfg = DIFFICULTY_INFO.find((d) => d.value === difficulty)!;
      const room = await api.challenge.createRoom({
        mode,
        difficulty,
        questionCount: difficulty === 'EASY' ? 6 : difficulty === 'MEDIUM' ? 8 : 10,
        timeLimitSeconds: parseInt(cfg.time, 10),
        maxPlayers: 4,
      });
      useChallengeStore.getState().setRoom(room);
      socket.emit('room:join', { roomCode: room.roomCode, characterId: selectedCharacter });
      navigate(`/app/challenge/room/${room.roomCode}`);
    } catch (err) {
      pushToast({
        title: 'Không tạo được phòng',
        description: err instanceof ApiError ? err.message : 'Vui lòng thử lại.',
        variant: 'error',
      });
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleQuickBotMatch = async () => {
    setCreatingRoom(true);
    try {
      const socket = getChallengeSocket();
      const room = await api.challenge.createRoom({
        mode,
        difficulty,
        questionCount: 5,
        timeLimitSeconds: difficulty === 'EASY' ? 20 : 15,
        maxPlayers: 2,
      });
      useChallengeStore.getState().setRoom(room);
      socket.emit('room:join', { roomCode: room.roomCode, characterId: selectedCharacter });
      setTimeout(() => {
        socket.emit('room:start', { roomCode: room.roomCode });
      }, 250);
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoinRoom = async (targetCode?: string) => {
    const code = (targetCode ?? joinCode).trim().toUpperCase();
    if (!code) return;
    try {
      const room = await api.challenge.joinRoom(code);
      useChallengeStore.getState().setRoom(room);
      getChallengeSocket().emit('room:join', { roomCode: code, characterId: selectedCharacter });
      navigate(`/app/challenge/room/${code}`);
    } catch (err) {
      pushToast({
        title: 'Không vào được phòng',
        description: err instanceof ApiError ? err.message : 'Mã phòng không tồn tại.',
        variant: 'error',
      });
    }
  };

  // Ensure current user always shows up in online list even before socket sync
  const displayedPlayers: ChallengeLobbyPlayer[] =
    onlinePlayers.length > 0
      ? onlinePlayers
      : user
        ? [
            {
              userId: user.id,
              displayName: user.displayName,
              avatarUrl: user.avatarUrl,
              level: user.profile?.level ?? 1,
              characterId: selectedCharacter,
              status: 'LOBBY',
            },
          ]
        : [];

  return (
    <div className="space-y-6">
      {/* Pixel RPG Arena Banner */}
      <div className="pixel-panel pixel-arena-floor relative overflow-hidden p-5 text-white sm:p-6">
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md border-[3px] border-teal-400/70 bg-navy-950 shadow-[4px_4px_0px_#081124]">
              <PixelSprite characterId={selectedCharacter} size={66} animate />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded bg-teal-500/20 px-2 py-0.5 font-pixel text-[10px] font-bold text-teal-300 border border-teal-400/40">
                  <Swords className="h-3 w-3" /> PIXEL ARENA v2
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 font-pixel text-[10px] text-lime-bright">
                  <Radio className="h-3 w-3" /> {displayedPlayers.length} ONLINE
                </span>
              </div>
              <h1 className="mt-1.5 font-pixel text-xl font-bold tracking-wide text-white sm:text-2xl">
                ĐẤU TRƯỜNG TRI THỨC
              </h1>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                Nhân vật đang chọn:{' '}
                <strong style={{ color: heroMeta.accentHex }}>{heroMeta.name}</strong> ({heroMeta.role}) •
                Đấu 1v1, tạo phòng 4 người & trò chuyện sảnh chờ!
              </p>
            </div>
          </div>

          <Tabs<'play' | 'history'>
            value={tab}
            onChange={setTab}
            className="border-2 border-white/15 bg-navy-950/90"
            tabs={[
              { value: 'play', label: '⚔️ Sảnh Đấu' },
              { value: 'history', label: '🏆 Lịch sử' },
            ]}
          />
        </div>
      </div>

      {tab === 'play' ? (
        <div className="space-y-6">
          {/* 1. Character Roster (6 Pixel Heroes) */}
          <section className="pixel-panel bg-surface p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-accent" />
                <h2 className="font-pixel text-sm font-bold uppercase text-text">
                  Chọn Nhân Vật Chiến Binh (6 Pixel Heroes)
                </h2>
              </div>
              <span className="font-mono text-xs text-text-subtle">
                Đồng bộ trực tiếp vào Sảnh & Phòng thi đấu
              </span>
            </div>
            <PixelHeroSelector selected={selectedCharacter} onSelect={handleSelectHero} />
          </section>

          {/* 2. Main Split: Left (Game Setup + Open Rooms) | Right (Online Players + Lobby Chat) */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left 8 cols: Mode + Difficulty + Matchmaking + Open Rooms */}
            <div className="space-y-5 lg:col-span-8">
              {/* Mode Selector */}
              <div className="grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode('LISTENING_CHALLENGE')}
                  className={cn(
                    'pixel-panel p-4 text-left transition cursor-pointer',
                    mode === 'LISTENING_CHALLENGE'
                      ? 'border-accent bg-accent-soft/45'
                      : 'bg-surface hover:bg-bg-subtle',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded border-2 border-navy-900 bg-navy-950 text-teal-300">
                      <Headphones className="h-5 w-5" />
                    </span>
                    <span className="font-pixel text-[10px] font-bold uppercase text-accent">
                      QUEST 01 • MCQ
                    </span>
                  </div>
                  <h3 className="mt-3 font-heading text-base font-extrabold text-text">
                    Listening Challenge
                  </h3>
                  <p className="mt-1 text-xs text-text-muted">
                    Nghe phát âm tiếng Anh và chọn nhanh đáp án đúng nhất trong 4 lựa chọn RPG.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('CORRECT_DICTATION')}
                  className={cn(
                    'pixel-panel p-4 text-left transition cursor-pointer',
                    mode === 'CORRECT_DICTATION'
                      ? 'border-accent bg-accent-soft/45'
                      : 'bg-surface hover:bg-bg-subtle',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded border-2 border-navy-900 bg-navy-950 text-amber-300">
                      <Keyboard className="h-5 w-5" />
                    </span>
                    <span className="font-pixel text-[10px] font-bold uppercase text-info">
                      QUEST 02 • TYPE
                    </span>
                  </div>
                  <h3 className="mt-3 font-heading text-base font-extrabold text-text">
                    Correct Dictation
                  </h3>
                  <p className="mt-1 text-xs text-text-muted">
                    Nghe từ, collocation hoặc câu ví dụ rồi gõ chính xác để tung đòn chí mạng!
                  </p>
                </button>
              </div>

              {/* Difficulty Slabs */}
              <div className="pixel-panel bg-surface p-4">
                <h3 className="font-pixel text-xs font-bold uppercase text-text">
                  Độ Khó Đấu Trường
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {DIFFICULTY_INFO.map((d) => {
                    const active = difficulty === d.value;
                    return (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => setDifficulty(d.value)}
                        className={cn(
                          'rounded-md border-2 p-3 text-left transition cursor-pointer',
                          active
                            ? 'border-accent bg-navy-950 text-white shadow-[3px_3px_0px_#0D9488]'
                            : 'border-border bg-bg-subtle/60 hover:border-accent/60',
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className={cn('font-pixel text-xs font-bold', active ? d.accent : 'text-text')}>
                            {d.label}
                          </span>
                          <span className={cn('font-mono text-[11px] font-bold', active ? 'text-lime-bright' : 'text-text-subtle')}>
                            {d.time}
                          </span>
                        </div>
                        <p className={cn('mt-1 text-[11px] font-semibold', active ? 'text-slate-200' : 'text-text-muted')}>
                          {d.tier}
                        </p>
                        <p className={cn('mt-1 font-mono text-[10px]', active ? 'text-slate-400' : 'text-text-subtle')}>
                          {d.pts} pts • {d.bonus} spd • {d.count}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Battle Launchers: Matchmaking + Custom Room */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="pixel-panel flex flex-col justify-between bg-surface p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Swords className="h-4 w-4 text-accent" />
                      <h3 className="font-pixel text-xs font-bold uppercase text-text">
                        Ghép Trận Nhanh (1v1)
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs text-text-muted">
                      Ghép tự động với người chơi cùng hạng. Nếu chưa có đối thủ sau 8 giây,{' '}
                      <strong>LexiBot</strong> sẽ ra sân!
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {inQueue ? (
                      <button
                        type="button"
                        onClick={handleLeaveQueue}
                        className="pixel-btn inline-flex items-center gap-1.5 bg-danger px-4 py-2 font-pixel text-xs font-bold text-white cursor-pointer"
                      >
                        HỦY TÌM ({queueSeconds}s/8s)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleJoinQueue}
                        className="pixel-btn inline-flex items-center gap-1.5 bg-navy-900 px-4 py-2 font-pixel text-xs font-bold text-white cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" /> TÌM ĐỐI THỦ
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={creatingRoom}
                      onClick={handleQuickBotMatch}
                      className="pixel-btn inline-flex items-center gap-1.5 bg-amber-400 px-3.5 py-2 font-pixel text-xs font-bold text-navy-950 cursor-pointer disabled:opacity-60"
                    >
                      <Bot className="h-3.5 w-3.5" /> ĐẤU LEXIBOT
                    </button>
                  </div>
                </div>

                <div className="pixel-panel flex flex-col justify-between bg-surface p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-accent" />
                      <h3 className="font-pixel text-xs font-bold uppercase text-text">
                        Phòng Thi Đấu (2–4 Người)
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs text-text-muted">
                      Tạo phòng riêng có khung chat nhóm & chia sẻ mã 6 ký tự cho bạn bè.
                    </p>
                  </div>
                  <div className="mt-4 space-y-2">
                    <button
                      type="button"
                      disabled={creatingRoom}
                      onClick={handleCreateCustomRoom}
                      className="pixel-btn inline-flex w-full items-center justify-center gap-1.5 bg-accent-strong px-4 py-2 font-pixel text-xs font-bold text-on-accent cursor-pointer disabled:opacity-60"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> TẠO PHÒNG MỚI
                    </button>
                    <div className="flex gap-1.5">
                      <Input
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="MÃ PHÒNG (VD A1B2C3)"
                        maxLength={6}
                        className="h-9 rounded-md border-2 font-mono text-xs uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => void handleJoinRoom()}
                        className="pixel-btn bg-surface px-3 font-pixel text-xs font-bold text-text cursor-pointer"
                      >
                        VÀO
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Open Public Rooms in Lobby */}
              <div className="pixel-panel bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-pixel text-xs font-bold uppercase text-text">
                    🚪 Phòng Đang Mở Trong Sảnh ({openRooms.length})
                  </h3>
                  <span className="text-[11px] text-text-subtle">Nhấn "Vào phòng" để tham gia ngay</span>
                </div>
                {openRooms.length === 0 ? (
                  <p className="mt-3 rounded-md border-2 border-dashed border-border bg-bg-subtle/40 px-3 py-4 text-center text-xs text-text-muted">
                    Hiện chưa có phòng mở nào. Hãy bấm <strong>TẠO PHÒNG MỚI</strong> và rủ mọi người ở khung Chat Sảnh nhé!
                  </p>
                ) : (
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {openRooms.map((r) => (
                      <div
                        key={r.roomCode}
                        className="flex items-center justify-between gap-2 rounded-md border-2 border-border bg-bg-subtle/60 p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-pixel text-xs font-bold text-accent">#{r.roomCode}</span>
                            <Badge tone="neutral">{r.difficulty}</Badge>
                          </div>
                          <p className="mt-1 truncate text-xs text-text-muted">
                            Host: <strong className="text-text">{r.hostName}</strong> • {r.playerCount}/{r.maxPlayers} người
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleJoinRoom(r.roomCode)}
                          className="pixel-btn shrink-0 bg-accent-strong px-3 py-1.5 font-pixel text-[10px] font-bold text-on-accent cursor-pointer"
                        >
                          VÀO PHÒNG
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right 4 cols: Online Players in Lobby + Lobby Chat */}
            <div className="space-y-5 lg:col-span-4">
              {/* Online Adventurers */}
              <div className="pixel-panel overflow-hidden bg-surface">
                <div className="flex items-center justify-between border-b-2 border-border bg-navy-950 px-3.5 py-2.5 text-white">
                  <span className="font-pixel text-xs font-bold uppercase">
                    👥 Chiến Binh Tại Sảnh ({displayedPlayers.length})
                  </span>
                </div>
                <div className="max-h-52 divide-y divide-border overflow-y-auto">
                  {displayedPlayers.map((p) => {
                    const isMe = p.userId === user?.id;
                    return (
                      <div key={p.userId} className="flex items-center justify-between gap-2 px-3 py-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border-2 border-border-strong bg-navy-950">
                            <PixelSprite characterId={p.characterId} size={30} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-text">
                              {p.displayName}{' '}
                              {isMe && <span className="text-[10px] text-accent">(Bạn)</span>}
                            </p>
                            <p className="font-mono text-[10px] text-text-subtle">
                              Lv.{p.level} • {getPixelCharacter(p.characterId).role}
                            </p>
                          </div>
                        </div>
                        {p.status === 'IN_ROOM' && p.roomCode && !isMe ? (
                          <button
                            type="button"
                            onClick={() => void handleJoinRoom(p.roomCode)}
                            className="rounded border border-accent bg-accent-soft px-2 py-0.5 font-pixel text-[9px] font-bold text-accent-fg hover:opacity-90 cursor-pointer"
                          >
                            VÀO #{p.roomCode}
                          </button>
                        ) : (
                          <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-pixel text-[9px] font-bold text-emerald-600 dark:text-emerald-300">
                            {p.status === 'IN_ROOM' ? 'PHÒNG' : 'SẢNH'}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Lobby Chat */}
              <PixelChatBox
                channel="lobby"
                title="Chat Sảnh Chờ"
                messages={lobbyMessages}
                connected={socketConnected}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="pixel-panel bg-surface p-5">
          <h2 className="font-pixel text-sm font-bold uppercase text-text">🏆 Lịch Sử Trận Đấu</h2>
          {(historyQ.data ?? []).length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={<Swords className="h-6 w-6" />}
                title="Chưa có trận đấu nào"
                description="Chọn nhân vật Pixel và vào Sảnh Đấu để mở màn trận đầu tiên!"
              />
            </div>
          ) : (
            <div className="mt-3 divide-y divide-border">
              {historyQ.data!.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={m.myRank === 1 ? 'lime' : 'neutral'}>Hạng #{m.myRank}</Badge>
                      <span className="font-bold text-text">
                        {m.mode === 'LISTENING_CHALLENGE' ? 'Listening Challenge' : 'Correct Dictation'}
                      </span>
                      <Badge tone="neutral">{m.difficulty}</Badge>
                      {m.isSolo && <Badge tone="info">LexiBot</Badge>}
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-text-muted">
                      Điểm: <strong>{m.myScore}</strong> • Đúng {m.myCorrect} câu • +{m.xpEarned} XP
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/app/challenge/match/${m.id}`)}
                  >
                    Xem lại
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ChallengeRoomPage() {
  useChallengeSocketListeners();
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const pushToast = useUiStore((s) => s.pushToast);

  const selectedCharacter = useChallengeStore((s) => s.selectedCharacter);
  const setSelectedCharacter = useChallengeStore((s) => s.setSelectedCharacter);
  const socketConnected = useChallengeStore((s) => s.socketConnected);
  const room = useChallengeStore((s) => s.room);
  const setRoom = useChallengeStore((s) => s.setRoom);
  const roomMessages = useChallengeStore((s) => s.roomMessages[code.toUpperCase()] ?? []);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const socket = getChallengeSocket();
    if (code) {
      socket.emit('room:join', {
        roomCode: code.toUpperCase(),
        characterId: useChallengeStore.getState().selectedCharacter,
      });
      api.challenge.getRoom(code).then(setRoom).catch(() => {});
    }
  }, [code, setRoom]);

  const isHost = room?.hostId === user?.id;
  const mePlayer = room?.players.find((p) => p.userId === user?.id);
  const maxSlots = room?.maxPlayers ?? 4;
  const emptySlots = Math.max(0, maxSlots - (room?.players.length ?? 0));

  const handleRoomHeroChange = (id: PixelCharacterId) => {
    setSelectedCharacter(id);
    getChallengeSocket().emit('character:select', {
      characterId: id,
      roomCode: code.toUpperCase(),
    });
  };

  return (
    <FocusLayout
      title={`PHÒNG CHỜ #${code.toUpperCase()}`}
      onExit={() => {
        if (code) void api.challenge.leaveRoom(code).catch(() => {});
        navigate('/app/challenge');
      }}
    >
      <div className="mx-auto grid w-full max-w-5xl gap-5 lg:grid-cols-12">
        {/* Left 7 cols: Room Info + 4-Slot Pixel Pedestals + Hero Switcher */}
        <div className="space-y-5 lg:col-span-7">
          {/* Room Header */}
          <div className="pixel-panel pixel-arena-floor p-5 text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-pixel text-[10px] uppercase text-teal-300">MÃ PHÒNG THI ĐẤU</p>
                <div className="mt-1 flex items-center gap-2.5">
                  <span className="font-pixel text-3xl font-bold tracking-widest text-lime-bright">
                    {code.toUpperCase()}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(code.toUpperCase());
                      setCopied(true);
                      pushToast({ title: 'Đã sao chép mã phòng!' });
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className="pixel-btn inline-flex items-center gap-1 bg-white/15 px-2.5 py-1.5 font-pixel text-[10px] text-white cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-lime-bright" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'COPIED' : 'COPY'}
                  </button>
                </div>
              </div>

              {room && (
                <div className="flex flex-wrap gap-1.5 font-pixel text-[10px]">
                  <span className="rounded border border-teal-400/50 bg-teal-500/20 px-2 py-1 text-teal-200">
                    {room.mode === 'LISTENING_CHALLENGE' ? 'LISTENING' : 'DICTATION'}
                  </span>
                  <span className="rounded border border-amber-400/50 bg-amber-500/20 px-2 py-1 text-amber-200">
                    {room.difficulty}
                  </span>
                  <span className="rounded border border-white/20 bg-white/10 px-2 py-1 text-slate-200">
                    {room.questionCount} CÂU • {room.timeLimitSeconds}S
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 4-Player Pixel Stage */}
          <div className="pixel-panel bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-xs font-bold uppercase text-text">
                ⚔️ Đội Hình Chiến Binh ({room?.players.length ?? 0} / {maxSlots})
              </h2>
              <span className="text-xs text-text-subtle">
                {(room?.players.length ?? 0) < 2 ? 'Có thể đấu cùng LexiBot' : 'Đủ người cộng +10 XP!'}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(room?.players ?? []).map((p) => (
                <div
                  key={p.userId}
                  className={cn(
                    'flex items-center justify-between rounded-md border-2 p-3',
                    p.isReady
                      ? 'border-emerald-500/60 bg-emerald-500/10'
                      : 'border-border bg-bg-subtle/60',
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border-2 border-navy-900 bg-navy-950">
                      <PixelSprite
                        characterId={p.characterId ?? (p.userId === user?.id ? selectedCharacter : 'knight')}
                        size={46}
                        animate={p.isReady}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 truncate text-sm font-extrabold text-text">
                        {p.isHost && <Crown className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" />}
                        <span className="truncate">{p.displayName}</span>
                      </p>
                      <p className="font-mono text-[11px] text-text-subtle">
                        Lv.{p.level} • {getPixelCharacter(p.characterId).role}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded px-2 py-0.5 font-pixel text-[10px] font-bold',
                      p.isReady
                        ? 'bg-emerald-500 text-white'
                        : 'bg-bg-subtle text-text-subtle border border-border',
                    )}
                  >
                    {p.isReady ? 'READY' : 'WAIT'}
                  </span>
                </div>
              ))}

              {Array.from({ length: emptySlots }).map((_, idx) => (
                <div
                  key={`empty-${idx}`}
                  className="flex h-[82px] items-center justify-center rounded-md border-2 border-dashed border-border-strong bg-bg-subtle/30 text-xs text-text-subtle"
                >
                  Đang chờ chiến binh tham gia...
                </div>
              ))}
            </div>

            {/* Quick Character Switcher inside Waiting Room */}
            <div className="mt-5 border-t border-border pt-4">
              <p className="mb-2 font-pixel text-[10px] font-bold uppercase text-text-muted">
                Đổi nhanh nhân vật của bạn:
              </p>
              <PixelHeroSelector selected={selectedCharacter} onSelect={handleRoomHeroChange} compact />
            </div>

            {/* Action Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t-2 border-border pt-4">
              {!isHost && (
                <button
                  type="button"
                  onClick={() =>
                    getChallengeSocket().emit('room:ready', {
                      roomCode: code.toUpperCase(),
                      isReady: !(mePlayer?.isReady ?? false),
                    })
                  }
                  className={cn(
                    'pixel-btn px-5 py-2.5 font-pixel text-xs font-bold cursor-pointer',
                    mePlayer?.isReady ? 'bg-amber-400 text-navy-950' : 'bg-emerald-500 text-white',
                  )}
                >
                  {mePlayer?.isReady ? 'HỦY SẴN SÀNG' : 'SẴN SÀNG CHIẾN!'}
                </button>
              )}
              {isHost && (
                <button
                  type="button"
                  onClick={() =>
                    getChallengeSocket().emit('room:start', { roomCode: code.toUpperCase() })
                  }
                  className="pixel-btn inline-flex items-center gap-2 bg-accent-strong px-6 py-2.5 font-pixel text-xs font-bold text-on-accent cursor-pointer"
                >
                  <Play className="h-4 w-4" /> BẮT ĐẦU TRẬN ĐẤU!
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right 5 cols: Room Chat */}
        <div className="lg:col-span-5">
          <PixelChatBox
            channel={code.toUpperCase()}
            title={`Chat Phòng #${code.toUpperCase()}`}
            messages={roomMessages}
            connected={socketConnected}
          />
        </div>
      </div>
    </FocusLayout>
  );
}

export function ChallengeMatchPage() {
  useChallengeSocketListeners();
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const pushToast = useUiStore((s) => s.pushToast);
  const { speak } = useSpeech();

  const selectedCharacter = useChallengeStore((s) => s.selectedCharacter);
  const countdown = useChallengeStore((s) => s.countdown);
  const currentQuestion = useChallengeStore((s) => s.currentQuestion);
  const answeredCurrent = useChallengeStore((s) => s.answeredCurrent);
  const markAnswered = useChallengeStore((s) => s.markAnswered);
  const reveal = useChallengeStore((s) => s.reveal);
  const scoreboard = useChallengeStore((s) => s.scoreboard);
  const liveFinalResult = useChallengeStore((s) => s.finalResult);
  const resetChallenge = useChallengeStore((s) => s.resetChallenge);

  const [typedState, setTypedState] = useState<{ qid: string; text: string }>({ qid: '', text: '' });
  const [pickedState, setPickedState] = useState<{ qid: string; opt: string | null }>({ qid: '', opt: null });
  const [secondsLeft, setSecondsLeft] = useState(20);
  const [flaggedWords, setFlaggedWords] = useState<string[]>([]);

  const typed = currentQuestion && typedState.qid === currentQuestion.questionId ? typedState.text : '';
  const setTyped = (text: string) =>
    setTypedState({ qid: currentQuestion?.questionId ?? '', text });
  const pickedOpt =
    currentQuestion && pickedState.qid === currentQuestion.questionId ? pickedState.opt : null;
  const setPickedOpt = (opt: string | null) =>
    setPickedState({ qid: currentQuestion?.questionId ?? '', opt });

  const historyDetailQ = useQuery({
    queryKey: queryKeys.challengeMatch(id),
    queryFn: () => api.challenge.matchDetail(id),
    enabled: Boolean(id) && !currentQuestion && !liveFinalResult && countdown === null,
  });

  const finalResult = liveFinalResult ?? (historyDetailQ.data?.endedAt ? historyDetailQ.data : null);

  useEffect(() => {
    if (!currentQuestion) return;
    if (currentQuestion.promptText) {
      speak(currentQuestion.promptText);
    }

    const startMs = new Date(currentQuestion.serverStartedAt).getTime();
    const limitMs = currentQuestion.timeLimitSeconds * 1000;
    const interval = setInterval(() => {
      const left = Math.max(0, (startMs + limitMs - Date.now()) / 1000);
      setSecondsLeft(left);
    }, 100);
    return () => clearInterval(interval);
  }, [currentQuestion, speak]);

  const submitAnswer = (value: string) => {
    if (!currentQuestion || answeredCurrent || reveal) return;
    markAnswered();
    getChallengeSocket().emit('answer:submit', {
      matchId: id,
      questionId: currentQuestion.questionId,
      answer: value,
    });
  };

  const handleMarkDifficult = async (wordId: string) => {
    try {
      await api.vocabulary.updateWordState(wordId, { status: 'DIFFICULT' });
      setFlaggedWords((arr) => [...arr, wordId]);
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
      pushToast({ title: 'Đã thêm từ vào danh sách ôn tập ưu tiên!', variant: 'success' });
    } catch {
      pushToast({ title: 'Không thể thêm từ', variant: 'error' });
    }
  };

  // Result / Pixel Victory Podium Screen
  if (finalResult) {
    return (
      <FocusLayout
        title="KẾT QUẢ ĐẤU TRƯỜNG"
        progressPct={100}
        onExit={() => {
          resetChallenge();
          navigate('/app/challenge');
        }}
      >
        <div className="mx-auto w-full max-w-3xl space-y-5">
          <div className="pixel-panel pixel-arena-floor p-6 text-center text-white">
            <Trophy className="mx-auto h-11 w-11 text-amber-400" />
            <h1 className="mt-2 font-pixel text-2xl font-bold text-lime-bright">
              VICTORY! TRẬN ĐẤU KẾT THÚC
            </h1>
            <div className="mt-2 flex justify-center gap-2">
              <Badge tone="accent">{finalResult.difficulty}</Badge>
              {finalResult.isSolo && <Badge tone="info">Đấu LexiBot (0 XP)</Badge>}
              {finalResult.isFlagged && <Badge tone="danger">Bất thường (0 XP)</Badge>}
            </div>

            <div className="mt-6 space-y-2.5 text-left">
              {finalResult.players.map((p) => (
                <div
                  key={p.userId}
                  className={cn(
                    'flex items-center justify-between rounded-md border-2 p-3.5',
                    p.rank === 1
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/15 bg-white/5',
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-pixel text-lg font-bold text-amber-300">#{p.rank}</span>
                    <div className="flex h-12 w-12 items-center justify-center rounded border-2 border-white/20 bg-navy-950">
                      <PixelSprite
                        characterId={
                          p.isBot
                            ? 'lexibot'
                            : p.userId === user?.id
                              ? selectedCharacter
                              : 'mage'
                        }
                        size={40}
                        animate={p.rank === 1}
                      />
                    </div>
                    <div>
                      <p className="font-bold text-white">
                        {p.displayName} {p.isBot && <Badge tone="neutral">BOT</Badge>}
                      </p>
                      <p className="font-mono text-xs text-slate-300">
                        Đúng {p.correctCount} câu • TB {(p.avgResponseMs / 1000).toFixed(1)}s
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-pixel text-base font-bold text-teal-300 tabular-nums">
                      {p.score} PTS
                    </p>
                    {p.xpEarned > 0 && (
                      <p className="font-pixel text-xs text-lime-bright">+{p.xpEarned} XP</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {finalResult.roomCode && (
                <button
                  type="button"
                  onClick={() => {
                    getChallengeSocket().emit('rematch:request', { roomCode: finalResult.roomCode });
                  }}
                  className="pixel-btn inline-flex items-center gap-2 bg-accent-strong px-5 py-2.5 font-pixel text-xs font-bold text-on-accent cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" /> TÁI ĐẤU (REMATCH)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  resetChallenge();
                  navigate('/app/challenge');
                }}
                className="pixel-btn bg-white px-5 py-2.5 font-pixel text-xs font-bold text-navy-950 cursor-pointer"
              >
                VỀ SẢNH ĐẤU
              </button>
            </div>
          </div>

          {finalResult.review && finalResult.review.length > 0 && (
            <div className="pixel-panel bg-surface p-5">
              <h2 className="font-pixel text-xs font-bold uppercase text-text">
                📜 Review Đáp Án & Lưu Từ Khó
              </h2>
              <div className="mt-3 divide-y divide-border">
                {finalResult.review.map((r) => {
                  const added = r.wordId ? flaggedWords.includes(r.wordId) : false;
                  return (
                    <div key={r.questionId} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-text">{r.answer}</p>
                        <p className="text-xs text-text-muted">{r.explanation}</p>
                      </div>
                      {r.wordId && (
                        <Button
                          variant={added ? 'secondary' : 'outline'}
                          size="sm"
                          disabled={added}
                          onClick={() => handleMarkDifficult(r.wordId!)}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {added ? 'Đã thêm' : 'Thêm vào ôn tập'}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </FocusLayout>
    );
  }

  // Pixel 3-2-1 FIGHT! Countdown
  if (countdown !== null) {
    return (
      <div className="pixel-arena-floor flex min-h-screen flex-col items-center justify-center text-white">
        <PixelSprite characterId={selectedCharacter} size={96} animate />
        <p className="mt-4 font-pixel text-sm uppercase tracking-widest text-teal-300">
          GET READY! TRẬN ĐẤU BẮT ĐẦU SAU
        </p>
        <span className="mt-4 font-pixel text-8xl font-bold text-lime-bright tabular-nums drop-shadow-[4px_4px_0px_#081124]">
          {countdown}
        </span>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="pixel-arena-floor flex min-h-screen flex-col items-center justify-center gap-3 text-sm text-teal-200">
        <PixelSprite characterId={selectedCharacter} size={72} animate />
        <p className="font-pixel text-xs uppercase">Đang triệu hồi câu hỏi từ Đấu Trường...</p>
      </div>
    );
  }

  const pct = Math.round(((currentQuestion.index + (reveal ? 1 : 0)) / currentQuestion.total) * 100);
  const opponentRow = scoreboard.find((r) => r.userId !== user?.id);
  const myRow = scoreboard.find((r) => r.userId === user?.id);

  return (
    <FocusLayout
      title={`ROUND ${currentQuestion.index + 1} / ${currentQuestion.total}`}
      progressPct={pct}
      rightSlot={<PixelTimerBadge secondsLeft={secondsLeft} totalSeconds={currentQuestion.timeLimitSeconds} />}
      onExit={() => {
        resetChallenge();
        navigate('/app/challenge');
      }}
    >
      <div className="space-y-5">
        {/* Pixel Battle Stage Face-Off */}
        <div className="pixel-panel pixel-arena-floor flex items-center justify-between gap-4 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <PixelSprite characterId={selectedCharacter} size={56} animate />
            <div>
              <p className="font-pixel text-xs font-bold text-teal-300">
                {user?.displayName ?? 'BẠN'}
              </p>
              <p className="font-pixel text-sm font-bold text-lime-bright tabular-nums">
                {myRow?.score ?? 0} PTS
              </p>
            </div>
          </div>

          <div className="text-center">
            <span className="inline-block rounded border-2 border-amber-400 bg-amber-500/20 px-3 py-1 font-pixel text-sm font-bold text-amber-300">
              VS
            </span>
          </div>

          <div className="flex items-center gap-3 text-right">
            <div>
              <p className="font-pixel text-xs font-bold text-rose-300">
                {opponentRow?.displayName ?? 'ĐỐI THỦ'}
              </p>
              <p className="font-pixel text-sm font-bold text-amber-300 tabular-nums">
                {opponentRow?.score ?? 0} PTS
              </p>
            </div>
            <PixelSprite
              characterId={opponentRow?.characterId ?? 'lexibot'}
              size={56}
              animate
              flip
            />
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Question Battle Console */}
          <div className="pixel-panel space-y-6 bg-surface p-6 sm:p-7 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded border-2 border-accent bg-accent-soft px-2.5 py-0.5 font-pixel text-[10px] font-bold text-accent-fg">
                {currentQuestion.mode === 'LISTENING_CHALLENGE' ? 'LISTENING QUEST' : 'DICTATION DUEL'}
              </span>
              <span className="font-pixel text-xs text-text-subtle">
                {currentQuestion.topic} • {currentQuestion.basePoints} PTS
              </span>
            </div>

            <div className="py-3 text-center">
              <button
                type="button"
                onClick={() => currentQuestion.promptText && speak(currentQuestion.promptText)}
                className="pixel-btn inline-flex items-center gap-2 bg-accent-strong px-6 py-3 font-pixel text-xs font-bold text-on-accent cursor-pointer"
              >
                <Volume2 className="h-5 w-5" /> NGHE LẠI AUDIO
              </button>
              {currentQuestion.hint && (
                <p className="mt-2.5 text-xs text-text-subtle">💡 Gợi ý: {currentQuestion.hint}</p>
              )}
            </div>

            {currentQuestion.mode === 'LISTENING_CHALLENGE' && currentQuestion.options ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {currentQuestion.options.map((opt, idx) => {
                  const keyLetter = ['A', 'B', 'C', 'D'][idx] ?? '?';
                  const isPicked = pickedOpt === opt;
                  const isRight = reveal && opt === reveal.answer;
                  const isWrongPick = reveal && isPicked && opt !== reveal.answer;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answeredCurrent || Boolean(reveal)}
                      onClick={() => {
                        setPickedOpt(opt);
                        submitAnswer(opt);
                      }}
                      className={cn(
                        'flex items-center gap-3 rounded-md border-2 p-3.5 text-left text-sm font-semibold transition cursor-pointer',
                        isRight
                          ? 'border-success bg-success-soft text-success font-bold shadow-[3px_3px_0px_#16A34A]'
                          : isWrongPick
                            ? 'border-danger bg-danger-soft text-danger'
                            : isPicked
                              ? 'border-accent bg-accent-soft text-accent-fg shadow-[3px_3px_0px_#0D9488]'
                              : 'border-border-strong bg-bg-subtle/50 hover:border-accent hover:bg-surface',
                      )}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border-2 border-current font-pixel text-xs">
                        {keyLetter}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!typed.trim()) return;
                  submitAnswer(typed);
                }}
                className="flex gap-2"
              >
                <Input
                  autoFocus
                  disabled={answeredCurrent || Boolean(reveal)}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder="Gõ chính xác từ/cụm từ bạn nghe được..."
                  className="border-2 font-mono"
                />
                <button
                  type="submit"
                  disabled={answeredCurrent || Boolean(reveal)}
                  className="pixel-btn bg-navy-900 px-5 font-pixel text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  TUNG ĐÒN
                </button>
              </form>
            )}

            {answeredCurrent && !reveal && (
              <p className="text-center font-pixel text-[11px] text-accent">
                ✓ ĐÃ CHỐT ĐÁP ÁN — ĐANG CHỜ CÔNG BỐ KẾT QUẢ...
              </p>
            )}

            {reveal && (
              <div className="rounded-md border-2 border-accent/40 bg-bg-subtle p-4 space-y-2">
                <p className="font-heading text-sm font-extrabold text-text">
                  Đáp án chuẩn: <span className="text-accent">{reveal.answer}</span>
                </p>
                <p className="text-xs text-text-muted">{reveal.explanation}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {reveal.playerResults.map((pr) => (
                    <Badge key={pr.userId} tone={pr.isCorrect ? 'success' : 'danger'}>
                      {pr.isCorrect ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      {pr.displayName}: +{pr.pointsAwarded}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Live Pixel Scoreboard */}
          <div className="pixel-panel bg-surface p-5 lg:col-span-4">
            <h2 className="font-pixel text-xs font-bold uppercase text-text">
              📊 Bảng Điểm Trực Tiếp
            </h2>
            <div className="mt-3 space-y-2.5">
              {scoreboard.length === 0 ? (
                <p className="text-xs text-text-subtle">Đang chờ kết thúc lượt đầu tiên...</p>
              ) : (
                scoreboard.map((row) => (
                  <div
                    key={row.userId}
                    className="flex items-center justify-between rounded-md border-2 border-border bg-bg-subtle/60 px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-pixel text-xs font-bold text-accent">#{row.rank}</span>
                      <PixelSprite characterId={row.characterId ?? (row.isBot ? 'lexibot' : 'knight')} size={26} />
                      <span className="truncate font-bold text-text text-xs">
                        {row.displayName} {row.isBot && <span className="text-[10px] text-accent">BOT</span>}
                      </span>
                    </div>
                    <span className="font-pixel text-xs font-bold text-accent tabular-nums">
                      {row.score}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </FocusLayout>
  );
}
