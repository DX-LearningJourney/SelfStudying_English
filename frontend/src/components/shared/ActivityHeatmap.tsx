import { useMemo, useState } from 'react';
import type { HeatmapResponse } from '../../types/entities';

export function ActivityHeatmap({
  data,
  title,
}: {
  data: HeatmapResponse;
  title?: string;
}) {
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
            {title ?? `Hoạt động học tập ${data.year}`}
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
