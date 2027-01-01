import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  BookOpen,
  Camera,
  Check,
  Clock,
  Dices,
  ImagePlus,
  Pencil,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { api } from '../../lib/api/endpoints';
import { queryKeys } from '../../lib/api/queryKeys';
import { formatNumber } from '../../lib/format';
import { useSpeech } from '../../hooks/useSpeech';
import {
  getFallbackAvatarUrl,
  getRankFromXp,
  pickRandomAvatarUrl,
  PRESET_AVATARS,
  RANDOM_AVATARS,
} from '../../lib/avatars';
import { useAuthStore } from '../../stores/useAuthStore';
import { useUiStore } from '../../stores/useUiStore';
import { Dialog } from '../ui/overlay';
import { Badge, Button, Card } from '../ui/primitives';

export function Avatar({
  name,
  avatarUrl,
  frame,
  xp,
  showRankBadge = false,
  editable = false,
  onClick,
  size = 'md',
  className,
}: {
  name: string;
  avatarUrl?: string | null;
  frame?: string | null;
  xp?: number;
  showRankBadge?: boolean;
  editable?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-lg',
    xl: 'h-20 w-20 text-2xl',
    '2xl': 'h-28 w-28 text-3xl',
  };

  const frames: Record<string, string> = {
    slate: 'ring-2 ring-slate-400 ring-offset-2 ring-offset-surface',
    'teal-lime': 'ring-2 ring-teal-500 shadow-[0_0_0_4px_rgba(163,230,53,0.35)]',
    navy: 'ring-2 ring-navy-700 ring-offset-2 ring-offset-surface',
    amber: 'ring-2 ring-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.5)]',
  };

  const rank = xp !== undefined ? getRankFromXp(xp) : null;
  const preset = PRESET_AVATARS.find((p) => p.id === avatarUrl);
  const resolvedSrc = !preset ? (avatarUrl || getFallbackAvatarUrl(name)) : null;

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const ringStyle = rank ? rank.ringClass : frame ? frames[frame] : '';

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      {...(onClick
        ? {
            type: 'button' as const,
            onClick,
            title: editable ? 'Nhấn vào ảnh để đổi hình đại diện' : `Avatar ${name}`,
          }
        : {})}
      className={cn(
        'group relative inline-flex shrink-0 items-center justify-center rounded-full select-none transition-transform duration-200',
        sizes[size],
        ringStyle,
        onClick && 'cursor-pointer hover:scale-[1.03]',
        className,
      )}
      aria-label={editable ? `Đổi avatar của ${name}` : `Avatar ${name}`}
    >
      <span
        className={cn(
          'flex h-full w-full items-center justify-center overflow-hidden rounded-full font-bold text-white',
          preset ? `bg-gradient-to-br ${preset.bg}` : 'bg-gradient-brand',
        )}
      >
        {preset ? (
          <span>{preset.emoji}</span>
        ) : resolvedSrc && !imgFailed ? (
          <img
            key={resolvedSrc}
            src={resolvedSrc}
            alt={name}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-opacity duration-200"
          />
        ) : (
          <span>{initials || 'S'}</span>
        )}
      </span>

      {editable && (
        <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-full bg-navy-950/55 text-white opacity-0 backdrop-blur-[1px] transition duration-200 group-hover:opacity-100">
          <Camera className={cn(size === '2xl' || size === 'xl' ? 'h-5 w-5 mb-0.5' : 'h-3.5 w-3.5')} />
          {(size === '2xl' || size === 'xl' || size === 'lg') && (
            <span className="text-[10px] font-bold tracking-tight">Đổi avatar</span>
          )}
        </span>
      )}

      {showRankBadge && rank && (
        <span
          title={`Hạng ${rank.name} (${rank.nameVi})`}
          className={cn(
            'pointer-events-none absolute -right-1 -top-1 flex items-center justify-center rounded-full bg-surface shadow-sm ring-1 ring-border',
            size === '2xl' || size === 'xl' ? 'h-7 w-7 text-base' : 'h-5 w-5 text-xs',
          )}
        >
          {rank.icon}
        </span>
      )}

      {editable && (size === '2xl' || size === 'xl' || size === 'lg') && (
        <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-surface bg-gradient-primary text-on-accent shadow-md">
          <Pencil className="h-3.5 w-3.5" />
        </span>
      )}
    </Wrapper>
  );
}

/** XP Rank loyalty progress card inspired by `profile.ejs` */
export function RankProgressCard({
  xp,
  level,
  levelTitle,
  compact = false,
  className,
}: {
  xp: number;
  level?: number;
  levelTitle?: string;
  compact?: boolean;
  className?: string;
}) {
  const rank = getRankFromXp(xp);

  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-bg-subtle/75 p-3.5 transition-colors',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <span className="inline-flex items-center gap-1.5 text-text">
          <span>Hạng kinh nghiệm:</span>
          <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5', rank.badgeClass)}>
            <span>{rank.icon}</span>
            <span>{rank.name}</span>
            <span className="opacity-75">({rank.nameVi})</span>
          </span>
        </span>
        <span className="inline-flex items-center gap-1 text-xp-fg tabular-nums">
          <Star className="h-3.5 w-3.5 fill-xp text-xp" />
          <span>{formatNumber(xp)} XP</span>
          {level !== undefined && (
            <span className="text-text-subtle font-medium">
              • Lv.{level}
              {levelTitle ? ` (${levelTitle})` : ''}
            </span>
          )}
        </span>
      </div>

      <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-surface shadow-[inset_0_1px_2px_rgba(15,30,61,0.08)]">
        <div
          className={cn('h-full rounded-full transition-[width] duration-700', rank.barClass)}
          style={{ width: `${rank.progressPct}%` }}
        />
      </div>

      {!compact && (
        <p className="mt-2 text-[11px] text-text-muted">
          {rank.nextRankName ? (
            <>
              Tích lũy thêm{' '}
              <strong className="font-bold text-accent tabular-nums">
                {formatNumber(rank.remainingXp)} XP
              </strong>{' '}
              để thăng hạng{' '}
              <strong className="font-bold text-text">
                {rank.nextRankName} ({rank.nextRankNameVi})
              </strong>
              !
            </>
          ) : (
            <span className="font-semibold text-accent">
              💎 Bạn đã chinh phục hạng cao nhất: Diamond (Kim Cương)!
            </span>
          )}
        </p>
      )}
    </div>
  );
}

