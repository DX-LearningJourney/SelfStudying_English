import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Headphones,
  Keyboard,
  Play,
  RotateCcw,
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
  type RevealPayload,
  type ScoreboardRow,
} from '../stores/useChallengeStore';
import { useUiStore } from '../stores/useUiStore';
import type {
  ChallengeMatchResult,
  ChallengeMode,
  ChallengeRoom,
  ClientChallengeQuestion,
  DifficultyLevel,
} from '../types/entities';
import { FocusLayout } from '../components/layout/FocusLayout';
import { Avatar, EmptyState } from '../components/shared/SharedComponents';
import { Badge, Button, Card, Input, Tabs } from '../components/ui/primitives';
import { cn } from '../lib/cn';

const DIFFICULTY_INFO: Array<{
  value: DifficultyLevel;
  label: string;
  desc: string;
  time: string;
  pts: string;
  bonus: string;
  count: string;
}> = [
  { value: 'EASY', label: 'Easy', desc: 'Từ đơn / cụm ngắn', time: '25s', pts: '100', bonus: '+20', count: '8 câu' },
  { value: 'MEDIUM', label: 'Medium', desc: 'Cụm từ / câu ngắn', time: '20s', pts: '150', bonus: '+30', count: '10 câu' },
  { value: 'HARD', label: 'Hard', desc: 'Câu dài / ngữ cảnh nhanh', time: '15s', pts: '200', bonus: '+40', count: '12 câu' },
];

