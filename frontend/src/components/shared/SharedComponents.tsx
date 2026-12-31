import type { ReactNode } from 'react';
import { AlertCircle, BookOpen, Clock, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { cn } from '../../lib/cn';
import { useSpeech } from '../../hooks/useSpeech';
import { PRESET_AVATARS } from '../../lib/avatars';
import { Badge, Button, Card } from '../ui/primitives';

export function Avatar({
  name,
  avatarUrl,
  frame,
  size = 'md',
}: {
  name: string;
  avatarUrl?: string | null;
  frame?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-lg',
    xl: 'h-20 w-20 text-2xl',
  };

  const frames: Record<string, string> = {
    slate: 'ring-2 ring-slate-400 ring-offset-2 ring-offset-surface',
    'teal-lime': 'ring-2 ring-teal-500 shadow-[0_0_0_4px_rgba(163,230,53,0.35)]',
    navy: 'ring-2 ring-navy-700 ring-offset-2 ring-offset-surface',
    amber: 'ring-2 ring-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.5)]',
  };

  const preset = PRESET_AVATARS.find((p) => p.id === avatarUrl);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold text-white select-none',
        sizes[size],
        preset ? `bg-gradient-to-br ${preset.bg}` : 'bg-gradient-to-br from-navy-800 to-accent',
        frame ? frames[frame] : '',
      )}
      aria-label={`Avatar ${name}`}
    >
      {preset ? (
        <span>{preset.emoji}</span>
      ) : avatarUrl ? (
        <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
      ) : (
        <span>{initials || 'S'}</span>
      )}
    </div>
  );
}

export function AudioButton({
  text,
  rate,
  label,
  size = 'sm',
  className,
}: {
  text: string;
  rate?: number;
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const { speak, stop, speakingText, supported } = useSpeech();
  const active = speakingText === text;

  if (!supported) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-text-subtle" title="Trình duyệt không hỗ trợ đọc giọng nói">
        <VolumeX className="h-4 w-4" />
      </span>
    );
  }

  return (
    <Button
      variant={active ? 'primary' : 'secondary'}
      size={size === 'sm' ? 'sm' : 'md'}
      onClick={(e) => {
        e.stopPropagation();
        if (active) stop();
        else speak(text, rate);
      }}
      aria-label={label ?? `Nghe phát âm ${text}`}
      className={className}
    >
      <Volume2 className={cn('h-4 w-4', active && 'animate-pulse')} />
      {label && <span>{label}</span>}
    </Button>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
        {icon ?? <BookOpen className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-bold text-text">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-text-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="flex flex-col items-center justify-center border-danger/30 py-10 text-center">
      <AlertCircle className="mb-2 h-8 w-8 text-danger" />
      <h3 className="text-base font-bold text-text">Không thể tải dữ liệu</h3>
      <p className="mt-1 max-w-md text-sm text-text-muted">
        {message ?? 'Đã có lỗi kết nối tạm thời. Vui lòng thử lại.'}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          Thử lại
        </Button>
      )}
    </Card>
  );
}

export function ComingSoonCard({
  title,
  description,
  features,
}: {
  title: string;
  description: string;
  features?: string[];
}) {
  return (
    <Card className="border-dashed border-border-strong bg-bg-subtle/60">
      <div className="flex items-center gap-2">
        <Badge tone="accent">
          <Clock className="h-3 w-3" /> Coming soon
        </Badge>
      </div>
      <h3 className="mt-3 text-lg font-bold text-text">{title}</h3>
      <p className="mt-1 text-sm text-text-muted">{description}</p>
      {features && features.length > 0 && (
        <ul className="mt-4 space-y-1.5 text-sm text-text-muted">
          {features.map((f) => (
            <li key={f} className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function DemoBanner({ text }: { text?: string }) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-subtle px-3 py-1 text-xs font-medium text-text-muted">
      <span className="h-1.5 w-1.5 rounded-full bg-accent" />
      <span>{text ?? 'Dữ liệu minh họa MVP'}</span>
    </div>
  );
}

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white shadow-xs dark:bg-accent dark:text-navy-950">
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M7 10H19M7 16H25M7 22H15"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="23" cy="22" r="3" fill="#A3E635" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="font-heading text-base font-extrabold tracking-tight text-text">
            Self-Studying
          </span>
          <span className="block text-[11px] font-medium text-text-subtle">
            IELTS • TOEIC
          </span>
        </div>
      )}
    </div>
  );
}
