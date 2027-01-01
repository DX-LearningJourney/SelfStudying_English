import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Headphones,
  Lock,
  MicOff,
  PenTool,
  Play,
  SlidersHorizontal,
  Sparkles,
  Square,
  Unlock,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api/endpoints';
import { ApiError } from '../lib/api/client';
import { queryKeys } from '../lib/api/queryKeys';
import { LEVEL_LABELS } from '../lib/format';
import { useSpeech } from '../hooks/useSpeech';
import { useUiStore } from '../stores/useUiStore';
import { FocusLayout } from '../components/layout/FocusLayout';
import { ComingSoonCard, EmptyState, ErrorState } from '../components/shared/SharedComponents';
import { Badge, Button, Card, Input, Select, Skeleton, Tabs } from '../components/ui/primitives';
import { Dialog } from '../components/ui/overlay';
import type {
  ExamType,
  LevelType,
  ObjectiveSubmitResult,
  PracticeType,
  WritingSubmitResult,
} from '../types/entities';

export function PracticeHubPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialType = (searchParams.get('type') as PracticeType | null) ?? 'READING';
  const [type, setType] = useState<PracticeType>(initialType);
  const [exam, setExam] = useState<ExamType | ''>('');
  const [level, setLevel] = useState<LevelType | ''>('');

  const listQ = useQuery({
    queryKey: queryKeys.practice.list({ type, exam, level }),
    queryFn: () =>
      api.practice.list({
        type,
        exam: (exam || undefined) as ExamType | undefined,
        level: (level || undefined) as LevelType | undefined,
      }),
  });

  const routePrefix =
    type === 'READING'
      ? '/app/practice/reading'
      : type === 'LISTENING'
        ? '/app/practice/listening'
        : '/app/practice/writing';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-text sm:text-[28px]">
            Luyện tập 4 Kỹ năng
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Vận dụng từ vựng đã học vào Reading, Listening và Writing sát định dạng IELTS & TOEIC.
          </p>
        </div>
        <Link to="/app/practice/speaking">
          <Button variant="outline" size="sm">
            <MicOff className="h-4 w-4 text-accent" /> Speaking Assistant (Coming soon)
          </Button>
        </Link>
      </div>

      {/* 4 Skill Overview Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { key: 'READING' as const, title: 'Reading', desc: 'Đọc hiểu đoạn văn + giải thích đáp án', icon: BookOpen },
          { key: 'LISTENING' as const, title: 'Listening', desc: 'Nghe hội thoại/thông báo • khóa transcript', icon: Headphones },
          { key: 'WRITING' as const, title: 'Writing', desc: 'Viết Essay & Email • Tự đánh giá Rubric', icon: PenTool },
        ].map((sk) => {
          const Icon = sk.icon;
          const active = type === sk.key;
          return (
            <button
              key={sk.key}
              type="button"
              onClick={() => {
                setType(sk.key);
                setSearchParams({ type: sk.key });
              }}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                active ? 'border-accent bg-accent-soft/45' : 'border-border bg-surface hover:border-accent/60'
              }`}
            >
              <Icon className="h-5 w-5 text-accent" />
              <p className="mt-2 font-heading text-base font-bold text-text">{sk.title}</p>
              <p className="mt-0.5 text-xs text-text-muted">{sk.desc}</p>
            </button>
          );
        })}

        <Link
          to="/app/practice/speaking"
          className="rounded-2xl border border-dashed border-border-strong bg-bg-subtle/60 p-4 text-left hover:border-accent"
        >
          <div className="flex items-center justify-between">
            <MicOff className="h-5 w-5 text-text-subtle" />
            <Badge tone="accent">Coming soon</Badge>
          </div>
          <p className="mt-2 font-heading text-base font-bold text-text">Speaking</p>
          <p className="mt-0.5 text-xs text-text-muted">AI Speaking Assistant đang phát triển</p>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<PracticeType>
          value={type}
          onChange={(v) => {
            setType(v);
            setSearchParams({ type: v });
          }}
          tabs={[
            { value: 'READING', label: 'Reading (10)' },
            { value: 'LISTENING', label: 'Listening (10)' },
            { value: 'WRITING', label: 'Writing (5)' },
          ]}
        />

        <div className="flex items-center gap-2">
          <Select value={exam} onChange={(e) => setExam(e.target.value as ExamType | '')}>
            <option value="">Mọi kỳ thi</option>
            <option value="IELTS">IELTS</option>
            <option value="TOEIC">TOEIC</option>
            <option value="GENERAL">General</option>
          </Select>
          <Select value={level} onChange={(e) => setLevel(e.target.value as LevelType | '')}>
            <option value="">Mọi cấp độ</option>
            {(['BEGINNER', 'FOUNDATION', 'INTERMEDIATE', 'UPPER_INTERMEDIATE', 'ADVANCED'] as LevelType[]).map(
              (lv) => (
                <option key={lv} value={lv}>
                  {LEVEL_LABELS[lv]}
                </option>
              ),
            )}
          </Select>
        </div>
      </div>

      {/* Practice List */}
      {listQ.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : listQ.isError ? (
        <ErrorState onRetry={() => listQ.refetch()} />
      ) : (listQ.data ?? []).length === 0 ? (
        <EmptyState title="Không có bài luyện khớp bộ lọc" description="Thử chọn tất cả kỳ thi hoặc cấp độ." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {(listQ.data ?? []).map((item) => (
            <Card key={item.id} className="flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="accent">{item.exam}</Badge>
                    <Badge tone="neutral">{LEVEL_LABELS[item.level]}</Badge>
                    <Badge tone="neutral">{item.topic}</Badge>
                  </div>
                  {item.lastAttempt && (
                    <Badge tone="success">
                      <CheckCircle2 className="h-3 w-3" />{' '}
                      {item.lastAttempt.score !== null
                        ? `${item.lastAttempt.score}/${item.lastAttempt.maxScore}`
                        : 'Đã nộp'}
                    </Badge>
                  )}
                </div>
                <h3 className="mt-3 font-heading text-base font-bold text-text">{item.title}</h3>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <span className="flex items-center gap-1.5 text-xs text-text-muted">
                  <Clock className="h-3.5 w-3.5" /> {item.durationMinutes} phút
                  {item.questionCount > 0 && ` • ${item.questionCount} câu hỏi`}
                </span>
                <Link to={`${routePrefix}/${item.id}`}>
                  <Button size="sm" variant={item.lastAttempt ? 'outline' : 'navy'}>
                    {item.lastAttempt ? 'Làm lại' : 'Bắt đầu'}
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function useElapsedTimer(running: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  const formatted = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  return { seconds, formatted };
}

export function ReadingWorkspacePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base');
  const [mobileTab, setMobileTab] = useState<'passage' | 'questions'>('passage');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ObjectiveSubmitResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const detailQ = useQuery({
    queryKey: queryKeys.practice.detail(id),
    queryFn: () => api.practice.detail(id),
    enabled: Boolean(id),
  });

  const timer = useElapsedTimer(!result);

  if (detailQ.isLoading) {
    return (
      <FocusLayout title="Đang tải bài Reading..." onExit={() => navigate('/app/practice')}>
        <Skeleton className="h-96 w-full" />
      </FocusLayout>
    );
  }

  if (detailQ.isError || !detailQ.data) {
    return (
      <FocusLayout title="Lỗi tải bài" onExit={() => navigate('/app/practice')}>
        <ErrorState onRetry={() => detailQ.refetch()} />
      </FocusLayout>
    );
  }

  const item = detailQ.data;
  const paragraphs = (item.content.passage ?? '').split('\n\n');

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await api.practice.submitObjective(item.id, answers, timer.seconds);
      setResult(res);
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FocusLayout
      title={item.title}
      rightSlot={
        <div className="flex items-center gap-2">
          <Badge tone="neutral" className="font-mono tabular-nums">
            ⏱ {timer.formatted}
          </Badge>
          <button
            type="button"
            onClick={() =>
              setFontSize((f) => (f === 'sm' ? 'base' : f === 'base' ? 'lg' : 'sm'))
            }
            className="rounded-lg border border-border px-2 py-1 text-xs font-semibold text-text-muted hover:text-text cursor-pointer"
          >
            Cỡ chữ
          </button>
        </div>
      }
      onExit={() => navigate('/app/practice?type=READING')}
    >
      <div className="mb-3 md:hidden">
        <Tabs<'passage' | 'questions'>
          value={mobileTab}
          onChange={setMobileTab}
          tabs={[
            { value: 'passage', label: 'Bài đọc (Passage)' },
            { value: 'questions', label: `Câu hỏi (${item.questions.length})` },
          ]}
        />
      </div>

      {result && (
        <Card className="mb-5 border-accent/40 bg-accent-soft/35">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-heading text-lg font-extrabold text-text">
                Kết quả: {result.score} / {result.maxScore} câu đúng ({result.accuracy}%)
              </p>
              <p className="text-xs text-text-muted">Nhận được +{result.xpEarned} XP học tập hợp lệ.</p>
            </div>
            <Link to="/app/practice?type=READING">
              <Button size="sm" variant="navy">Bài Reading khác</Button>
            </Link>
          </div>
        </Card>
      )}

      <div className="grid flex-1 gap-5 md:grid-cols-12">
        {/* Passage */}
        <Card
          className={`md:col-span-6 overflow-y-auto ${
            mobileTab === 'questions' ? 'hidden md:block' : 'block'
          }`}
        >
          <div className="mb-3 flex items-center gap-2">
            <Badge tone="accent">{item.exam}</Badge>
            <Badge tone="neutral">{item.topic}</Badge>
          </div>
          <h1 className="font-heading text-xl font-extrabold text-text">{item.title}</h1>
          <div
            className={`mt-4 space-y-4 leading-relaxed text-text ${
              fontSize === 'sm' ? 'text-sm' : fontSize === 'lg' ? 'text-lg' : 'text-[15px]'
            }`}
          >
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </Card>

        {/* Questions */}
        <div
          className={`md:col-span-6 space-y-4 ${
            mobileTab === 'passage' ? 'hidden md:block' : 'block'
          }`}
        >
          {item.questions.map((q, idx) => {
            const resItem = result?.results.find((r) => r.id === q.id);
            return (
              <Card key={q.id} className="space-y-3">
                <p className="text-sm font-bold text-text">
                  Câu {idx + 1}. {q.prompt}
                </p>

                {q.options ? (
                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const checked = answers[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(result)}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-sm transition cursor-pointer ${
                            checked
                              ? 'border-accent bg-accent-soft/60 font-semibold'
                              : 'border-border hover:border-accent/50'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <Input
                    disabled={Boolean(result)}
                    value={answers[q.id] ?? ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Điền 1 từ tiếng Anh..."
                  />
                )}

                {resItem && (
                  <div
                    className={`rounded-xl p-3 text-xs ${
                      resItem.isCorrect ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
                    }`}
                  >
                    <p className="flex items-center gap-1.5 font-bold">
                      {resItem.isCorrect ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      Đáp án đúng: {resItem.correctAnswer}
                    </p>
                    <p className="mt-1 text-text-muted">{resItem.explanation}</p>
                  </div>
                )}
              </Card>
            );
          })}

          {!result && (
            <Button
              variant="navy"
              size="lg"
              className="w-full"
              loading={submitting}
              onClick={handleSubmit}
            >
              Nộp bài & Xem giải thích
            </Button>
          )}
        </div>
      </div>
    </FocusLayout>
  );
}

export function ListeningWorkspacePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { speak, stop, speakingText } = useSpeech();

  const [speed, setSpeed] = useState(1.0);
  const [replaysUsed, setReplaysUsed] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ObjectiveSubmitResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const detailQ = useQuery({
    queryKey: queryKeys.practice.detail(id),
    queryFn: () => api.practice.detail(id),
    enabled: Boolean(id),
  });

  const timer = useElapsedTimer(!result);

  if (detailQ.isLoading) {
    return (
      <FocusLayout title="Đang tải bài Listening..." onExit={() => navigate('/app/practice')}>
        <Skeleton className="h-96 w-full" />
      </FocusLayout>
    );
  }

  if (detailQ.isError || !detailQ.data) {
    return (
      <FocusLayout title="Lỗi tải bài" onExit={() => navigate('/app/practice')}>
        <ErrorState onRetry={() => detailQ.refetch()} />
      </FocusLayout>
    );
  }

  const item = detailQ.data;
  const maxReplays = item.content.maxReplays ?? 3;
  const script = item.content.audioScriptForTts ?? '';
  const isPlaying = speakingText === script && Boolean(script);

  const handlePlay = () => {
    if (isPlaying) {
      stop();
      return;
    }
    if (!result && replaysUsed >= maxReplays) return;
    if (!result) setReplaysUsed((c) => c + 1);
    speak(script, speed);
  };

  const handleSubmit = async () => {
    stop();
    setSubmitting(true);
    try {
      const res = await api.practice.submitObjective(item.id, answers, timer.seconds);
      setResult(res);
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FocusLayout
      title={item.title}
      rightSlot={<Badge tone="neutral" className="font-mono">⏱ {timer.formatted}</Badge>}
      onExit={() => {
        stop();
        navigate('/app/practice?type=LISTENING');
      }}
    >
      <div className="mx-auto w-full max-w-3xl space-y-5">
        {/* Audio Player Card */}
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Button
                variant={isPlaying ? 'danger' : 'navy'}
                size="lg"
                disabled={!isPlaying && !result && replaysUsed >= maxReplays}
                onClick={handlePlay}
              >
                {isPlaying ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? 'Dừng nghe' : 'Phát bài nghe'}
              </Button>
              <div>
                <p className="font-heading text-sm font-bold text-text">{item.title}</p>
                <p className="text-xs text-text-muted">
                  Số lượt nghe: {replaysUsed} / {result ? '∞' : maxReplays}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-text-muted">Tốc độ:</span>
              <Select
                value={String(speed)}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="h-9 text-xs"
              >
                <option value="0.75">0.75x</option>
                <option value="1">1.0x</option>
                <option value="1.25">1.25x</option>
              </Select>
            </div>
          </div>

          {/* Locked / Unlocked Transcript */}
          <div className="mt-4 rounded-xl border border-border bg-bg-subtle p-4">
            {!result ? (
              <div className="flex items-center gap-2.5 text-xs text-text-muted">
                <Lock className="h-4 w-4 text-accent" />
                <span>
                  <strong>Transcript đang khóa:</strong> Hãy hoàn thành và nộp câu trả lời bên dưới để mở khóa toàn văn bài nghe.
                </span>
              </div>
            ) : (
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase text-accent">
                  <Unlock className="h-3.5 w-3.5" /> Transcript đã mở khóa
                </p>
                <p className="text-sm leading-relaxed text-text">{result.transcript}</p>
              </div>
            )}
          </div>
        </Card>

        {result && (
          <Card className="border-accent/40 bg-accent-soft/35">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-heading text-lg font-extrabold">
                  Điểm số: {result.score}/{result.maxScore} ({result.accuracy}%) • +{result.xpEarned} XP
                </p>
              </div>
              <Link to="/app/practice?type=LISTENING">
                <Button size="sm" variant="navy">Bài Listening khác</Button>
              </Link>
            </div>
          </Card>
        )}

        {/* Questions */}
        <div className="space-y-4">
          {item.questions.map((q, idx) => {
            const resItem = result?.results.find((r) => r.id === q.id);
            return (
              <Card key={q.id} className="space-y-3">
                <p className="text-sm font-bold text-text">
                  Câu {idx + 1}. {q.prompt}
                </p>
                {q.options ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(result)}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={`rounded-xl border px-3.5 py-2.5 text-left text-sm cursor-pointer ${
                          answers[q.id] === opt
                            ? 'border-accent bg-accent-soft/60 font-semibold'
                            : 'border-border hover:border-accent/50'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <Input
                    disabled={Boolean(result)}
                    value={answers[q.id] ?? ''}
                    onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                    placeholder="Gõ từ bạn nghe được..."
                  />
                )}

                {resItem && (
                  <div
                    className={`rounded-xl p-3 text-xs ${
                      resItem.isCorrect ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
                    }`}
                  >
                    <strong>Đáp án: {resItem.correctAnswer}</strong> — {resItem.explanation}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        {!result && (
          <Button variant="navy" size="lg" className="w-full" loading={submitting} onClick={handleSubmit}>
            Nộp bài & Mở khóa Transcript
          </Button>
        )}
      </div>
    </FocusLayout>
  );
}

export function WritingWorkspacePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [text, setText] = useState('');
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [rubricOpen, setRubricOpen] = useState(false);
  const [selfScores, setSelfScores] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState<WritingSubmitResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const detailQ = useQuery({
    queryKey: queryKeys.practice.detail(id),
    queryFn: () => api.practice.detail(id),
    enabled: Boolean(id),
  });

  const timer = useElapsedTimer(!submitted);

  const wordCount = useMemo(
    () =>
      text
        .trim()
        .split(/\s+/)
        .filter(Boolean).length,
    [text],
  );

  if (detailQ.isLoading) {
    return (
      <FocusLayout title="Đang tải đề Writing..." onExit={() => navigate('/app/practice')}>
        <Skeleton className="h-96 w-full" />
      </FocusLayout>
    );
  }

  if (detailQ.isError || !detailQ.data) {
    return (
      <FocusLayout title="Lỗi tải đề" onExit={() => navigate('/app/practice')}>
        <ErrorState onRetry={() => detailQ.refetch()} />
      </FocusLayout>
    );
  }

  const item = detailQ.data;
  const minWords = item.content.minWords ?? 60;
  const targetWords = item.content.targetWords ?? 150;
  const checklist = item.content.checklist ?? [];
  const rubric = item.content.rubric ?? ['Task Response', 'Coherence', 'Lexical Resource', 'Grammar'];

  const handleSubmit = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await api.practice.submitWriting(item.id, text, timer.seconds);
      setSubmitted(res);
      pushToast({ title: `Đã lưu bài viết (+${res.xpEarned} XP)`, variant: 'success' });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Nộp bài thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FocusLayout
      title={item.title}
      rightSlot={
        <div className="flex items-center gap-2">
          <Badge tone="neutral" className="font-mono">⏱ {timer.formatted}</Badge>
          <Button variant="outline" size="sm" onClick={() => setRubricOpen(true)}>
            <SlidersHorizontal className="h-3.5 w-3.5" /> Rubric (Demo)
          </Button>
        </div>
      }
      onExit={() => navigate('/app/practice?type=WRITING')}
    >
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <Card>
            <div className="flex items-center gap-2">
              <Badge tone="accent">{item.exam}</Badge>
              <Badge tone="neutral">Tối thiểu {minWords} từ • Mục tiêu {targetWords} từ</Badge>
            </div>
            <h1 className="mt-2 font-heading text-lg font-extrabold text-text">{item.title}</h1>
            <p className="mt-2 rounded-xl bg-bg-subtle p-3.5 text-sm leading-relaxed text-text">
              {item.content.prompt}
            </p>
          </Card>

          {errorMsg && (
            <div className="rounded-xl bg-danger-soft p-3 text-xs font-semibold text-danger">
              {errorMsg}
            </div>
          )}

          {submitted && (
            <Card className="border-accent/40 bg-accent-soft/35">
              <p className="font-heading text-base font-extrabold text-text">
                Đã nộp thành công ({submitted.wordCount} từ • +{submitted.xpEarned} XP)
              </p>
              <p className="mt-1 text-xs text-text-muted">{submitted.message}</p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setRubricOpen(true)}>
                  Mở bảng Tự đánh giá (Demo)
                </Button>
                <Link to="/app/practice?type=WRITING">
                  <Button size="sm" variant="outline">Đề khác</Button>
                </Link>
              </div>
            </Card>
          )}

          <Card className="p-4">
            <textarea
              rows={13}
              disabled={Boolean(submitted)}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Bắt đầu viết bài của bạn tại đây..."
              className="w-full resize-y rounded-xl border border-border bg-bg p-4 text-sm leading-relaxed text-text focus:border-accent"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span
                className={`text-xs font-bold tabular-nums ${
                  wordCount >= minWords ? 'text-success' : 'text-text-muted'
                }`}
              >
                Số từ hiện tại: {wordCount} / {minWords} từ tối thiểu
              </span>
              {!submitted && (
                <Button variant="navy" loading={submitting} onClick={handleSubmit}>
                  Nộp bài Writing
                </Button>
              )}
            </div>
          </Card>
        </div>

        {/* Checklist Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <h2 className="font-heading text-sm font-bold text-text">Checklist trước khi nộp</h2>
            <p className="mt-0.5 text-xs text-text-muted">Tự rà soát bố cục và từ vựng học thuật.</p>
            <div className="mt-3 space-y-2.5">
              {checklist.map((c, idx) => (
                <label key={c} className="flex items-start gap-2.5 text-xs text-text cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(checkedItems[idx])}
                    onChange={(e) =>
                      setCheckedItems((prev) => ({ ...prev, [idx]: e.target.checked }))
                    }
                    className="mt-0.5 accent-[var(--color-accent)]"
                  />
                  <span>{c}</span>
                </label>
              ))}
            </div>
          </Card>

          <Card className="bg-bg-subtle/70">
            <Badge tone="warning">Lưu ý trung thực MVP</Badge>
            <p className="mt-2 text-xs leading-relaxed text-text-muted">
              Nền tảng <strong>không hiển thị điểm AI giả</strong>. Bạn có thể tự chấm bài theo khung tiêu chí
              Rubric mẫu ở nút <em>Rubric (Demo)</em> phía trên.
            </p>
          </Card>
        </div>
      </div>

      {/* Self-Assessment Rubric Dialog (Demo) */}
      <Dialog
        open={rubricOpen}
        onClose={() => setRubricOpen(false)}
        title="Khung Tự đánh giá Writing (Demo / Tự đánh giá)"
        description="Tự chấm mức độ đáp ứng từng tiêu chí từ 1–5 (chỉ mang tính tự phản tư, không phải điểm thi chính thức)."
      >
        <div className="space-y-4">
          {rubric.map((criterion) => (
            <div key={criterion} className="rounded-xl border border-border p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-text">{criterion}</span>
                <span className="font-mono text-xs text-accent">
                  {selfScores[criterion] ?? 3} / 5
                </span>
              </div>
              <div className="mt-2 flex gap-1.5">
                {[1, 2, 3, 4, 5].map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setSelfScores((p) => ({ ...p, [criterion]: lv }))}
                    className={`flex-1 rounded-lg border py-1 text-xs font-bold cursor-pointer ${
                      (selfScores[criterion] ?? 3) === lv
                        ? 'border-accent bg-accent-strong text-on-accent'
                        : 'border-border'
                    }`}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="flex justify-end">
            <Button onClick={() => setRubricOpen(false)}>Hoàn tất tự đánh giá</Button>
          </div>
        </div>
      </Dialog>
    </FocusLayout>
  );
}

export function SpeakingComingSoonPage() {
  const [selectedTopic, setSelectedTopic] = useState(0);
  const topics = [
    {
      part: 'IELTS Speaking Part 2',
      title: 'Describe a daily habit that improved your life',
      cues: ['What the habit is', 'When you started it', 'How you maintain it', 'Why it helps you'],
    },
    {
      part: 'IELTS Speaking Part 3',
      title: 'Sustainable Transport in Modern Cities',
      cues: ['How can cities encourage public transport?', 'Will electric buses replace private cars?'],
    },
    {
      part: 'TOEIC Speaking',
      title: 'Responding to a Workplace Schedule Change',
      cues: ['Acknowledge the change politely', 'Propose an alternative briefing slot'],
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/app/practice"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-text"
      >
        <ArrowLeft className="h-4 w-4" /> Quay lại Luyện tập 4 Kỹ năng
      </Link>

      <ComingSoonCard
        title="AI Speaking Assistant"
        description="Speaking AI Assistant is on the way. Practice tools will be available soon."
        features={[
          'Ghi âm & chuyển giọng nói thành văn bản (Speech-to-Text)',
          'Phân tích Fluency, Pronunciation, Lexical Resource & Grammar',
          'Chính sách bảo mật & quyền xóa bản ghi âm giọng nói minh bạch',
        ]}
      />

      <div className="grid gap-5 md:grid-cols-12">
        <Card className="md:col-span-6 space-y-3">
          <h2 className="font-heading text-base font-bold text-text">Xem trước chủ đề luyện nói mẫu</h2>
          {topics.map((t, i) => (
            <button
              key={t.title}
              type="button"
              onClick={() => setSelectedTopic(i)}
              className={`w-full rounded-xl border p-3.5 text-left transition cursor-pointer ${
                selectedTopic === i ? 'border-accent bg-accent-soft/40' : 'border-border'
              }`}
            >
              <Badge tone="neutral">{t.part}</Badge>
              <p className="mt-1.5 text-sm font-bold text-text">{t.title}</p>
            </button>
          ))}
        </Card>

        {/* Intentionally Disabled Microphone Studio */}
        <Card className="md:col-span-6 flex flex-col items-center justify-between bg-bg-subtle/60 p-6 text-center">
          <div className="w-full text-left">
            <Badge tone="accent">{topics[selectedTopic].part}</Badge>
            <h3 className="mt-2 font-heading text-base font-bold">{topics[selectedTopic].title}</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-text-muted">
              {topics[selectedTopic].cues.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>

          <div className="my-8 flex flex-col items-center">
            <div
              aria-disabled="true"
              className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-border-strong bg-surface text-text-subtle opacity-60"
            >
              <MicOff className="h-8 w-8" />
            </div>
            <Badge tone="neutral" className="mt-3">
              <Sparkles className="h-3 w-3" /> Microphone Disabled • Coming soon
            </Badge>
            <p className="mt-2 max-w-xs text-xs text-text-subtle">
              Tính năng thu âm và chấm phát âm AI đang được phát triển và chưa kích hoạt ở bản MVP.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
