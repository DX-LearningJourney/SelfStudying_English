import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Crown, Flame, Trophy, Zap } from 'lucide-react';
import { api } from '../lib/api/endpoints';
import { queryKeys } from '../lib/api/queryKeys';
import { getRankFromXp } from '../lib/avatars';
import { formatNumber } from '../lib/format';
import { Avatar, EmptyState, ErrorState } from '../components/shared/SharedComponents';
import { Badge, Card, Skeleton, Tabs } from '../components/ui/primitives';
import { cn } from '../lib/cn';

type BoardType = 'xp' | 'streak';
type PeriodType = 'weekly' | 'monthly' | 'all';

export function RankingPage() {
  const [board, setBoard] = useState<BoardType>('xp');
  const [period, setPeriod] = useState<PeriodType>('weekly');

  const rankQ = useQuery({
    queryKey: queryKeys.ranking(board, period),
    queryFn: () => api.leaderboard.get(board, period),
  });

  const entries = rankQ.data?.entries ?? [];
  const top3 = entries.slice(0, 3);
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);
  const me = rankQ.data?.me;

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-text">Bảng xếp hạng</h1>
          <p className="mt-1 text-sm text-text-muted">
            Tách riêng bảng điểm XP & Chuỗi Streak. Không hiển thị email hay thông tin cá nhân.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="accent">Global</Badge>
          <Badge tone="neutral">Friends / Class (Soon)</Badge>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3.5">
        <Tabs<BoardType>
          value={board}
          onChange={setBoard}
          tabs={[
            { value: 'xp', label: 'XP Leaderboard' },
            { value: 'streak', label: 'Streak Leaderboard' },
          ]}
        />
        <Tabs<PeriodType>
          value={period}
          onChange={setPeriod}
          tabs={[
            { value: 'weekly', label: 'Weekly' },
            { value: 'monthly', label: 'Monthly' },
            { value: 'all', label: 'All-time' },
          ]}
        />
      </div>

      {rankQ.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      ) : rankQ.isError ? (
        <ErrorState onRetry={() => rankQ.refetch()} />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-6 w-6" />}
          title="Chưa có dữ liệu xếp hạng"
          description="Your name will appear here after your first eligible learning activity."
        />
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="grid items-end gap-4 sm:grid-cols-3">
            {podiumOrder.map((p) => {
              const isFirst = p.rank === 1;
              return (
                <Card
                  key={p.userId}
                  className={cn(
                    'flex flex-col items-center text-center',
                    isFirst
                      ? 'order-1 border-amber-400/60 bg-gradient-to-b from-amber-50/70 to-surface py-7 dark:from-amber-500/10 sm:order-2'
                      : p.rank === 2
                        ? 'order-2 sm:order-1 py-5'
                        : 'order-3 py-5',
                  )}
                >
                  <Link to={`/app/profile/${p.userId}`} className="group flex flex-col items-center">
                    <div className="relative">
                      {isFirst && (
                        <Crown className="absolute -top-5 left-1/2 h-5 w-5 -translate-x-1/2 fill-amber-400 text-amber-500" />
                      )}
                      <Avatar
                        name={p.displayName}
                        avatarUrl={p.avatarUrl}
                        frame={p.frameBadge}
                        xp={board === 'xp' ? p.xp : undefined}
                        showRankBadge={board === 'xp'}
                        size={isFirst ? 'xl' : 'lg'}
                      />
                      <span
                        className={cn(
                          'absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold text-white shadow',
                          isFirst ? 'bg-amber-500' : p.rank === 2 ? 'bg-slate-400' : 'bg-orange-600',
                        )}
                      >
                        #{p.rank}
                      </span>
                    </div>
                    <p className="mt-4 font-heading text-base font-extrabold text-text group-hover:text-accent transition">
                      {p.displayName}
                      {p.isCurrentUser && <span className="ml-1 text-xs text-accent">(Bạn)</span>}
                    </p>
                  </Link>
                  <p className="text-xs text-text-muted">Level {p.level}</p>
                  <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-bg-subtle px-3 py-1 text-sm font-extrabold tabular-nums">
                    {board === 'xp' ? (
                      <>
                        <Zap className="h-3.5 w-3.5 text-accent" />
                        <span>{formatNumber(p.xp)} XP</span>
                      </>
                    ) : (
                      <>
                        <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                        <span>{p.streak} ngày</span>
                      </>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Top 50 Table */}
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-bg-subtle text-xs font-semibold uppercase text-text-subtle">
                  <tr>
                    <th className="px-4 py-3 w-16">Hạng</th>
                    <th className="px-4 py-3">Người học</th>
                    <th className="px-4 py-3 hidden sm:table-cell">Level</th>
                    <th className="px-4 py-3 hidden md:table-cell">Ngày active</th>
                    <th className="px-4 py-3 text-right">
                      {board === 'xp' ? 'XP' : 'Streak'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {entries.map((row) => (
                    <tr
                      key={row.userId}
                      className={cn(
                        'transition hover:bg-bg-subtle/60',
                        row.isCurrentUser && 'bg-accent-soft/35',
                      )}
                    >
                      <td className="px-4 py-3 font-mono text-sm font-bold tabular-nums text-text-muted">
                        #{row.rank}
                      </td>
                      <td className="px-4 py-3">
                        <Link to={`/app/profile/${row.userId}`} className="group flex items-center gap-3">
                          <Avatar
                            name={row.displayName}
                            avatarUrl={row.avatarUrl}
                            frame={row.frameBadge}
                            xp={board === 'xp' ? row.xp : undefined}
                            size="sm"
                          />
                          <div>
                            <p className="font-semibold text-text group-hover:text-accent transition">
                              {row.displayName}{' '}
                              {board === 'xp' && (
                                <span className="text-xs" title={`Hạng ${getRankFromXp(row.xp).name}`}>
                                  {getRankFromXp(row.xp).icon}
                                </span>
                              )}
                              {row.isCurrentUser && (
                                <Badge tone="accent" className="ml-1">Bạn</Badge>
                              )}
                            </p>
                            <p className="text-xs text-text-subtle sm:hidden">Level {row.level}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell text-text-muted">
                        Lv.{row.level}
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-text-muted tabular-nums">
                        {row.activeDays} ngày
                      </td>
                      <td className="px-4 py-3 text-right font-heading font-extrabold tabular-nums">
                        {board === 'xp' ? (
                          <span className="text-accent">{formatNumber(row.xp)} XP</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                            <Flame className="h-3.5 w-3.5 fill-current" /> {row.streak}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Sticky Your Rank Bar */}
          {me && (
            <div className="sticky bottom-20 z-10 mx-auto max-w-4xl rounded-2xl border border-accent/40 bg-surface/95 px-5 py-3 shadow-md backdrop-blur md:bottom-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-base font-extrabold text-accent tabular-nums">
                    #{me.rank}
                  </span>
                  <Avatar name={me.displayName} avatarUrl={me.avatarUrl} frame={me.frameBadge} size="sm" />
                  <div>
                    <p className="text-sm font-bold text-text">Hạng của bạn • {me.displayName}</p>
                    <p className="text-xs text-text-muted">
                      Lv.{me.level} • {me.activeDays} ngày active
                    </p>
                  </div>
                </div>
                <div className="font-heading text-base font-extrabold tabular-nums">
                  {board === 'xp' ? `${formatNumber(me.xp)} XP` : `${me.streak} ngày streak`}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
