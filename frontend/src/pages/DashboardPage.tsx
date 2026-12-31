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
  BookOpen,
  Flame,
  GraduationCap,
  Headphones,
  MicOff,
  PenTool,
  RotateCcw,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api/endpoints';
import { queryKeys } from '../lib/api/queryKeys';
import {
  formatDuration,
  formatFullDate,
  formatNumber,
  formatShortDate,
  getTimeGreeting,
} from '../lib/format';
import { Badge, Button, Card, Progress, Skeleton, Tabs } from '../components/ui/primitives';
import { EmptyState, ErrorState } from '../components/shared/SharedComponents';
import type { HeatmapResponse } from '../types/entities';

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
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [startingSession, setStartingSession] = useState(false);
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

  if (summaryQ.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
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

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium capitalize text-text-subtle">{formatFullDate()}</p>
          <h1 className="mt-0.5 font-heading text-2xl font-extrabold text-text">
            {getTimeGreeting(s.user.displayName)} Ready for a 10-minute session?
          </h1>
          {s.user.quote && (
            <p className="mt-1.5 text-sm italic text-text-muted">“{s.user.quote}”</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge tone="accent">Mục tiêu: {s.user.targetExam}</Badge>
          <Button variant="primary" loading={startingSession} onClick={() => handleQuickLearn('MIXED')}>
            <Sparkles className="h-4 w-4" /> Tiếp tục học ngay
          </Button>
        </div>
      </div>

      {/* Top KPI Grid (12 cols) */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Daily Goal */}
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">
                Mục tiêu hôm nay
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold tabular-nums">
                {s.dailyGoal.wordsCompleted} / {s.dailyGoal.wordsTarget} từ{' '}
                <span className="text-base font-bold text-accent">• {s.dailyGoal.pct}%</span>
              </p>
            </div>
            <Badge tone={goalDone ? 'lime' : 'neutral'}>
              {s.dailyGoal.minutesCompleted}/{s.dailyGoal.minutesTarget} phút
            </Badge>
          </div>
          <div className="my-4">
            <Progress
              value={s.dailyGoal.pct}
              barClassName={goalDone ? 'bg-lime' : 'bg-accent'}
              label="Tiến độ từ vựng hôm nay"
            />
            <p className="mt-2 text-xs text-text-muted">
              {goalDone
                ? "Nice work! You reached today's goal. Keep the momentum going."
                : `Còn ${Math.max(0, s.dailyGoal.wordsTarget - s.dailyGoal.wordsCompleted)} từ nữa để đạt mục tiêu ngày (+5 XP thưởng).`}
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
        <Card className="lg:col-span-4 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">
                Chuỗi ngày học
              </p>
              <p className="mt-1 flex items-center gap-2 font-heading text-2xl font-extrabold tabular-nums">
                <Flame className="h-6 w-6 fill-amber-500 text-amber-500" />
                <span>{s.streak.current}-day streak</span>
              </p>
            </div>
            <Badge tone="lime">Best: {s.streak.best} ngày</Badge>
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
                        ? 'flex h-7 w-7 items-center justify-center rounded-full bg-lime text-xs font-bold text-navy-950'
                        : 'flex h-7 w-7 items-center justify-center rounded-full bg-bg-subtle text-xs text-text-subtle'
                    }
                  >
                    {d.active ? '✓' : '·'}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* XP & Level */}
        <Card className="lg:col-span-3 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">
              Cấp độ & XP
            </p>
            <p className="mt-1 flex items-center gap-1.5 font-heading text-2xl font-extrabold tabular-nums">
              <Zap className="h-5 w-5 text-accent" />
              {formatNumber(s.xp.total)} XP
            </p>
            <p className="mt-0.5 text-xs font-semibold text-accent">
              Level {s.xp.level} – {s.xp.levelTitle}
            </p>
          </div>

          <div className="mt-4">
            <div className="mb-1 flex justify-between text-[11px] text-text-subtle tabular-nums">
              <span>Lv.{s.xp.level}</span>
              <span>
                {formatNumber(s.xp.total)} / {formatNumber(s.xp.nextLevelXp)} XP
              </span>
            </div>
            <Progress value={s.xp.progressPct} label="Tiến độ lên cấp tiếp theo" />
            <p className="mt-2 text-[11px] text-text-subtle">
              Tuần này: {s.thisWeek.learnedWords} từ mới • {s.thisWeek.reviewedWords} từ đã ôn
            </p>
          </div>
        </Card>
      </div>

      {/* Recommended Next Step Banner */}
      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-accent/30 bg-accent-soft/45 px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white">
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
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatShortDate}
                    tick={{ fontSize: 11, fill: 'var(--color-text-subtle)' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-subtle)' }} width={32} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-border)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="learnedWords" name="Từ mới" fill="var(--color-accent)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="reviewedWords" name="Từ ôn tập" fill="var(--color-navy-700)" radius={[4, 4, 0, 0]} />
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
              <Button variant="secondary" size="sm" onClick={() => handleQuickLearn('LEARN_NEW')}>
                <BookOpen className="h-4 w-4" /> Học từ mới
              </Button>
              <Link to="/app/review">
                <Button variant="outline" size="sm" className="w-full">
                  <RotateCcw className="h-4 w-4" /> Ôn tập ({s.dueCount})
                </Button>
              </Link>
              <Link to="/app/practice">
                <Button variant="outline" size="sm" className="w-full">
                  <GraduationCap className="h-4 w-4" /> Luyện Reading
                </Button>
              </Link>
              <Link to="/app/challenge">
                <Button variant="outline" size="sm" className="w-full">
                  <Swords className="h-4 w-4" /> Thách đấu
                </Button>
              </Link>
            </div>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold text-text">Huy hiệu đã đạt ({s.badges.length})</h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {s.badges.length === 0 ? (
                <span className="text-xs text-text-subtle">Hoàn thành phiên học đầu tiên để nhận huy hiệu!</span>
              ) : (
                s.badges.map((b) => (
                  <Badge key={b.key} tone="accent" title={b.description} className="py-1">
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
    </div>
  );
}
