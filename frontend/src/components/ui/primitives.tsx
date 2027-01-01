import { forwardRef, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type ButtonVariant = 'primary' | 'navy' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-primary text-on-accent font-semibold shadow-glow hover:brightness-110 hover:shadow-[0_10px_28px_-6px_color-mix(in_srgb,var(--color-accent)_70%,transparent)] disabled:opacity-55 disabled:shadow-none',
  navy:
    'bg-navy-900 text-white font-semibold hover:bg-navy-800 shadow-sm dark:bg-gradient-primary dark:text-on-accent disabled:opacity-55',
  secondary:
    'bg-accent-soft text-accent-fg hover:bg-[color-mix(in_srgb,var(--color-accent)_22%,transparent)] disabled:opacity-55',
  outline:
    'border border-border-strong bg-surface text-text shadow-xs hover:border-accent/50 hover:bg-bg-subtle disabled:opacity-55',
  ghost:
    'bg-transparent text-text-muted hover:bg-bg-subtle hover:text-text disabled:opacity-55',
  danger:
    'bg-danger text-white hover:opacity-90 disabled:opacity-55',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-base rounded-xl gap-2.5',
  icon: 'h-9 w-9 rounded-xl justify-center p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-200 ease-[var(--ease-out)] cursor-pointer disabled:cursor-not-allowed select-none active:scale-[0.97] disabled:active:scale-100',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      )}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';

export function Card({
  className,
  children,
  interactive = false,
  ...props
}: HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-surface p-[var(--card-pad)] shadow-sm transition-colors',
        interactive && 'card-hover cursor-pointer',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Badge({
  className,
  tone = 'neutral',
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: 'neutral' | 'accent' | 'lime' | 'flame' | 'xp' | 'success' | 'warning' | 'danger' | 'info' | 'navy';
}) {
  const tones: Record<string, string> = {
    neutral: 'bg-bg-subtle text-text-muted border-border',
    accent: 'bg-accent-soft text-accent-fg border-transparent',
    lime: 'bg-lime-soft text-lime-fg border-transparent',
    flame: 'bg-flame-soft text-flame-fg border-transparent',
    xp: 'bg-xp-soft text-xp-fg border-transparent',
    success: 'bg-success-soft text-success border-transparent',
    warning: 'bg-warning-soft text-warning border-transparent',
    danger: 'bg-danger-soft text-danger border-transparent',
    info: 'bg-info-soft text-info border-transparent',
    navy: 'bg-navy-900 text-white border-transparent',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-10 w-full rounded-xl border border-border-strong bg-surface px-3.5 text-sm text-text placeholder:text-text-subtle transition duration-200 hover:border-accent/40 focus:border-accent focus:shadow-[var(--shadow-focus)] disabled:opacity-60',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'h-10 rounded-xl border border-border-strong bg-surface px-3 text-sm text-text transition duration-200 hover:border-accent/40 focus:border-accent focus:shadow-[var(--shadow-focus)] disabled:opacity-60',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = 'Select';

export function Progress({
  value,
  max = 100,
  className,
  barClassName,
  label,
}: {
  value: number;
  max?: number;
  className?: string;
  barClassName?: string;
  label?: string;
}) {
  const pct = Math.min(100, Math.max(0, Math.round((value / Math.max(1, max)) * 100)));
  return (
    <div
      role="progressbar"
      aria-label={label ?? 'Tiến độ'}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('h-2.5 w-full overflow-hidden rounded-full bg-bg-subtle shadow-[inset_0_1px_2px_rgba(15,30,61,0.08)]', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-700 ease-[var(--ease-out)]',
          pct > 0 && pct < 100 && 'progress-shine',
          barClassName ?? 'bg-gradient-primary',
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 disabled:opacity-50',
        checked ? 'bg-gradient-primary' : 'bg-border-strong',
      )}
    >
      <span
        className={cn(
          'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-300 ease-[var(--ease-spring)]',
          checked ? 'translate-x-6' : 'translate-x-1',
        )}
      />
    </button>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton-shimmer rounded-xl bg-bg-subtle', className)} aria-hidden="true" />;
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: Array<{ value: T; label: string; badge?: string | number; disabled?: boolean }>;
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn('inline-flex flex-wrap items-center gap-1 rounded-xl border border-border/60 bg-bg-subtle p-1', className)}
    >
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={t.disabled}
            onClick={() => onChange(t.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
              active
                ? 'bg-surface text-text font-semibold shadow-sm'
                : 'text-text-muted hover:text-text',
            )}
          >
            <span>{t.label}</span>
            {t.badge !== undefined && (
              <span className="rounded-full bg-accent-soft px-1.5 py-0.2 text-[11px] font-semibold text-accent-fg">
                {t.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
