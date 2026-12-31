import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { BrandLogo } from '../shared/SharedComponents';
import { Progress } from '../ui/primitives';

export function FocusLayout({
  title,
  progressPct,
  rightSlot,
  onExit,
  children,
}: {
  title: string;
  progressPct?: number;
  rightSlot?: ReactNode;
  onExit: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExit}
              aria-label="Thoát phiên học"
              className="rounded-xl p-2 text-text-muted hover:bg-bg-subtle hover:text-text cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <BrandLogo compact />
            <span className="truncate text-sm font-semibold text-text">{title}</span>
          </div>

          {progressPct !== undefined && (
            <div className="hidden max-w-xs flex-1 sm:block">
              <Progress value={progressPct} label="Tiến độ phiên học" />
            </div>
          )}

          <div className="flex items-center gap-2">{rightSlot}</div>
        </div>
        {progressPct !== undefined && (
          <div className="px-4 pb-2 sm:hidden">
            <Progress value={progressPct} className="h-1.5" label="Tiến độ phiên học" />
          </div>
        )}
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