function useChallengeSocketListeners() {
  const navigate = useNavigate();
  const pushToast = useUiStore((s) => s.pushToast);

  useEffect(() => {
    const socket = getChallengeSocket();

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
      pushToast({ title: 'Lỗi Thách đấu', description: err.message, variant: 'error' });
    };

    socket.on('room:state', onRoomState);
    socket.on('match:found', onMatchFound);
    socket.on('match:countdown', onCountdown);
    socket.on('question:show', onQuestion);
    socket.on('question:reveal', onReveal);
    socket.on('match:scoreboard', onScoreboard);
    socket.on('match:end', onMatchEnd);
    socket.on('challenge:error', onError);

    return () => {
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

function TimerRing({ secondsLeft, totalSeconds }: { secondsLeft: number; totalSeconds: number }) {
  const radius = 24;
  const circ = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, secondsLeft / Math.max(1, totalSeconds)));
  const offset = circ * (1 - ratio);

  return (
    <div className="relative inline-flex h-16 w-16 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 60 60">
        <circle cx="30" cy="30" r={radius} stroke="var(--color-border)" strokeWidth="5" fill="none" />
        <circle
          cx="30"
          cy="30"
          r={radius}
          stroke={secondsLeft <= 5 ? 'var(--color-danger)' : 'var(--color-accent)'}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          fill="none"
          className="transition-all duration-150"
        />
      </svg>
      <span className="absolute font-mono text-base font-extrabold tabular-nums">
        {Math.ceil(secondsLeft)}s
      </span>
    </div>
  );
}

export function ChallengeHubPage() {
  useChallengeSocketListeners();
  const navigate = useNavigate();
  const pushToast = useUiStore((s) => s.pushToast);
  const inQueue = useChallengeStore((s) => s.inQueue);
  const setQueue = useChallengeStore((s) => s.setQueue);

  const [tab, setTab] = useState<'play' | 'history'>('play');
  const [mode, setMode] = useState<ChallengeMode>('LISTENING_CHALLENGE');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('EASY');
  const [joinCode, setJoinCode] = useState('');
  const [queueSeconds, setQueueSeconds] = useState(0);
  const [creatingRoom, setCreatingRoom] = useState(false);

  const historyQ = useQuery({
    queryKey: queryKeys.challengeHistory,
    queryFn: api.challenge.history,
    enabled: tab === 'history',
  });

  useEffect(() => {
    if (!inQueue) return;
    const t = setInterval(() => setQueueSeconds((s) => s + 1), 1000);
    return () => {
      clearInterval(t);
    };
  }, [inQueue]);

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
      socket.emit('room:join', { roomCode: room.roomCode });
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
      socket.emit('room:join', { roomCode: room.roomCode });
      setTimeout(() => {
        socket.emit('room:start', { roomCode: room.roomCode });
      }, 250);
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoinRoom = async () => {
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    try {
      const room = await api.challenge.joinRoom(code);
      useChallengeStore.getState().setRoom(room);
      getChallengeSocket().emit('room:join', { roomCode: code });
      navigate(`/app/challenge/room/${code}`);
    } catch (err) {
      pushToast({
        title: 'Không vào được phòng',
        description: err instanceof ApiError ? err.message : 'Mã phòng không tồn tại.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-text">Thách đấu — Challenge Arena</h1>
          <p className="mt-1 text-sm text-text-muted">
            Đấu nhanh 1v1 hoặc phòng 2–4 người qua WebSocket realtime. Timer do server đồng bộ chống gian lận.
          </p>
        </div>
        <Tabs<'play' | 'history'>
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'play', label: 'Đấu ngay' },
            { value: 'history', label: 'Lịch sử trận' },
          ]}
        />
      </div>

      {tab === 'play' ? (
        <div className="space-y-6">
          {/* Mode selector */}
          <div className="grid gap-4 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('LISTENING_CHALLENGE')}
              className={cn(
                'rounded-2xl border p-5 text-left transition cursor-pointer',
                mode === 'LISTENING_CHALLENGE'
                  ? 'border-accent bg-accent-soft/40'
                  : 'border-border bg-surface hover:bg-bg-subtle',
              )}
            >
              <div className="flex items-center justify-between">
                <Headphones className="h-6 w-6 text-accent" />
                <Badge tone="accent">Trắc nghiệm nhanh</Badge>
              </div>
              <h2 className="mt-3 font-heading text-lg font-extrabold">Listening Challenge</h2>
              <p className="mt-1 text-sm text-text-muted">
                Nghe audio tiếng Anh (TTS) và chọn nhanh nghĩa tiếng Việt chính xác nhất trong 4 lựa chọn.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('CORRECT_DICTATION')}
              className={cn(
                'rounded-2xl border p-5 text-left transition cursor-pointer',
                mode === 'CORRECT_DICTATION'
                  ? 'border-accent bg-accent-soft/40'
                  : 'border-border bg-surface hover:bg-bg-subtle',
              )}
            >
              <div className="flex items-center justify-between">
                <Keyboard className="h-6 w-6 text-accent" />
                <Badge tone="info">Gõ chính xác</Badge>
              </div>
              <h2 className="mt-3 font-heading text-lg font-extrabold">Correct Dictation</h2>
              <p className="mt-1 text-sm text-text-muted">
                Nghe từ, collocation hoặc câu ví dụ rồi gõ chính xác đáp án. Điểm thưởng tốc độ tính theo server.
              </p>
            </button>
          </div>

          {/* Difficulty Matrix */}
          <Card>
            <h3 className="font-heading text-sm font-bold text-text">Chọn độ khó trận đấu</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {DIFFICULTY_INFO.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => setDifficulty(d.value)}
                  className={cn(
                    'rounded-xl border p-3.5 text-left transition cursor-pointer',
                    difficulty === d.value
                      ? 'border-accent bg-accent-soft/40'
                      : 'border-border hover:bg-bg-subtle',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-base font-extrabold">{d.label}</span>
                    <Badge tone="neutral">{d.time}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-text-muted">{d.desc}</p>
                  <p className="mt-2 font-mono text-[11px] text-text-subtle">
                    Base {d.pts} • Bonus {d.bonus} • {d.count}
                  </p>
                </button>
              ))}
            </div>
          </Card>

          {/* Matchmaking / Bot / Custom Room */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Swords className="h-5 w-5 text-accent" />
                  <h3 className="font-heading text-lg font-bold">Ghép trận ngẫu nhiên (Random)</h3>
                </div>
                <p className="mt-1 text-sm text-text-muted">
                  Tự động ghép với người chơi cùng độ khó. Nếu không có đối thủ sau 8 giây, hệ thống sẽ ghép với{' '}
                  <strong>LexiBot</strong> (trận đấu bot không cộng XP).
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                {inQueue ? (
                  <Button variant="danger" onClick={handleLeaveQueue}>
                    Hủy tìm trận ({queueSeconds}s / 8s)
                  </Button>
                ) : (
                  <Button variant="navy" onClick={handleJoinQueue}>
                    <Play className="h-4 w-4" /> Tìm đối thủ
                  </Button>
                )}
                <Button variant="secondary" loading={creatingRoom} onClick={handleQuickBotMatch}>
                  <Bot className="h-4 w-4" /> Đấu ngay với LexiBot (5 câu)
                </Button>
              </div>
            </Card>

            <Card className="flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-accent" />
                  <h3 className="font-heading text-lg font-bold">Phòng riêng (Custom Room)</h3>
                </div>
                <p className="mt-1 text-sm text-text-muted">
                  Tạo phòng tối đa 4 người chơi và chia sẻ mã phòng 6 ký tự cho bạn bè.
                </p>
              </div>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <Button variant="primary" loading={creatingRoom} onClick={handleCreateCustomRoom}>
                  Tạo phòng mới
                </Button>
                <div className="flex flex-1 gap-2">
                  <Input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="Nhập mã phòng (vd A1B2C3)"
                    maxLength={6}
                    className="font-mono uppercase"
                  />
                  <Button variant="outline" onClick={handleJoinRoom}>
                    Vào
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <h2 className="font-heading text-base font-bold text-text">Lịch sử trận đấu gần đây</h2>
          {(historyQ.data ?? []).length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={<Swords className="h-6 w-6" />}
                title="Chưa có trận đấu nào"
                description="Hãy chọn một chế độ ở tab Đấu ngay để thử sức!"
              />
            </div>
          ) : (
            <div className="mt-3 divide-y divide-border">
              {historyQ.data!.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone={m.myRank === 1 ? 'lime' : 'neutral'}>Hạng #{m.myRank}</Badge>
                      <span className="font-bold text-text">
                        {m.mode === 'LISTENING_CHALLENGE' ? 'Listening Challenge' : 'Correct Dictation'}
                      </span>
                      <Badge tone="neutral">{m.difficulty}</Badge>
                      {m.isSolo && <Badge tone="info">Bot / Solo</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-text-muted">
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
        </Card>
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
  const room = useChallengeStore((s) => s.room);
  const setRoom = useChallengeStore((s) => s.setRoom);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const socket = getChallengeSocket();
    if (code) {
      socket.emit('room:join', { roomCode: code.toUpperCase() });
      api.challenge.getRoom(code).then(setRoom).catch(() => {});
    }
  }, [code, setRoom]);

  const isHost = room?.hostId === user?.id;
  const mePlayer = room?.players.find((p) => p.userId === user?.id);

  return (
    <FocusLayout
      title={`Phòng chờ #${code.toUpperCase()}`}
      onExit={() => {
        if (code) void api.challenge.leaveRoom(code).catch(() => {});
        navigate('/app/challenge');
      }}
    >
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-text-subtle">Mã phòng</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-mono text-3xl font-extrabold tracking-widest text-accent">
                  {code.toUpperCase()}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard?.writeText(code.toUpperCase());
                    setCopied(true);
                    pushToast({ title: 'Đã sao chép mã phòng!' });
                    setTimeout(() => setCopied(false), 1500);
                  }}
                >
                  {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            {room && (
              <div className="flex flex-wrap gap-2">
                <Badge tone="accent">{room.mode === 'LISTENING_CHALLENGE' ? 'Listening' : 'Dictation'}</Badge>
                <Badge tone="neutral">{room.difficulty}</Badge>
                <Badge tone="info">{room.questionCount} câu • {room.timeLimitSeconds}s</Badge>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-heading text-base font-bold text-text">
            Người chơi trong phòng ({room?.players.length ?? 0} / {room?.maxPlayers ?? 4})
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(room?.players ?? []).map((p) => (
              <div
                key={p.userId}
                className="flex items-center justify-between rounded-xl border border-border bg-bg p-3"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={p.displayName} avatarUrl={p.avatarUrl} size="sm" />
                  <div>
                    <p className="text-sm font-bold text-text">
                      {p.displayName} {p.isHost && <Badge tone="accent" className="ml-1">Host</Badge>}
                    </p>
                    <p className="text-xs text-text-subtle">Lv.{p.level}</p>
                  </div>
                </div>
                <Badge tone={p.isReady ? 'success' : 'neutral'}>
                  {p.isReady ? 'Ready' : 'Chờ...'}
                </Badge>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-text-muted">
              {(room?.players.length ?? 0) < 2
                ? 'Bạn có thể bắt đầu ngay để luyện tập cùng LexiBot (không cộng XP).'
                : 'Đủ người chơi — sẵn sàng tranh tài cộng +10 XP!'}
            </p>
            <div className="flex gap-2">
              {!isHost && (
                <Button
                  variant="outline"
                  onClick={() =>
                    getChallengeSocket().emit('room:ready', {
                      roomCode: code.toUpperCase(),
                      isReady: !(mePlayer?.isReady ?? false),
                    })
                  }
                >
                  {mePlayer?.isReady ? 'Hủy sẵn sàng' : 'Sẵn sàng'}
                </Button>
              )}
              {isHost && (
                <Button
                  variant="navy"
                  onClick={() =>
                    getChallengeSocket().emit('room:start', { roomCode: code.toUpperCase() })
                  }
                >
                  <Play className="h-4 w-4" /> Bắt đầu trận đấu
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>
    </FocusLayout>
  );
}

export function ChallengeMatchPage() {
  useChallengeSocketListeners();
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  const { speak } = useSpeech();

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

  // If user opens a finished match from history, fetch its result
  const historyDetailQ = useQuery({
    queryKey: queryKeys.challengeMatch(id),
    queryFn: () => api.challenge.matchDetail(id),
    enabled: Boolean(id) && !currentQuestion && !liveFinalResult && countdown === null,
  });

  const finalResult = liveFinalResult ?? (historyDetailQ.data?.endedAt ? historyDetailQ.data : null);

  // Sync timer ring from serverStartedAt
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

  // Result / Review screen
  if (finalResult) {
    return (
      <FocusLayout
        title="Kết quả trận đấu"
        progressPct={100}
        onExit={() => {
          resetChallenge();
          navigate('/app/challenge');
        }}
      >
        <div className="mx-auto w-full max-w-3xl space-y-5">
          <Card className="p-6 text-center">
            <Trophy className="mx-auto h-10 w-10 text-amber-500" />
            <h1 className="mt-2 font-heading text-2xl font-extrabold text-text">
              Trận đấu kết thúc!
            </h1>
            <div className="mt-2 flex justify-center gap-2">
              <Badge tone="accent">{finalResult.difficulty}</Badge>
              {finalResult.isSolo && (
                <Badge tone="info">Đấu cùng LexiBot (0 XP)</Badge>
              )}
              {finalResult.isFlagged && (
                <Badge tone="danger">Bị đánh dấu bất thường (0 XP)</Badge>
              )}
            </div>

            <div className="mt-6 space-y-2.5 text-left">
              {finalResult.players.map((p) => (
                <div
                  key={p.userId}
                  className={cn(
                    'flex items-center justify-between rounded-2xl border p-4',
                    p.rank === 1 ? 'border-amber-400/60 bg-amber-50/40 dark:bg-amber-500/10' : 'border-border bg-bg',
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-lg font-extrabold text-text-muted">#{p.rank}</span>
                    <Avatar name={p.displayName} avatarUrl={p.avatarUrl} size="sm" />
                    <div>
                      <p className="font-bold text-text">
                        {p.displayName} {p.isBot && <Badge tone="neutral">BOT</Badge>}
                      </p>
                      <p className="text-xs text-text-muted">
                        Đúng {p.correctCount} câu • TB {(p.avgResponseMs / 1000).toFixed(1)}s
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-heading text-lg font-extrabold text-accent tabular-nums">
                      {p.score} pts
                    </p>
                    {p.xpEarned > 0 && (
                      <p className="text-xs font-bold text-success">+{p.xpEarned} XP</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {finalResult.roomCode && (
                <Button
                  variant="navy"
                  onClick={() => {
                    getChallengeSocket().emit('rematch:request', { roomCode: finalResult.roomCode });
                  }}
                >
                  <RotateCcw className="h-4 w-4" /> Rematch
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => {
                  resetChallenge();
                  navigate('/app/challenge');
                }}
              >
                Về sảnh Thách đấu
              </Button>
            </div>
          </Card>

          {/* Review Answers */}
          {finalResult.review && finalResult.review.length > 0 && (
            <Card className="p-6">
              <h2 className="font-heading text-base font-bold text-text">Review đáp án & Thêm vào ôn tập</h2>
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
            </Card>
          )}
        </div>
      </FocusLayout>
    );
  }

  // Countdown Overlay
  if (countdown !== null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-navy-950 text-white">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-300">Trận đấu bắt đầu sau</p>
        <span className="mt-4 font-heading text-8xl font-extrabold text-lime-bright tabular-nums">
          {countdown}
        </span>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-sm text-text-muted">
        Đang đồng bộ câu hỏi từ server...
      </div>
    );
  }

  const pct = Math.round(((currentQuestion.index + (reveal ? 1 : 0)) / currentQuestion.total) * 100);

  return (
    <FocusLayout
      title={`Câu ${currentQuestion.index + 1} / ${currentQuestion.total}`}
      progressPct={pct}
      rightSlot={<TimerRing secondsLeft={secondsLeft} totalSeconds={currentQuestion.timeLimitSeconds} />}
      onExit={() => {
        resetChallenge();
        navigate('/app/challenge');
      }}
    >
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Question Card */}
        <Card className="lg:col-span-8 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="accent">
              {currentQuestion.mode === 'LISTENING_CHALLENGE' ? 'Listening Challenge' : 'Correct Dictation'}
            </Badge>
            <Badge tone="neutral">
              {currentQuestion.topic} • {currentQuestion.basePoints} pts
            </Badge>
          </div>

          <div className="text-center py-4">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => currentQuestion.promptText && speak(currentQuestion.promptText)}
            >
              <Volume2 className="h-5 w-5" /> Nghe lại Audio
            </Button>
            {currentQuestion.hint && (
              <p className="mt-2 text-xs text-text-subtle">Gợi ý: {currentQuestion.hint}</p>
            )}
          </div>

          {/* Options or Dictation Input */}
          {currentQuestion.mode === 'LISTENING_CHALLENGE' && currentQuestion.options ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {currentQuestion.options.map((opt) => {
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
                      'rounded-xl border p-3.5 text-left text-sm font-medium transition cursor-pointer',
                      isRight
                        ? 'border-success bg-success-soft text-success font-bold'
                        : isWrongPick
                          ? 'border-danger bg-danger-soft text-danger'
                          : isPicked
                            ? 'border-accent bg-accent-soft text-accent-fg'
                            : 'border-border hover:border-accent hover:bg-bg-subtle',
                    )}
                  >
                    {opt}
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
              />
              <Button type="submit" variant="navy" disabled={answeredCurrent || Boolean(reveal)}>
                Gửi
              </Button>
            </form>
          )}

          {answeredCurrent && !reveal && (
            <p className="text-center text-xs font-semibold text-accent">
              Đã ghi nhận câu trả lời — đang chờ đối thủ / hết giờ để công bố đáp án...
            </p>
          )}

          {reveal && (
            <div className="rounded-2xl border border-border bg-bg-subtle p-4 space-y-2">
              <p className="font-heading text-sm font-extrabold text-text">
                Đáp án: <span className="text-accent">{reveal.answer}</span>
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
        </Card>

        {/* Live Mini Scoreboard */}
        <Card className="lg:col-span-4 p-5">
          <h2 className="font-heading text-sm font-bold text-text">Bảng điểm trực tiếp</h2>
          <div className="mt-3 space-y-2">
            {scoreboard.length === 0 ? (
              <p className="text-xs text-text-subtle">Đang chờ kết thúc câu đầu tiên...</p>
            ) : (
              scoreboard.map((row) => (
                <div
                  key={row.userId}
                  className="flex items-center justify-between rounded-xl bg-bg-subtle px-3 py-2 text-sm"
                >
                  <span className="font-semibold text-text">
                    #{row.rank} {row.displayName} {row.isBot && <span className="text-[10px] text-accent">BOT</span>}
                  </span>
                  <span className="font-mono font-bold text-accent tabular-nums">{row.score}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </FocusLayout>
  );
}
