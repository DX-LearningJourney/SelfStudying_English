import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api/endpoints';
import { queryKeys } from '../lib/api/queryKeys';
import { LEVEL_LABELS, STATUS_META } from '../lib/format';
import type { ExamType, LevelType, VocabStatus } from '../types/entities';
import { AudioButton, EmptyState, ErrorState } from '../components/shared/SharedComponents';
import { Badge, Button, Card, Input, Progress, Select, Skeleton, Tabs } from '../components/ui/primitives';
import { useUiStore } from '../stores/useUiStore';
import { cn } from '../lib/cn';

type VocabTab = 'IELTS' | 'TOEIC' | 'GENERAL' | 'SKILL' | 'SAVED';

export function VocabularyLibraryPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQ = searchParams.get('q') ?? '';

  const [tab, setTab] = useState<VocabTab>('IELTS');
  const [q, setQ] = useState(initialQ);
  const [level, setLevel] = useState<string>('');
  const [skill, setSkill] = useState<string>('');
  const [status, setStatus] = useState<string>('');
  const [startingId, setStartingId] = useState<string | null>(null);

  const examFilter: ExamType | undefined =
    tab === 'IELTS' || tab === 'TOEIC' || tab === 'GENERAL' ? tab : undefined;

  const coursesQ = useQuery({
    queryKey: queryKeys.courses({ exam: examFilter, level: level || undefined }),
    queryFn: () =>
      api.vocabulary.courses({
        exam: examFilter,
        level: (level as LevelType) || undefined,
      }),
    enabled: tab !== 'SAVED' && tab !== 'SKILL',
  });

  const showWordsView =
    tab === 'SAVED' || tab === 'SKILL' || Boolean(q.trim()) || Boolean(status) || Boolean(skill);

  const wordsQ = useQuery({
    queryKey: queryKeys.words({
      q: q.trim(),
      exam: examFilter,
      level,
      skill: tab === 'SKILL' ? skill || 'WRITING' : skill,
      status,
      saved: tab === 'SAVED',
    }),
    queryFn: () =>
      api.vocabulary.words({
        q: q.trim() || undefined,
        exam: examFilter,
        level: (level as LevelType) || undefined,
        skill: tab === 'SKILL' ? skill || 'WRITING' : skill || undefined,
        status: (status as VocabStatus) || undefined,
        saved: tab === 'SAVED' || undefined,
        limit: 40,
      }),
    enabled: showWordsView,
  });

  const startCourseSession = async (courseId: string) => {
    setStartingId(courseId);
    try {
      const s = await api.learning.startSession({
        courseId,
        type: 'MIXED',
        newCount: 8,
        reviewCount: 6,
      });
      navigate(`/app/learn/${s.sessionId}`, { state: { session: s } });
    } finally {
      setStartingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-text">Kho từ vựng</h1>
          <p className="mt-1 text-sm text-text-muted">
            Chọn lộ trình theo kỳ thi IELTS, TOEIC, General hoặc lọc theo kỹ năng & trạng thái nhớ.
          </p>
        </div>
        <Link to="/app/review">
          <Button variant="secondary" size="sm">
            <Sparkles className="h-4 w-4" /> Vào phiên Ôn tập hôm nay
          </Button>
        </Link>
      </div>

      {/* Tabs + Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
        <Tabs<VocabTab>
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'IELTS', label: 'IELTS' },
            { value: 'TOEIC', label: 'TOEIC' },
            { value: 'GENERAL', label: 'General English' },
            { value: 'SKILL', label: 'Theo kỹ năng' },
            { value: 'SAVED', label: 'Từ đã lưu' },
          ]}
        />

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm từ hoặc nghĩa..."
              className="pl-9"
            />
          </div>

          <Select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Lọc theo cấp độ">
            <option value="">Tất cả cấp độ</option>
            <option value="BEGINNER">Beginner</option>
            <option value="FOUNDATION">Foundation</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="UPPER_INTERMEDIATE">Upper-Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </Select>

          <Select value={skill} onChange={(e) => setSkill(e.target.value)} aria-label="Lọc theo kỹ năng">
            <option value="">Tất cả kỹ năng</option>
            <option value="READING">Reading</option>
            <option value="LISTENING">Listening</option>
            <option value="WRITING">Writing</option>
            <option value="SPEAKING">Speaking</option>
          </Select>

          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc theo trạng thái">
            <option value="">Tất cả trạng thái</option>
            <option value="NEW">Mới (New)</option>
            <option value="LEARNING">Đang học (Learning)</option>
            <option value="REVIEW">Đến hạn (Review)</option>
            <option value="MASTERED">Thành thạo (Mastered)</option>
            <option value="DIFFICULT">Từ khó (Difficult)</option>
          </Select>
        </div>
      </div>

      {/* Courses Grid */}
      {tab !== 'SAVED' && tab !== 'SKILL' && !q.trim() && !status && !skill && (
        <div>
          {coursesQ.isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-52" />
              <Skeleton className="h-52" />
              <Skeleton className="h-52" />
            </div>
          ) : coursesQ.isError ? (
            <ErrorState onRetry={() => coursesQ.refetch()} />
          ) : (coursesQ.data ?? []).length === 0 ? (
            <EmptyState
              title="Không có bộ từ phù hợp"
              description="Hãy thử bỏ bớt bộ lọc cấp độ để xem toàn bộ khóa học."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {coursesQ.data!.map((c) => (
                <Card key={c.id} className="flex flex-col justify-between hover:-translate-y-0.5 transition-transform">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="accent">{c.exam}</Badge>
                      <Badge tone="neutral">{LEVEL_LABELS[c.level]}</Badge>
                    </div>
                    <Link to={`/app/vocabulary/${c.slug}`}>
                      <h2 className="mt-3 font-heading text-lg font-extrabold text-text hover:text-accent">
                        {c.title}
                      </h2>
                    </Link>
                    <p className="mt-1.5 text-sm text-text-muted line-clamp-2">{c.description}</p>

                    <div className="mt-4 flex items-center gap-4 text-xs text-text-subtle">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5" /> {c.topicCount} chủ đề • {c.totalWords} từ
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> ~{c.estMinutes}p
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-border">
                    <div className="mb-1.5 flex justify-between text-xs font-medium tabular-nums">
                      <span className="text-text-muted">
                        {c.learnedWords} / {c.totalWords} words
                      </span>
                      <span className="font-bold text-accent">{c.progressPct}%</span>
                    </div>
                    <Progress value={c.progressPct} label={`Tiến độ ${c.title}`} />
                    <div className="mt-4 flex gap-2">
                      <Link to={`/app/vocabulary/${c.slug}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          Xem từ vựng
                        </Button>
                      </Link>
                      <Button
                        variant="navy"
                        size="sm"
                        loading={startingId === c.id}
                        onClick={() => startCourseSession(c.id)}
                      >
                        Continue <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filtered Words List */}
      {showWordsView && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold">
              Danh sách từ vựng ({wordsQ.data?.meta.total ?? 0})
            </h2>
            {(q || status || skill) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQ('');
                  setStatus('');
                  setSkill('');
                }}
              >
                Xóa bộ lọc
              </Button>
            )}
          </div>

          {wordsQ.isLoading ? (
            <div className="grid gap-3 md:grid-cols-2">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          ) : (wordsQ.data?.data.length ?? 0) === 0 ? (
            <EmptyState
              title="Chưa tìm thấy từ vựng nào"
              description={
                tab === 'SAVED'
                  ? 'Bạn chưa lưu từ vựng nào. Nhấn biểu tượng Bookmark ở trang chi tiết từ để lưu.'
                  : 'Hãy thử từ khóa hoặc bộ lọc khác.'
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {wordsQ.data!.data.map((w) => {
                const st = STATUS_META[w.userState.status];
                return (
                  <Card key={w.id} className="flex items-center justify-between gap-3 py-3.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/app/vocabulary/word/${w.id}`}
                          className="font-heading text-base font-extrabold text-text hover:text-accent"
                        >
                          {w.word}
                        </Link>
                        <span className="font-mono text-xs text-text-subtle">{w.ipa}</span>
                        <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', st.className)}>
                          {st.label}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm text-text-muted">
                        <span className="italic text-text-subtle">({w.partOfSpeech})</span> {w.meaningVi}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <AudioButton text={w.word} />
                      <Link to={`/app/vocabulary/word/${w.id}`}>
                        <Button variant="ghost" size="sm">Chi tiết</Button>
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CourseDetailPage() {
  const { courseId = '' } = useParams();
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);

  const courseQ = useQuery({
    queryKey: queryKeys.course(courseId),
    queryFn: () => api.vocabulary.courseDetail(courseId),
    enabled: Boolean(courseId),
  });

  if (courseQ.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (courseQ.isError || !courseQ.data) {
    return <ErrorState onRetry={() => courseQ.refetch()} />;
  }

  const course = courseQ.data;
  const allWords = course.topics.flatMap((t) => t.items);
  const learned = allWords.filter((w) => w.userState.status !== 'NEW').length;
  const pct = allWords.length > 0 ? Math.round((learned / allWords.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <Link to="/app/vocabulary" className="inline-flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-text">
        <ArrowLeft className="h-4 w-4" /> Quay lại Kho từ vựng
      </Link>

      <Card className="p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="accent">{course.exam}</Badge>
              <Badge tone="neutral">{LEVEL_LABELS[course.level]}</Badge>
            </div>
            <h1 className="mt-2 font-heading text-2xl font-extrabold text-text">{course.title}</h1>
            <p className="mt-1 max-w-2xl text-sm text-text-muted">{course.description}</p>
          </div>
          <Button
            variant="navy"
            size="lg"
            loading={starting}
            onClick={async () => {
              setStarting(true);
              try {
                const s = await api.learning.startSession({
                  courseId: course.id,
                  type: 'MIXED',
                  newCount: 10,
                  reviewCount: 8,
                });
                navigate(`/app/learn/${s.sessionId}`, { state: { session: s } });
              } finally {
                setStarting(false);
              }
            }}
          >
            <Sparkles className="h-4 w-4" /> Bắt đầu phiên học (10 mới + 8 ôn)
          </Button>
        </div>

        <div className="mt-5 max-w-md">
          <div className="mb-1 flex justify-between text-xs font-semibold tabular-nums">
            <span>Tiến độ bộ từ: {learned} / {allWords.length} từ</span>
            <span className="text-accent">{pct}%</span>
          </div>
          <Progress value={pct} />
        </div>
      </Card>

      {/* Topics list */}
      <div className="space-y-5">
        {course.topics.map((topic) => (
          <Card key={topic.id}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-text">{topic.title}</h2>
              <Badge tone="neutral">{topic.items.length} từ</Badge>
            </div>

            <div className="divide-y divide-border">
              {topic.items.map((w) => {
                const st = STATUS_META[w.userState.status];
                return (
                  <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/app/vocabulary/word/${w.id}`}
                          className="font-heading text-base font-bold text-text hover:text-accent"
                        >
                          {w.word}
                        </Link>
                        <span className="font-mono text-xs text-text-subtle">{w.ipa}</span>
                        <span className="text-xs italic text-text-subtle">{w.partOfSpeech}</span>
                        <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', st.className)}>
                          {st.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm text-text-muted">{w.meaningVi}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <AudioButton text={w.word} />
                      <Link to={`/app/vocabulary/word/${w.id}`}>
                        <Button variant="outline" size="sm">Học chi tiết</Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function WordDetailPage() {
  const { wordId = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const [audioRate, setAudioRate] = useState(1.0);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [quizChoice, setQuizChoice] = useState<string | null>(null);

  const wordQ = useQuery({
    queryKey: queryKeys.word(wordId),
    queryFn: () => api.vocabulary.wordDetail(wordId),
    enabled: Boolean(wordId),
  });

  const note = noteDraft ?? wordQ.data?.userState.note ?? '';
  const setNote = (v: string) => setNoteDraft(v);

  const patchMut = useMutation({
    mutationFn: (body: { isSaved?: boolean; note?: string | null; status?: VocabStatus; markLearned?: boolean }) =>
      api.vocabulary.updateWordState(wordId, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.word(wordId) });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    },
  });

  if (wordQ.isLoading) return <Skeleton className="h-96 w-full" />;
  if (wordQ.isError || !wordQ.data) return <ErrorState onRetry={() => wordQ.refetch()} />;

  const w = wordQ.data;
  const st = STATUS_META[w.userState.status];
  const exampleSentence = w.examples[0]?.en ?? `We should focus on ${w.word}.`;
  const blankedSentence = exampleSentence.replace(new RegExp(w.word, 'i'), '_____');
  const quizOptions = [w.word, ...(w.synonyms.slice(0, 2)), 'alternative'].slice(0, 3);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-text cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" /> Quay lại
      </button>

      {/* Main Headword Card */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {w.examTags.map((ex) => (
                <Badge key={ex} tone="accent">{ex}</Badge>
              ))}
              <Badge tone="neutral">{LEVEL_LABELS[w.level]}</Badge>
              <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', st.className)}>
                {st.label}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <h1 className="font-heading text-3xl font-extrabold text-text sm:text-4xl">{w.word}</h1>
              <span className="text-base italic text-text-muted">({w.partOfSpeech})</span>
              <span className="font-mono text-base text-accent">{w.ipa}</span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <AudioButton text={w.word} rate={audioRate} label="Nghe phát âm" size="md" />
              {([0.75, 1.0, 1.25] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setAudioRate(r)}
                  className={cn(
                    'rounded-lg px-2 py-1 font-mono text-xs font-semibold cursor-pointer',
                    audioRate === r ? 'bg-accent-strong text-on-accent' : 'bg-bg-subtle text-text-muted',
                  )}
                >
                  {r}x
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant={w.userState.isSaved ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => {
                patchMut.mutate({ isSaved: !w.userState.isSaved });
                pushToast({
                  title: !w.userState.isSaved ? 'Đã lưu từ vựng' : 'Đã bỏ lưu',
                });
              }}
            >
              <Bookmark className={cn('h-4 w-4', w.userState.isSaved && 'fill-current')} />
              {w.userState.isSaved ? 'Đã lưu' : 'Save'}
            </Button>

            <Button
              variant={w.userState.status === 'DIFFICULT' ? 'danger' : 'outline'}
              size="sm"
              onClick={() => {
                const next: VocabStatus = w.userState.status === 'DIFFICULT' ? 'LEARNING' : 'DIFFICULT';
                patchMut.mutate({ status: next });
                pushToast({
                  title: next === 'DIFFICULT' ? 'Đã đánh dấu Từ khó (ưu tiên ôn tập)' : 'Đã bỏ đánh dấu Từ khó',
                });
              }}
            >
              <AlertTriangle className="h-4 w-4" /> Difficult
            </Button>

            <Button
              variant="navy"
              size="sm"
              onClick={() => {
                patchMut.mutate({ markLearned: true });
                pushToast({ title: 'Đã đưa từ vào lộ trình ôn tập SRS!', variant: 'success' });
              }}
            >
              <CheckCircle2 className="h-4 w-4" /> Mark as learned
            </Button>
          </div>
        </div>

        {/* Meanings */}
        <div className="mt-6 grid gap-4 border-t border-border pt-6 md:grid-cols-2">
          <div className="rounded-2xl bg-bg-subtle p-4">
            <p className="text-xs font-semibold uppercase text-text-subtle">Nghĩa tiếng Việt</p>
            <p className="mt-1 font-heading text-lg font-bold text-text">{w.meaningVi}</p>
          </div>
          <div className="rounded-2xl bg-bg-subtle p-4">
            <p className="text-xs font-semibold uppercase text-text-subtle">English Definition</p>
            <p className="mt-1 text-sm leading-relaxed text-text">{w.definitionEn}</p>
          </div>
        </div>

        {/* Collocations & Word Family */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="font-heading text-sm font-bold text-text">Collocations thường gặp</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {w.collocations.map((col) => (
                <span
                  key={col}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg px-3 py-1.5 text-sm font-medium text-text"
                >
                  {col}
                  <AudioButton text={col} rate={audioRate} />
                </span>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-heading text-sm font-bold text-text">Word Family & Synonyms</h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {w.wordFamily.map((wf) => (
                <Badge key={`${wf.word}-${wf.pos}`} tone="info">
                  {wf.word} ({wf.pos})
                </Badge>
              ))}
              {w.synonyms.map((syn) => (
                <Badge key={syn} tone="neutral">
                  ≈ {syn}
                </Badge>
              ))}
              {w.antonyms.map((ant) => (
                <Badge key={ant} tone="warning">
                  ≠ {ant}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {/* Examples & Exam context */}
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-sm font-bold text-text">Ví dụ trong ngữ cảnh</h2>
            {w.examContext && <Badge tone="accent">{w.examContext}</Badge>}
          </div>
          {w.examples.map((ex, i) => (
            <div key={i} className="rounded-2xl border border-border p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-text">“{ex.en}”</p>
                <AudioButton text={ex.en} rate={audioRate} />
              </div>
              <p className="mt-1 text-sm text-text-muted">{ex.vi}</p>
            </div>
          ))}
        </div>

        {w.commonMistake && (
          <div className="mt-5 rounded-2xl border border-warning/30 bg-warning-soft/50 p-4 text-sm text-text">
            <strong>Lưu ý lỗi thường gặp:</strong> {w.commonMistake}
          </div>
        )}

        {/* Personal Note (autosave on blur) */}
        <div className="mt-6">
          <label htmlFor="word-note" className="mb-1.5 block text-xs font-semibold text-text-muted">
            Ghi chú cá nhân (tự động lưu khi rời ô nhập)
          </label>
          <textarea
            id="word-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => {
              if (note !== (w.userState.note ?? '')) {
                patchMut.mutate({ note: note.trim() || null });
                pushToast({ title: 'Đã lưu ghi chú cá nhân' });
              }
            }}
            placeholder="Đặt một câu của riêng bạn với từ này để nhớ lâu hơn..."
            className="w-full rounded-xl border border-border-strong bg-surface p-3 text-sm text-text focus:border-accent"
          />
        </div>
      </Card>

      {/* Quick Check Mini Quiz */}
      <Card>
        <h2 className="font-heading text-base font-bold text-text">Quick Check — Kiểm tra nhanh</h2>
        <p className="mt-1 text-sm text-text-muted">Chọn từ phù hợp nhất để hoàn thành câu:</p>
        <p className="mt-3 rounded-xl bg-bg-subtle p-3.5 text-sm font-medium text-text">
          {blankedSentence}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {quizOptions.map((opt) => {
            const picked = quizChoice === opt;
            const right = opt === w.word;
            return (
              <Button
                key={opt}
                variant={picked ? (right ? 'primary' : 'danger') : 'outline'}
                size="sm"
                onClick={() => setQuizChoice(opt)}
              >
                {opt}
              </Button>
            );
          })}
        </div>
        {quizChoice && (
          <p className={cn('mt-2.5 text-xs font-semibold', quizChoice === w.word ? 'text-success' : 'text-danger')}>
            {quizChoice === w.word
              ? 'Chính xác! Bạn đã nắm được cách dùng từ trong câu.'
              : `Chưa đúng — đáp án phù hợp là "${w.word}".`}
          </p>
        )}
      </Card>
    </div>
  );
}
