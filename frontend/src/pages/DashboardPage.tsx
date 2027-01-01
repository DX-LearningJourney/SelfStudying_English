import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Award,
  Bell,
  BellRing,
  BookOpen,
  Dices,
  Flame,
  GraduationCap,
  Headphones,
  MicOff,
  PenTool,
  Quote,
  RotateCcw,
  Sparkles,
  Swords,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api/endpoints';
import { queryKeys } from '../lib/api/queryKeys';
import { getRankFromXp } from '../lib/avatars';
import {
  formatDuration,
  formatFullDate,
  formatNumber,
  formatShortDate,
  getTimeGreetingMeta,
} from '../lib/format';
import { pickRandomQuote, type InspiredQuote } from '../lib/quotes';
import { useAuthStore } from '../stores/useAuthStore';
import { cn } from '../lib/cn';
import { Badge, Button, Card, Progress, Skeleton, Tabs } from '../components/ui/primitives';
import {
  AudioButton,
  Avatar,
  AvatarPickerModal,
  EmptyState,
  ErrorState,
} from '../components/shared/SharedComponents';
import type { HeatmapResponse } from '../types/entities';

const FLOATING_DISMISSED_KEY = 'selfstudy_dashboard_floating_minimized';

function ActivityHeatmapSvg({ data }: { data: HeatmapResponse }) {
  const [hovered, setHovered] = useState<HeatmapResponse['days'][number] | null>(null);

  const weeks = useMemo(() => {
    if (!data.days.length) return [];
    const firstDay = new Date(`${data.days[0].date}T00:00:00Z`);
    const offset = (firstDay.getUTCDay() + 6) % 7; // Monday = 0
    const padded: Array<HeatmapResponse['days'][number] | null> = [
      ...Array.from({ length: offset }, () => null),
      ...data.days,
    ];
    const cols: Array<Array<HeatmapResponse['days'][number] | null>> = [];
    for (let i = 0; i < padded.length; i += 7) {
      cols.push(padded.slice(i, i + 7));
    }
    return cols;
  }, [data.days]);

  const levelFill = (lv: 0 | 1 | 2 | 3 | 4) => `var(--heatmap-${lv})`;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-text">
            Hoạt động học tập {data.year}
          </h2>
          <p className="text-xs text-text-muted">
            {data.activeDays} ngày có hoạt động học hợp lệ (chỉ mở trang không được tính vào heatmap).
          </p>
        </div>
        {hovered ? (
          <div className="rounded-lg bg-bg-subtle px-2.5 py-1 text-xs font-medium text-text tabular-nums">
            {hovered.date}:{' '}
            {hovered.isActiveLearningDay
              ? `${hovered.learnedWords} từ mới • ${hovered.reviewedWords} ôn tập • ${hovered.learningMinutes} phút`
              : `Chưa học (${hovered.visitCount} lượt ghé thăm)`}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[11px] text-text-subtle">
            <span>Ít</span>
            {([0, 1, 2, 3, 4] as const).map((lv) => (
              <span
                key={lv}
                className="inline-block h-3 w-3 rounded-[3px]"
                style={{ backgroundColor: levelFill(lv) }}
              />
            ))}
            <span>Nhiều</span>
          </div>
        )}
      </div>

      <div className="overflow-x-auto pb-1">
        <svg
          width={Math.max(720, weeks.length * 14)}
          height={104}
          role="img"
          aria-label={`Biểu đồ nhiệt học tập năm ${data.year} với ${data.activeDays} ngày học hợp lệ`}
        >
          {weeks.map((col, wIdx) =>
            col.map((cell, dIdx) => {
              if (!cell) return null;
              return (
                <rect
                  key={cell.date}
                  x={wIdx * 14 + 2}
                  y={dIdx * 14 + 2}
                  width={11}
                  height={11}
                  rx={2.5}
                  fill={levelFill(cell.level)}
                  onMouseEnter={() => setHovered(cell)}
                  onMouseLeave={() => setHovered(null)}
                  className="cursor-pointer transition-opacity hover:opacity-80"
                >
                  <title>
                    {cell.date}: {cell.learnedWords + cell.reviewedWords} từ ({cell.learningMinutes} phút)
                  </title>
                </rect>
              );
            }),
          )}
        </svg>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.user);
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [startingSession, setStartingSession] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [randomQuote, setRandomQuote] = useState<InspiredQuote>(() => pickRandomQuote());
  const [showPersonalQuote, setShowPersonalQuote] = useState(false);
  const [floatingOpen, setFloatingOpen] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(FLOATING_DISMISSED_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    api.dashboard.visit().catch(() => {});
  }, []);

  const summaryQ = useQuery({
    queryKey: queryKeys.dashboard.summary,
    queryFn: api.dashboard.summary,
  });

  const analyticsQ = useQuery({
    queryKey: queryKeys.dashboard.analytics(range),
    queryFn: () => api.dashboard.analytics(range),
  });

  const heatmapQ = useQuery({
    queryKey: queryKeys.dashboard.heatmap(currentYear),
    queryFn: () => api.dashboard.heatmap(currentYear),
  });

  const handleQuickLearn = async (type: 'MIXED' | 'LEARN_NEW') => {
    setStartingSession(true);
    try {
      const s = await api.learning.startSession({
        type,
        newCount: 6,
        reviewCount: type === 'MIXED' ? 4 : 0,
      });
      navigate(`/app/learn/${s.sessionId}`, { state: { session: s } });
    } finally {
      setStartingSession(false);
    }
  };

  const shuffleQuote = () => {
    setShowPersonalQuote(false);
    setRandomQuote((prev) => pickRandomQuote(prev.id));
  };

  const toggleFloating = (next: boolean) => {
    setFloatingOpen(next);
    try {
      if (next) sessionStorage.removeItem(FLOATING_DISMISSED_KEY);
      else sessionStorage.setItem(FLOATING_DISMISSED_KEY, '1');
    } catch {
      // ignore storage restriction
    }
  };

  if (summaryQ.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 w-full" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (summaryQ.isError || !summaryQ.data) {
    return <ErrorState onRetry={() => summaryQ.refetch()} />;
  }

  const s = summaryQ.data;
  const goalDone = s.dailyGoal.pct >= 100;
  const avatarUrl = authUser?.avatarUrl ?? s.user.avatarUrl ?? null;
  const rank = getRankFromXp(s.xp.total);
  const greetingMeta = getTimeGreetingMeta(s.user.displayName);
  const wordsRemaining = Math.max(0, s.dailyGoal.wordsTarget - s.dailyGoal.wordsCompleted);

  const smartNotice =
    s.dueCount > 0
      ? `Bạn có ${s.dueCount} từ đến hạn ôn tập SRS hôm nay — chỉ tốn ~5 phút để củng cố trí nhớ!`
      : !goalDone
        ? `Còn ${wordsRemaining} từ nữa để hoàn thành mục tiêu ngày và nhận +5 XP thưởng.`
        : `Tuyệt vời! Bạn đã cán mốc mục tiêu hôm nay và giữ vững chuỗi ${s.streak.current} ngày học.`;

  return (
    <div className="space-y-6">
      {/* Welcome Hero Banner with Avatar + Rank Border + Inspired Random Quote */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-brand p-6 text-white shadow-lg sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-20 [mask-image:linear-gradient(to_left,black,transparent_70%)]" />
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent-2/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-lime-bright/20 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start min-w-0 flex-1">
            {/* Clickable User Avatar with XP Rank Ring */}
            <div className="flex items-center gap-3 sm:pt-1">
              <Avatar
                name={s.user.displayName}
                avatarUrl={avatarUrl}
                xp={s.xp.total}
                showRankBadge
                editable
                size="xl"
                onClick={() => setAvatarModalOpen(true)}
              />
              <div className="sm:hidden">
                <p className="text-xs font-semibold capitalize text-white/75">{formatFullDate()}</p>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
                  {rank.icon} Hạng {rank.name} ({rank.nameVi})
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="hidden flex-wrap items-center gap-2 sm:flex">
                <p className="text-xs font-semibold capitalize tracking-wide text-white/75">
                  {formatFullDate()}
                </p>
                <span className="text-white/35">•</span>
                <span className="rounded-full bg-white/14 px-2.5 py-0.5 text-[11px] font-semibold text-white/90">
                  {greetingMeta.badge}
                </span>
              </div>

              <h1 className="mt-1 font-heading text-2xl font-extrabold leading-tight sm:text-[28px]">
                {greetingMeta.greeting}{' '}
                <span className="bg-gradient-to-r from-[#99F6E4] to-[#D9F99D] bg-clip-text text-transparent">
                  {greetingMeta.subtitle}
                </span>
              </h1>

              {/* Inspired Random Quote Showcase inside Hero */}
              <div className="mt-3.5 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Quote className="mt-0.5 h-4 w-4 shrink-0 text-[#99F6E4]" />
                    <div className="min-w-0">
                      {showPersonalQuote && s.user.quote ? (
                        <>
                          <p className="text-sm font-semibold italic leading-snug text-white">
                            “{s.user.quote}”
                          </p>
                          <p className="mt-1 text-xs text-white/70">— Châm ngôn cá nhân của bạn</p>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-semibold italic leading-snug text-white">
                            “{randomQuote.en}”
                          </p>
                          <p className="mt-1 text-xs text-white/80">
                            {randomQuote.vi}{' '}
                            <span className="font-semibold text-[#D9F99D]">— {randomQuote.author}</span>
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <AudioButton
                      text={showPersonalQuote && s.user.quote ? s.user.quote : randomQuote.en}
                      className="h-8 w-8 rounded-lg bg-white/15 p-0 text-white hover:bg-white/25"
                    />
                    <button
                      type="button"
                      onClick={shuffleQuote}
                      title="Đổi câu quote truyền cảm hứng khác"
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/15 px-2.5 text-xs font-semibold text-white transition hover:bg-white/25 cursor-pointer"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Đổi quote</span>
                    </button>
                  </div>
                </div>
                {s.user.quote && (
                  <div className="mt-2 flex items-center gap-2 border-t border-white/10 pt-2 text-[11px] text-white/75">
                    <button
                      type="button"
                      onClick={() => setShowPersonalQuote((v) => !v)}
                      className="font-semibold underline decoration-white/40 underline-offset-2 hover:text-white cursor-pointer"
                    >
                      {showPersonalQuote ? 'Xem kho 28 câu quote ngẫu nhiên' : 'Xem quote cá nhân đã ghim'}
                    </button>
                    <span>•</span>
                    <span className="rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-semibold">
                      #{randomQuote.tag}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/14 px-3 py-1 ring-1 ring-white/15 backdrop-blur">
                  <span>{rank.icon}</span>
                  <span>
                    Hạng {rank.name} ({rank.nameVi})
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 ring-1 ring-white/15 backdrop-blur">
                  <GraduationCap className="h-3.5 w-3.5" /> Mục tiêu: {s.user.targetExam}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 ring-1 ring-white/15 backdrop-blur tabular-nums">
                  <Flame className="h-3.5 w-3.5 fill-[#FDBA74] text-[#FDBA74]" /> {s.streak.current} ngày liên tiếp
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 ring-1 ring-white/15 backdrop-blur tabular-nums">
                  <Zap className="h-3.5 w-3.5 fill-[#FCD34D] text-[#FCD34D]" /> Lv.{s.xp.level} • {formatNumber(s.xp.total)} XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:flex-col lg:items-end">
            <Button
              variant="outline"
              size="lg"
              loading={startingSession}
              onClick={() => handleQuickLearn('MIXED')}
              className="shrink-0 rounded-full border-transparent bg-white px-6 font-bold text-navy-900 shadow-lg hover:-translate-y-0.5 hover:border-transparent hover:bg-white"
            >
              <Sparkles className="h-4 w-4 text-accent-strong" /> Tiếp tục học ngay
            </Button>
            <button
              type="button"
              onClick={() => toggleFloating(!floatingOpen)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/14 px-3.5 py-1.5 text-xs font-semibold text-white/90 ring-1 ring-white/20 transition hover:bg-white/22 cursor-pointer"
            >
              <BellRing className="h-3.5 w-3.5 text-[#FCD34D]" />
              <span>{floatingOpen ? 'Ẩn thẻ thông báo nổi' : 'Mở thông báo & quote nổi'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top KPI Grid (12 cols) */}
      <div className="stagger grid gap-4 lg:grid-cols-12">
        {/* Daily Goal */}
        <Card className="card-hover lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-primary text-on-accent shadow-glow">
                <Target className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">
                  Mục tiêu hôm nay
                </p>
                <p className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums">
                  {s.dailyGoal.wordsCompleted} / {s.dailyGoal.wordsTarget} từ{' '}
                  <span className="text-base font-bold text-accent">• {s.dailyGoal.pct}%</span>
                </p>
              </div>
            </div>
            <Badge tone={goalDone ? 'lime' : 'neutral'}>
              {s.dailyGoal.minutesCompleted}/{s.dailyGoal.minutesTarget} phút
            </Badge>
          </div>
          <div className="my-4">
            <Progress
              value={s.dailyGoal.pct}
              barClassName={goalDone ? 'bg-gradient-success' : undefined}
              label="Tiến độ từ vựng hôm nay"
            />
            <p className="mt-2 text-xs text-text-muted">
              {goalDone
                ? "Nice work! You reached today's goal. Keep the momentum going."
                : `Còn ${wordsRemaining} từ nữa để đạt mục tiêu ngày (+5 XP thưởng).`}
            </p>
          </div>
          <Button
            variant={goalDone ? 'secondary' : 'navy'}
            size="sm"
            loading={startingSession}
            onClick={() => handleQuickLearn('LEARN_NEW')}
          >
            Tiếp tục học <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Card>

        {/* Streak */}
        <Card className="card-hover lg:col-span-4 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-flame text-white shadow-[0_8px_22px_-6px_rgba(249,115,22,0.6)]">
                <Flame className={s.streak.current > 0 ? 'animate-flame h-5 w-5 fill-white/90' : 'h-5 w-5'} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">
                  Chuỗi ngày học
                </p>
                <p className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums">
                  {s.streak.current}-day streak
                </p>
              </div>
            </div>
            <Badge tone="flame">Best: {s.streak.best} ngày</Badge>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
            {s.streak.weekStrip.map((d) => {
              const weekday = new Date(`${d.date}T00:00:00Z`).toLocaleDateString('vi-VN', {
                weekday: 'narrow',
              });
              return (
                <div key={d.date} className="flex flex-col items-center gap-1">
                  <span className="text-[11px] text-text-subtle">{weekday}</span>
                  <span
                    className={
                      d.active
                        ? 'flex h-8 w-8 items-center justify-center rounded-full bg-gradient-flame text-xs font-bold text-white shadow-[0_4px_12px_-4px_rgba(249,115,22,0.7)]'
                        : 'flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-border-strong bg-bg-subtle text-xs text-text-subtle'
                    }
                  >
                    {d.active ? '✓' : '·'}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* XP, Level & Rank Tier */}
        <Card className="card-hover lg:col-span-3 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-xp text-[#451A03] shadow-[0_8px_22px_-6px_rgba(245,158,11,0.6)]">
                <Zap className="h-5 w-5 fill-current" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">
                  Cấp độ & Hạng XP
                </p>
                <p className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums">
                  {formatNumber(s.xp.total)} XP
                </p>
                <p className="mt-0.5 text-xs font-semibold text-xp-fg">
                  Lv.{s.xp.level} – {s.xp.levelTitle}
                </p>
              </div>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold',
                rank.badgeClass,
              )}
            >
              <span>{rank.icon}</span>
              <span>{rank.name}</span>
            </span>
          </div>

          <div className="mt-4">
            <div className="mb-1 flex justify-between text-[11px] text-text-subtle tabular-nums">
              <span>Lv.{s.xp.level}</span>
              <span>
                {formatNumber(s.xp.total)} / {formatNumber(s.xp.nextLevelXp)} XP
              </span>
            </div>
            <Progress value={s.xp.progressPct} barClassName="bg-gradient-xp" label="Tiến độ lên cấp tiếp theo" />
            <p className="mt-2 text-[11px] text-text-subtle">
              {rank.nextRankName
                ? `Còn ${formatNumber(rank.remainingXp)} XP lên hạng ${rank.nextRankName} (${rank.nextRankNameVi})`
                : '💎 Đã đạt hạng cao nhất: Kim Cương'}
            </p>
          </div>
        </Card>
      </div>

      {/* Recommended Next Step Banner */}
      <div className="relative flex flex-col items-start justify-between gap-3 overflow-hidden rounded-2xl border border-accent/30 bg-accent-soft/50 px-5 py-4 shadow-sm sm:flex-row sm:items-center">
        <div className="pointer-events-none absolute -left-10 top-1/2 h-32 w-32 -translate-y-1/2 rounded-full bg-accent/20 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-primary text-on-accent shadow-glow">
            <RotateCcw className="h-5 w-5" />
          </div>
          <div>
            <p className="font-heading text-sm font-bold text-text">{s.recommendedNextStep.label}</p>
            <p className="text-xs text-text-muted">
              {s.dueCount > 0
                ? 'A few words are ready for review. Take 5 minutes to refresh your memory.'
                : 'Duy trì nhịp học đều đặn mỗi ngày để giữ vững trí nhớ dài hạn.'}
            </p>
          </div>
        </div>
        {s.dueCount > 0 ? (
          <Link to="/app/review">
            <Button variant="primary" size="sm">
              Ôn tập {s.dueCount} từ ngay
            </Button>
          </Link>
        ) : (
          <Button variant="primary" size="sm" onClick={() => handleQuickLearn('LEARN_NEW')}>
            Học từ mới
          </Button>
        )}
      </div>

      {/* Analytics + Skill Progress */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-base font-bold text-text">Thống kê từ vựng đã học & ôn</h2>
              <p className="text-xs text-text-muted">
                Tổng trong kỳ:{' '}
                <strong className="text-text">{analyticsQ.data?.totals.learnedWords ?? 0}</strong> từ mới •{' '}
                <strong className="text-text">{analyticsQ.data?.totals.reviewedWords ?? 0}</strong> lượt ôn •{' '}
                <strong className="text-text">{analyticsQ.data?.totals.learningMinutes ?? 0}</strong> phút
              </p>
            </div>
            <Tabs
              value={range}
              onChange={setRange}
              tabs={[
                { value: '7d', label: '7 ngày' },
                { value: '30d', label: '30 ngày' },
                { value: '90d', label: '90 ngày' },
              ]}
            />
          </div>

          <div className="h-64 w-full">
            {analyticsQ.isLoading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsQ.data?.series ?? []}>
                  <defs>
                    <linearGradient id="barLearned" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-accent)" />
                      <stop offset="100%" stopColor="var(--color-accent-2)" stopOpacity={0.75} />
                    </linearGradient>
                    <linearGradient id="barReviewed" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366F1" />
                      <stop offset="100%" stopColor="#1E3A8A" stopOpacity={0.8} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatShortDate}
                    tick={{ fontSize: 11, fill: 'var(--color-text-subtle)' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-subtle)' }} width={32} />
                  <RechartsTooltip
                    cursor={{ fill: 'var(--color-bg-subtle)', radius: 8 }}
                    contentStyle={{
                      backgroundColor: 'var(--color-surface-elevated)',
                      borderColor: 'var(--color-border)',
                      borderRadius: '14px',
                      fontSize: '12px',
                      boxShadow: 'var(--shadow-md)',
                      color: 'var(--color-text)',
                    }}
                  />
                  <Bar dataKey="learnedWords" name="Từ mới" fill="url(#barLearned)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="reviewedWords" name="Từ ôn tập" fill="url(#barReviewed)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Skill Progress */}
        <Card className="lg:col-span-4 flex flex-col justify-between">
          <div>
            <h2 className="font-heading text-base font-bold text-text">Tiến độ 4 kỹ năng</h2>
            <p className="text-xs text-text-muted">Áp dụng từ vựng vào bài đọc, nghe & viết.</p>

            <div className="mt-5 space-y-4">
              {[
                { label: 'Reading', icon: BookOpen, stat: s.skillProgress.reading, to: '/app/practice?type=READING' },
                { label: 'Listening', icon: Headphones, stat: s.skillProgress.listening, to: '/app/practice?type=LISTENING' },
                { label: 'Writing', icon: PenTool, stat: s.skillProgress.writing, to: '/app/practice?type=WRITING' },
              ].map((sk) => {
                const Icon = sk.icon;
                return (
                  <Link key={sk.label} to={sk.to} className="block group">
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-semibold group-hover:text-accent">
                        <Icon className="h-4 w-4 text-accent" /> {sk.label}
                      </span>
                      <span className="text-xs font-semibold text-text-muted tabular-nums">
                        {sk.stat.done}/{sk.stat.total} ({sk.stat.pct}%)
                      </span>
                    </div>
                    <Progress value={sk.stat.pct} label={`Tiến độ ${sk.label}`} />
                  </Link>
                );
              })}

              <Link
                to="/app/practice/speaking"
                className="flex items-center justify-between rounded-xl border border-dashed border-border-strong bg-bg-subtle/60 px-3 py-2.5 text-sm"
              >
                <span className="flex items-center gap-2 font-semibold text-text-muted">
                  <MicOff className="h-4 w-4" /> Speaking
                </span>
                <Badge tone="accent">Coming soon</Badge>
              </Link>
            </div>
          </div>

          <Link to="/app/practice" className="mt-4">
            <Button variant="outline" size="sm" className="w-full">
              Mở khu vực Luyện tập
            </Button>
          </Link>
        </Card>
      </div>

      {/* 12-Month Heatmap */}
      <Card>
        {heatmapQ.data ? (
          <ActivityHeatmapSvg data={heatmapQ.data} />
        ) : (
          <Skeleton className="h-32 w-full" />
        )}
      </Card>

      {/* Quick Actions + Badges + Recent Activity */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5 space-y-5">
          <div>
            <h2 className="font-heading text-base font-bold text-text">Thao tác nhanh</h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {[
                { label: 'Học từ mới', icon: BookOpen, chip: 'bg-gradient-primary text-on-accent', onClick: () => handleQuickLearn('LEARN_NEW') },
                { label: `Ôn tập (${s.dueCount})`, icon: RotateCcw, chip: 'bg-info-soft text-info', to: '/app/review' },
                { label: 'Luyện Reading', icon: GraduationCap, chip: 'bg-lime-soft text-lime-fg', to: '/app/practice' },
                { label: 'Thách đấu', icon: Swords, chip: 'bg-flame-soft text-flame-fg', to: '/app/challenge' },
              ].map((qa) => {
                const Icon = qa.icon;
                const inner = (
                  <>
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${qa.chip}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-text">{qa.label}</span>
                  </>
                );
                const cls =
                  'card-hover flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface p-2.5 text-left';
                return qa.to ? (
                  <Link key={qa.label} to={qa.to} className={cls}>
                    {inner}
                  </Link>
                ) : (
                  <button key={qa.label} type="button" onClick={qa.onClick} className={cls}>
                    {inner}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold text-text">Huy hiệu đã đạt ({s.badges.length})</h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {s.badges.length === 0 ? (
                <span className="text-xs text-text-subtle">Hoàn thành phiên học đầu tiên để nhận huy hiệu!</span>
              ) : (
                s.badges.map((b) => (
                  <Badge key={b.key} tone="xp" title={b.description} className="py-1">
                    <Award className="h-3.5 w-3.5" /> {b.name}
                  </Badge>
                ))
              )}
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <h2 className="font-heading text-base font-bold text-text">Phiên học gần đây</h2>
          {s.recentActivity.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Chưa có phiên học nào"
                description="Your learning journey starts here. Complete your first 5-minute session!"
                action={
                  <Button size="sm" onClick={() => handleQuickLearn('LEARN_NEW')}>
                    Bắt đầu phiên đầu tiên
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="mt-3 divide-y divide-border">
              {s.recentActivity.map((act) => (
                <div key={act.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold text-text">
                      {act.type === 'REVIEW'
                        ? 'Phiên ôn tập SRS'
                        : act.type === 'LEARN_NEW'
                          ? 'Học từ vựng mới'
                          : 'Phiên học kết hợp (Mới + Ôn)'}
                    </p>
                    <p className="text-xs text-text-muted">
                      {act.itemsReviewed} từ • Chính xác {Math.round(act.accuracy)}% •{' '}
                      {formatDuration(act.durationSeconds)}
                    </p>
                  </div>
                  <Badge tone="lime" className="tabular-nums">
                    +{act.xpEarned} XP
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Floating "Thông báo & Cảm hứng hôm nay" Widget (Avatar + Smart Notice + Random Quote) */}
      {floatingOpen ? (
        <aside
          aria-label="Thông báo học tập và cảm hứng hôm nay"
          className="animate-fade-up fixed bottom-20 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-3xl border border-accent/35 bg-surface/95 p-4 shadow-lg backdrop-blur-xl md:bottom-5 md:right-6"
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-accent/15 blur-2xl" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar
                name={s.user.displayName}
                avatarUrl={avatarUrl}
                xp={s.xp.total}
                showRankBadge
                size="md"
                onClick={() => setAvatarModalOpen(true)}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                  </span>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-accent">
                    Thông báo hôm nay
                  </span>
                </div>
                <p className="truncate font-heading text-sm font-extrabold text-text">
                  {greetingMeta.greeting}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => toggleFloating(false)}
              aria-label="Thu gọn thông báo nổi"
              title="Thu gọn"
              className="rounded-xl p-1.5 text-text-subtle transition hover:bg-bg-subtle hover:text-text cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Smart Study Notice */}
          <div className="mt-3 rounded-2xl border border-border bg-bg-subtle/70 px-3 py-2.5 text-xs leading-relaxed text-text">
            <span className="mr-1.5 inline-flex items-center font-bold text-accent">
              <Bell className="mr-1 h-3.5 w-3.5" /> Nhắc học:
            </span>
            {smartNotice}
          </div>

          {/* Random Inspired Quote */}
          <div className="mt-2.5 rounded-2xl border border-accent/20 bg-accent-soft/35 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-accent-fg">
                <Sparkles className="h-3 w-3" /> Cảm hứng #{randomQuote.id} • {randomQuote.tag}
              </span>
              <button
                type="button"
                onClick={shuffleQuote}
                className="inline-flex items-center gap-1 rounded-full bg-surface/85 px-2 py-0.5 text-[11px] font-semibold text-accent hover:bg-surface cursor-pointer"
              >
                <Dices className="h-3 w-3" /> Quote khác
              </button>
            </div>
            <p className="mt-1.5 text-xs font-semibold italic leading-snug text-text">
              “{randomQuote.en}”
            </p>
            <p className="mt-1 text-[11px] text-text-muted">
              {randomQuote.vi} <span className="font-semibold text-text">— {randomQuote.author}</span>
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setAvatarModalOpen(true)}
              className="text-xs font-semibold text-text-muted hover:text-accent cursor-pointer"
            >
              Đổi avatar ({rank.icon} {rank.name})
            </button>
            {s.dueCount > 0 ? (
              <Link to="/app/review">
                <Button variant="primary" size="sm">
                  Ôn {s.dueCount} từ ngay
                </Button>
              </Link>
            ) : (
              <Button variant="primary" size="sm" onClick={() => handleQuickLearn('MIXED')}>
                Vào học ngay
              </Button>
            )}
          </div>
        </aside>
      ) : (
        <button
          type="button"
          onClick={() => toggleFloating(true)}
          aria-label="Mở thông báo & câu quote truyền cảm hứng"
          className="animate-float-y fixed bottom-20 right-4 z-40 inline-flex items-center gap-2.5 rounded-full border border-accent/40 bg-surface/95 py-1.5 pl-2 pr-4 shadow-lg backdrop-blur-xl transition hover:scale-[1.03] md:bottom-5 md:right-6 cursor-pointer"
        >
          <Avatar
            name={s.user.displayName}
            avatarUrl={avatarUrl}
            xp={s.xp.total}
            size="sm"
          />
          <span className="text-left">
            <span className="flex items-center gap-1 text-[11px] font-extrabold text-accent">
              <BellRing className="h-3 w-3" /> Thông báo & Quote
            </span>
            <span className="block max-w-[140px] truncate text-[11px] text-text-muted">
              {s.dueCount > 0 ? `${s.dueCount} từ đến hạn ôn` : `“${randomQuote.en}”`}
            </span>
          </span>
        </button>
      )}

      {/* 12-Avatar Picker Modal */}
      <AvatarPickerModal
        open={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        currentAvatarUrl={avatarUrl}
      />
    </div>
  );
}
