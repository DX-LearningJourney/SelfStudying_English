/** Timezone-safe YYYY-MM-DD helpers using Intl.DateTimeFormat */
export function getLocalDateString(date: Date, timeZone: string): string {
  let tz = timeZone || 'Asia/Ho_Chi_Minh';
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(date);
  } catch {
    tz = 'Asia/Ho_Chi_Minh';
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function dateOnlyFromString(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function getTodayUtcDateOnly(timeZone: string, now = new Date()): Date {
  return dateOnlyFromString(getLocalDateString(now, timeZone));
}

export function addUtcDays(date: Date, delta: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + delta);
  return copy;
}

export function formatIsoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getStartOfIsoWeek(now = new Date()): Date {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() - (day - 1));
  return d;
}

export function getStartOfMonth(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export function levelFromXp(totalXp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, totalXp) / 50)) + 1;
}

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return (level - 1) * (level - 1) * 50;
}

const LEVEL_TITLES = [
  'Newcomer',
  'Beginner',
  'Learner',
  'Builder',
  'Achiever',
  'Word Explorer',
  'Vocab Seeker',
  'Fluent Starter',
  'Lexi Master',
  'Language Scholar',
];

export function levelTitle(level: number): string {
  if (level <= 0) return LEVEL_TITLES[0];
  return LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];
}

export function resolvePublicBaseUrl(rawFrontendUrl?: string): string {
  const explicit = rawFrontendUrl
    ?.split(',')
    .map((s) => s.trim())
    .find(Boolean);
  if (explicit) return explicit.replace(/\/+$/, '');

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_BRANCH_URL ||
    process.env.VERCEL_URL;
  if (vercelHost) return `https://${vercelHost}`;

  return `http://localhost:${process.env.PORT ?? 3000}`;
}

export function parseAllowedOrigins(raw: string | undefined): string[] {
  const origins = new Set<string>();

  if (raw) {
    for (const item of raw.split(',')) {
      const trimmed = item.trim().replace(/\/+$/, '');
      if (trimmed) origins.add(trimmed);
    }
  }

  for (const host of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    if (host?.trim()) {
      origins.add(`https://${host.trim()}`);
    }
  }

  if (process.env.VERCEL_ENV !== 'production') {
    origins.add('http://localhost:3000');
    origins.add('http://localhost:5173');
  }

  if (origins.size === 0) {
    origins.add('http://localhost:3000');
    origins.add('http://localhost:5173');
  }

  return Array.from(origins);
}

export function parseSameSite(raw: string | undefined): 'lax' | 'strict' | 'none' {
  const v = (raw ?? 'lax').toLowerCase();
  if (v === 'strict' || v === 'none' || v === 'lax') return v;
  return 'lax';
}