/** Modal picker for 12 illustrated avatars + randomizer (inspired by `profile.ejs`) */
export function AvatarPickerModal({
  open,
  onClose,
  currentAvatarUrl,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  currentAvatarUrl?: string | null;
  onSaved?: (newUrl: string) => void;
}) {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const pushToast = useUiStore((s) => s.pushToast);
  const [savingUrl, setSavingUrl] = useState<string | null>(null);

  const activeUrl = currentAvatarUrl ?? user?.avatarUrl ?? getFallbackAvatarUrl(user?.displayName ?? 'U');

  const persistAvatar = async (nextUrl: string, isRandom = false) => {
    setSavingUrl(nextUrl);
    try {
      const updated = await api.users.updateProfile({ avatarUrl: nextUrl });
      setUser(updated);
      onSaved?.(nextUrl);
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
      void queryClient.invalidateQueries({ queryKey: ['ranking'] });
      pushToast({
        title: isRandom ? 'Đã đổi avatar ngẫu nhiên!' : 'Đã cập nhật hình đại diện mới!',
        description: 'Avatar của bạn đã được đồng bộ trên toàn hệ thống.',
        variant: 'success',
      });
      onClose();
    } catch {
      pushToast({
        title: 'Không thể cập nhật avatar',
        description: 'Vui lòng kiểm tra kết nối mạng và thử lại.',
        variant: 'error',
      });
    } finally {
      setSavingUrl(null);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Bộ Sưu Tập 12 Avatar Học Tập"
      description="Chọn hình đại diện yêu thích hoặc để hệ thống chọn ngẫu nhiên cho bạn."
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {/* 12 Illustrated Avatars Grid */}
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 max-h-80 overflow-y-auto p-1">
          {RANDOM_AVATARS.map((av) => {
            const isActive = activeUrl === av.url;
            const isBusy = savingUrl === av.url;
            return (
              <button
                key={av.url}
                type="button"
                disabled={savingUrl !== null}
                onClick={() => persistAvatar(av.url, false)}
                className={cn(
                  'group relative flex flex-col items-center rounded-2xl border-2 p-2 text-center transition-all duration-200 cursor-pointer disabled:opacity-60',
                  isActive
                    ? 'border-accent bg-accent-soft/60 ring-2 ring-accent/30 scale-[1.02]'
                    : 'border-border bg-bg-subtle/50 hover:border-accent/60 hover:bg-surface hover:scale-105',
                )}
              >
                <img
                  src={av.url}
                  alt={av.label}
                  className="h-14 w-14 rounded-xl object-cover shadow-xs"
                />
                <span className="mt-1.5 block text-[11px] font-bold text-text-muted group-hover:text-text">
                  #{av.index}
                </span>
                {isActive && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-primary text-on-accent shadow">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                )}
                {isBusy && (
                  <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-surface/70">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Classic Emoji Badges Option */}
        <div className="rounded-xl border border-border bg-bg-subtle/45 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-text-muted">Biểu tượng linh vật nhanh:</span>
            <div className="flex flex-wrap gap-2">
              {PRESET_AVATARS.map((p) => {
                const isActive = activeUrl === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={savingUrl !== null}
                    onClick={() => persistAvatar(p.id, false)}
                    title={p.label}
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br text-base transition cursor-pointer',
                      p.bg,
                      isActive
                        ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface scale-105'
                        : 'opacity-80 hover:opacity-100 hover:scale-105',
                    )}
                  >
                    {p.emoji}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Future Supabase Storage Upload Note */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border-strong bg-bg-subtle/40 px-3.5 py-2.5 text-xs text-text-muted">
          <span className="inline-flex items-center gap-2">
            <ImagePlus className="h-4 w-4 text-accent" />
            <span>Tải ảnh cá nhân từ máy (Supabase Storage)</span>
          </span>
          <Badge tone="neutral">Sắp hỗ trợ</Badge>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <Button
            variant="primary"
            size="sm"
            loading={savingUrl !== null}
            onClick={() => persistAvatar(pickRandomAvatarUrl(activeUrl), true)}
          >
            <Dices className="h-4 w-4" /> Chọn Ngẫu Nhiên
          </Button>
          <Button variant="outline" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </Dialog>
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
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-accent)_20%,transparent)] animate-float-y">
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
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-brand text-white shadow-sm ring-1 ring-white/10">
        <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent" />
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
