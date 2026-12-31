import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { api } from '../lib/api/endpoints';
import { queryKeys } from '../lib/api/queryKeys';
import { formatDuration } from '../lib/format';
import { useSpeech } from '../hooks/useSpeech';
import { useThemeStore } from '../stores/useThemeStore';
import type {
  SessionCompleteResult,
  SrsRating,
  StartedSession,
  VocabularyItem,
} from '../types/entities';
import { FocusLayout } from '../components/layout/FocusLayout';
import { AudioButton, EmptyState } from '../components/shared/SharedComponents';
import { Badge, Button, Card, Input, Tabs } from '../components/ui/primitives';
import { cn } from '../lib/cn';

type RecallMode = 'flashcard' | 'mcq' | 'type' | 'matching' | 'fill_blank' | 'listening';

const SRS_BUTTONS: Array<{ rating: SrsRating; keyHint: string; label: string; interval: string; tone: string }> = [
  { rating: 'AGAIN', keyHint: '1', label: 'Again', interval: '< 10 phút', tone: 'border-danger/40 text-danger hover:bg-danger-soft' },
  { rating: 'HARD', keyHint: '2', label: 'Hard', interval: '1 ngày', tone: 'border-warning/40 text-warning hover:bg-warning-soft' },
  { rating: 'GOOD', keyHint: '3', label: 'Good', interval: '3–6 ngày', tone: 'border-accent/50 text-accent hover:bg-accent-soft' },
  { rating: 'EASY', keyHint: '4', label: 'Easy', interval: '7+ ngày', tone: 'border-success/40 text-success hover:bg-success-soft' },
];

function SessionRunner({
  initialSession,
  defaultMode = 'flashcard',
}: {
  initialSession: StartedSession;
  defaultMode?: RecallMode;
}) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { speak } = useSpeech();
  const autoplay = useThemeStore((s) => s.audioAutoplay);

  const [phase, setPhase] = useState<'intro' | 'active' | 'summary'>('intro');
  const [mode, setMode] = useState<RecallMode>(defaultMode);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [pickedLeft, setPickedLeft] = useState<string | null>(null);
  const [summary, setSummary] = useState<SessionCompleteResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const startedAtRef = useRef<number>(0);
  const cardShownAtRef = useRef<number>(0);

  const items = initialSession.items;
  const current = items[index] as VocabularyItem | undefined;

  const mcqOptions = useMemo(() => {
    if (!current) return [];
    const hash = (s: string) => {
      let h = 0;
      for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
      return h;
    };
    const pool = initialSession.distractors
      .filter((d) => d.id !== current.id && d.meaningVi !== current.meaningVi)
      .sort((a, b) => hash(current.id + a.id) - hash(current.id + b.id))
      .slice(0, 3);
    return [
      { label: current.meaningVi, word: current.word, correct: true },
      ...pool.map((p) => ({ label: p.meaningVi, word: p.word, correct: false })),
    ].sort((a, b) => hash(a.label + current.word) - hash(b.label + current.word));
  }, [current, initialSession.distractors]);

  const matchingPairs = useMemo(() => {
    const slice = items.slice(index, Math.min(items.length, index + 4));
    return {
      left: slice.map((i) => ({ id: i.id, text: i.word })),
      right: [...slice].reverse().map((i) => ({ id: i.id, text: i.meaningVi })),
    };
  }, [items, index]);

  useEffect(() => {
    if (phase === 'active' && current && autoplay) {
      speak(current.word);
    }
    cardShownAtRef.current = Date.now();
  }, [phase, index, current, autoplay, speak]);

  const finishSession = useCallback(async () => {
    setSubmitting(true);
    try {
      const dur = Math.max(20, Math.round((Date.now() - startedAtRef.current) / 1000));
      const res = await api.learning.completeSession(initialSession.sessionId, dur);
      setSummary(res);
      setPhase('summary');
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
      void qc.invalidateQueries({ queryKey: queryKeys.reviewDue });

      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reduced) {
        confetti({ particleCount: 65, spread: 70, origin: { y: 0.65 } });
      }
    } finally {
      setSubmitting(false);
    }
  }, [initialSession.sessionId, qc]);

  const handleRate = useCallback(
    async (rating: SrsRating) => {
      if (!current || submitting) return;
      setSubmitting(true);
      try {
        await api.learning.answerSession(initialSession.sessionId, {
          vocabularyId: current.id,
          rating,
          mode,
          responseMs: Date.now() - cardShownAtRef.current,
        });

        setFlipped(false);
        setRevealed(false);
        setTypedAnswer('');
        setSelectedOption(null);

        if (index + 1 < items.length) {
          setIndex((i) => i + 1);
        } else {
          await finishSession();
        }
      } finally {
        setSubmitting(false);
      }
    },
    [current, submitting, initialSession.sessionId, mode, index, items.length, finishSession],
  );

  // Keyboard shortcuts: Space to flip/reveal, 1-4 to rate, A to play audio
  useEffect(() => {
    if (phase !== 'active' || !current) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((v) => !v);
        setRevealed(true);
      } else if (e.key.toLowerCase() === 'a') {
        speak(current.word);
      } else if (flipped || revealed) {
        if (e.key === '1') void handleRate('AGAIN');
        if (e.key === '2') void handleRate('HARD');
        if (e.key === '3') void handleRate('GOOD');
        if (e.key === '4') void handleRate('EASY');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, current, flipped, revealed, speak, handleRate]);

  if (items.length === 0) {
    return (
      <FocusLayout title="Phiên học từ vựng" onExit={() => navigate('/app/dashboard')}>
        <EmptyState
          title="Không còn từ nào cần ôn ngay lúc này!"
          description="Bạn đã hoàn thành toàn bộ hàng đợi ôn tập hiện tại. Hãy chọn một khóa học để học thêm từ mới."
          action={
            <Link to="/app/vocabulary">
              <Button variant="primary">Khám phá Kho từ vựng</Button>
            </Link>
          }
        />
      </FocusLayout>
    );
  }

  if (phase === 'intro') {
    return (
      <FocusLayout title="Chuẩn bị phiên học" onExit={() => navigate('/app/dashboard')}>
        <div className="mx-auto my-auto w-full max-w-lg">
          <Card className="p-6 sm:p-8 text-center">
            <Badge tone="accent" className="mb-3">
              <Sparkles className="h-3.5 w-3.5" /> Micro-learning Session
            </Badge>
            <h1 className="font-heading text-2xl font-extrabold text-text">
              Sẵn sàng cho phiên học {items.length} từ?
            </h1>
            <p className="mt-2 text-sm text-text-muted">
              Gồm <strong>{initialSession.newCount} từ mới</strong> và{' '}
              <strong>{initialSession.reviewCount} từ ôn tập</strong> • Thời lượng ước tính{' '}
              <strong>~{Math.max(3, Math.round(items.length * 0.6))} phút</strong>.
            </p>

            <div className="mt-6 text-left">
              <p className="mb-2 text-xs font-semibold text-text-muted">Chọn chế độ Active Recall:</p>
              <Tabs<RecallMode>
                value={mode}
                onChange={setMode}
                className="w-full justify-center"
                tabs={[
                  { value: 'flashcard', label: 'Flashcard' },
                  { value: 'mcq', label: 'Trắc nghiệm' },
                  { value: 'type', label: 'Gõ từ' },
                  { value: 'fill_blank', label: 'Điền câu' },
                  { value: 'listening', label: 'Nghe nhận diện' },
                  { value: 'matching', label: 'Nối cặp' },
                ]}
              />
            </div>

            <Button
              variant="navy"
              size="lg"
              className="mt-7 w-full"
              onClick={() => {
                startedAtRef.current = Date.now();
                setPhase('active');
              }}
            >
              Bắt đầu ngay <ArrowRight className="h-4 w-4" />
            </Button>
          </Card>
        </div>
      </FocusLayout>
    );
  }

  if (phase === 'summary' && summary) {
    return (
      <FocusLayout title="Tổng kết phiên học" progressPct={100} onExit={() => navigate('/app/dashboard')}>
        <div className="mx-auto my-auto w-full max-w-xl space-y-5">
          <Card className="p-6 sm:p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lime-soft text-lime-fg">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-extrabold text-text">
              Hoàn thành phiên học xuất sắc!
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Lịch ôn tập Spaced Repetition của bạn đã được cập nhật.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl bg-bg-subtle p-3">
                <p className="text-xs text-text-subtle">Số từ đã học</p>
                <p className="mt-1 font-heading text-xl font-extrabold tabular-nums">{summary.itemsReviewed}</p>
              </div>
              <div className="rounded-2xl bg-bg-subtle p-3">
                <p className="text-xs text-text-subtle">Độ chính xác</p>
                <p className="mt-1 font-heading text-xl font-extrabold text-accent tabular-nums">
                  {Math.round(summary.accuracy)}%
                </p>
              </div>
              <div className="rounded-2xl bg-accent-soft/60 p-3">
                <p className="text-xs text-accent-fg">XP nhận được</p>
                <p className="mt-1 font-heading text-xl font-extrabold text-accent-fg tabular-nums">
                  +{summary.xpEarned} XP
                </p>
              </div>
              <div className="rounded-2xl bg-lime-soft/70 p-3">
                <p className="text-xs text-lime-fg">Streak</p>
                <p className="mt-1 flex items-center justify-center gap-1 font-heading text-xl font-extrabold text-lime-fg tabular-nums">
                  <Flame className="h-4 w-4 fill-current" /> {summary.streak?.current ?? 1}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs text-text-subtle">
              Thời gian hoàn thành: {formatDuration(summary.durationSeconds)}
            </p>

            {summary.wordsToReview && summary.wordsToReview.length > 0 && (
              <div className="mt-6 text-left">
                <p className="text-xs font-semibold text-text-muted">Các từ sẽ được nhắc ôn lại sớm:</p>
                <div className="mt-2 space-y-1.5">
                  {summary.wordsToReview.map((w) => (
                    <div key={w.id} className="flex items-center justify-between rounded-xl bg-bg-subtle px-3 py-2 text-xs">
                      <span className="font-bold text-text">{w.word} <span className="font-mono font-normal text-text-subtle">{w.ipa}</span></span>
                      <span className="text-text-muted">{w.meaningVi}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/app/dashboard">
                <Button variant="navy" size="md">Về Dashboard</Button>
              </Link>
              <Link to="/app/vocabulary">
                <Button variant="outline" size="md">
                  <RotateCcw className="h-4 w-4" /> Học tiếp bộ khác
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </FocusLayout>
    );
  }

  if (!current) return null;
  const pct = Math.round(((index + (revealed || flipped ? 0.5 : 0)) / items.length) * 100);
  const exampleEn = current.examples[0]?.en ?? `Example with ${current.word}.`;
  const blankSentence = exampleEn.replace(new RegExp(current.word, 'i'), '_______');

  return (
    <FocusLayout
      title={`Từ ${index + 1} / ${items.length}`}
      progressPct={pct}
      rightSlot={
        <Tabs<RecallMode>
          value={mode}
          onChange={(m) => {
            setMode(m);
            setFlipped(false);
            setRevealed(false);
            setSelectedOption(null);
            setTypedAnswer('');
          }}
          tabs={[
            { value: 'flashcard', label: 'Thẻ' },
            { value: 'mcq', label: 'MCQ' },
            { value: 'type', label: 'Gõ' },
            { value: 'fill_blank', label: 'Điền' },
            { value: 'listening', label: 'Nghe' },
            { value: 'matching', label: 'Nối' },
          ]}
        />
      }
      onExit={() => navigate('/app/dashboard')}
    >
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-5">
        {/* 1. FLASHCARD MODE */}
        {mode === 'flashcard' && (
          <div
            onClick={() => {
              setFlipped((v) => !v);
              setRevealed(true);
            }}
            className="cursor-pointer"
          >
            <Card className="min-h-[300px] flex flex-col justify-between p-7 sm:p-9 hover:border-accent">
              <div className="flex items-center justify-between">
                <Badge tone={current.isNewInSession ? 'accent' : 'info'}>
                  {current.isNewInSession ? 'Từ mới' : 'Ôn tập SRS'}
                </Badge>
                <AudioButton text={current.word} label="Phát âm (A)" />
              </div>

              {!flipped ? (
                <div className="my-8 text-center">
                  <h2 className="font-heading text-4xl font-extrabold text-text">{current.word}</h2>
                  <p className="mt-2 font-mono text-base text-accent">
                    {current.ipa} • <span className="font-sans italic text-text-muted">{current.partOfSpeech}</span>
                  </p>
                  {current.collocations.length > 0 && (
                    <p className="mt-4 text-sm text-text-muted">
                      Collocations: <strong>{current.collocations.join(' • ')}</strong>
                    </p>
                  )}
                </div>
              ) : (
                <div className="my-6 space-y-3">
                  <p className="font-heading text-2xl font-extrabold text-accent">{current.meaningVi}</p>
                  <p className="text-sm text-text">{current.definitionEn}</p>
                  {current.examples[0] && (
                    <div className="rounded-xl bg-bg-subtle p-3.5 text-sm">
                      <p className="font-medium text-text">“{current.examples[0].en}”</p>
                      <p className="mt-0.5 text-xs text-text-muted">{current.examples[0].vi}</p>
                    </div>
                  )}
                </div>
              )}

              <p className="text-center text-xs text-text-subtle">
                {flipped ? 'Đánh giá mức độ nhớ bên dưới (phím 1–4)' : 'Nhấn thẻ hoặc phím Space để lật xem nghĩa'}
              </p>
            </Card>
          </div>
        )}

        {/* 2. MCQ & 5. LISTENING RECOGNITION */}
        {(mode === 'mcq' || mode === 'listening') && (
          <Card className="p-6 sm:p-8 space-y-5">
            <div className="text-center">
              <Badge tone="accent">
                {mode === 'listening' ? 'Nghe và chọn nghĩa đúng' : 'Chọn nghĩa tiếng Việt đúng'}
              </Badge>
              {mode === 'listening' ? (
                <div className="mt-5 flex flex-col items-center gap-2">
                  <Button variant="secondary" size="lg" onClick={() => speak(current.word)}>
                    <Volume2 className="h-5 w-5" /> Nghe lại từ vựng
                  </Button>
                  <span className="text-xs text-text-subtle">Gợi ý từ loại: {current.partOfSpeech}</span>
                </div>
              ) : (
                <div className="mt-4">
                  <h2 className="font-heading text-3xl font-extrabold">{current.word}</h2>
                  <p className="font-mono text-sm text-text-subtle">{current.ipa} ({current.partOfSpeech})</p>
                </div>
              )}
            </div>

            <div className="grid gap-2.5">
              {mcqOptions.map((opt) => {
                const chosen = selectedOption === opt.label;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    disabled={revealed}
                    onClick={() => {
                      setSelectedOption(opt.label);
                      setRevealed(true);
                    }}
                    className={cn(
                      'rounded-xl border p-3.5 text-left text-sm font-medium transition cursor-pointer',
                      revealed && opt.correct
                        ? 'border-success bg-success-soft text-success font-bold'
                        : chosen && !opt.correct
                          ? 'border-danger bg-danger-soft text-danger'
                          : 'border-border hover:border-accent hover:bg-bg-subtle',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </Card>
        )}

        {/* 3. TYPE THE ANSWER & 4. FILL IN THE BLANK */}
        {(mode === 'type' || mode === 'fill_blank') && (
          <Card className="p-6 sm:p-8 space-y-5">
            <div>
              <Badge tone="accent">
                {mode === 'type' ? 'Gõ chính xác từ tiếng Anh' : 'Điền từ còn thiếu vào ngữ cảnh'}
              </Badge>
              <p className="mt-3 font-heading text-lg font-bold text-text">{current.meaningVi}</p>
              <p className="text-xs italic text-text-muted">
                ({current.partOfSpeech}) — {current.definitionEn}
              </p>
              {mode === 'fill_blank' && (
                <p className="mt-3 rounded-xl bg-bg-subtle p-3.5 text-sm font-medium text-text">
                  “{blankSentence}”
                </p>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setRevealed(true);
              }}
              className="flex gap-2"
            >
              <Input
                autoFocus
                value={typedAnswer}
                disabled={revealed}
                onChange={(e) => setTypedAnswer(e.target.value)}
                placeholder={`Bắt đầu bằng "${current.word[0]}" (${current.word.length} ký tự)...`}
              />
              {!revealed && (
                <Button type="submit" variant="navy">
                  Kiểm tra
                </Button>
              )}
            </form>

            {revealed && (
              <div
                className={cn(
                  'rounded-xl p-3.5 text-sm',
                  typedAnswer.trim().toLowerCase() === current.word.toLowerCase()
                    ? 'bg-success-soft text-success'
                    : 'bg-warning-soft text-text',
                )}
              >
                Đáp án đúng: <strong className="font-mono">{current.word}</strong> ({current.ipa})
              </div>
            )}
          </Card>
        )}

        {/* 6. MATCHING PAIRS */}
        {mode === 'matching' && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Badge tone="accent">Nối từ tiếng Anh với nghĩa tương ứng</Badge>
              <span className="text-xs text-text-muted">
                Đã nối {matchedIds.length} / {matchingPairs.left.length}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                {matchingPairs.left.map((l) => {
                  const done = matchedIds.includes(l.id);
                  return (
                    <button
                      key={l.id}
                      type="button"
                      disabled={done}
                      onClick={() => setPickedLeft(l.id)}
                      className={cn(
                        'w-full rounded-xl border p-3 text-left text-sm font-bold cursor-pointer',
                        done
                          ? 'border-success/30 bg-success-soft/50 text-success opacity-60'
                          : pickedLeft === l.id
                            ? 'border-accent bg-accent-soft text-accent-fg'
                            : 'border-border hover:bg-bg-subtle',
                      )}
                    >
                      {l.text}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2">
                {matchingPairs.right.map((r) => {
                  const done = matchedIds.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      disabled={done}
                      onClick={() => {
                        if (!pickedLeft) return;
                        if (pickedLeft === r.id) {
                          const next = [...matchedIds, r.id];
                          setMatchedIds(next);
                          setPickedLeft(null);
                          if (next.length >= matchingPairs.left.length) {
                            setRevealed(true);
                            setMatchedIds([]);
                          }
                        } else {
                          setPickedLeft(null);
                        }
                      }}
                      className={cn(
                        'w-full rounded-xl border p-3 text-left text-xs font-medium cursor-pointer',
                        done
                          ? 'border-success/30 bg-success-soft/50 text-success opacity-60'
                          : 'border-border hover:bg-bg-subtle',
                      )}
                    >
                      {r.text}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        )}

        {/* SRS Rating Bar */}
        {(flipped || revealed) && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {SRS_BUTTONS.map((btn) => (
              <button
                key={btn.rating}
                type="button"
                disabled={submitting}
                onClick={() => handleRate(btn.rating)}
                className={cn(
                  'flex flex-col items-center rounded-2xl border bg-surface py-3 px-2 transition cursor-pointer disabled:opacity-50',
                  btn.tone,
                )}
              >
                <span className="text-sm font-extrabold">
                  {btn.label} <span className="text-xs font-normal opacity-70">({btn.keyHint})</span>
                </span>
                <span className="mt-0.5 text-[11px] opacity-80">{btn.interval}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </FocusLayout>
  );
}

export function LearnSessionPage() {
  const { sessionId = '' } = useParams();
  const location = useLocation();
  const stateSession = (location.state as { session?: StartedSession } | null)?.session;
  const [fallbackSession, setFallbackSession] = useState<StartedSession | null>(null);
  const [loading, setLoading] = useState(!stateSession);

  useEffect(() => {
    if (stateSession) return;
    let active = true;
    (async () => {
      try {
        const s = await api.learning.startSession({ type: 'MIXED', newCount: 8, reviewCount: 6 });
        if (active) setFallbackSession(s);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [stateSession, sessionId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-sm text-text-muted">
        Đang chuẩn bị thẻ từ vựng...
      </div>
    );
  }

  const session = stateSession ?? fallbackSession;
  if (!session) return null;
  return <SessionRunner initialSession={session} />;
}

export function ReviewSessionPage() {
  const [session, setSession] = useState<StartedSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const s = await api.learning.startSession({ type: 'REVIEW', newCount: 0, reviewCount: 20 });
        if (active) setSession(s);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-sm text-text-muted">
        Đang tải hàng đợi từ đến hạn ôn tập...
      </div>
    );
  }

  return <SessionRunner initialSession={session} />;
}
