export interface RandomAvatarOption {
  index: number;
  url: string;
  label: string;
}

/** 12 illustrated avatars located in `frontend/public/random_avatar/avatar1..12.jpg` */
export const RANDOM_AVATARS: RandomAvatarOption[] = [
  { index: 1, url: '/random_avatar/avatar1.jpg', label: 'Buddy #1' },
  { index: 2, url: '/random_avatar/avatar2.jpg', label: 'Scholar #2' },
  { index: 3, url: '/random_avatar/avatar3.jpg', label: 'Explorer #3' },
  { index: 4, url: '/random_avatar/avatar4.jpg', label: 'Dreamer #4' },
  { index: 5, url: '/random_avatar/avatar5.jpg', label: 'Sprinter #5' },
  { index: 6, url: '/random_avatar/avatar6.jpg', label: 'Voyager #6' },
  { index: 7, url: '/random_avatar/avatar7.jpg', label: 'Thinker #7' },
  { index: 8, url: '/random_avatar/avatar8.jpg', label: 'Captain #8' },
  { index: 9, url: '/random_avatar/avatar9.jpg', label: 'Creator #9' },
  { index: 10, url: '/random_avatar/avatar10.jpg', label: 'Pioneer #10' },
  { index: 11, url: '/random_avatar/avatar11.jpg', label: 'Champion #11' },
  { index: 12, url: '/random_avatar/avatar12.jpg', label: 'Legend #12' },
];

/** Optional emoji presets preserved for backward compatibility */
export const PRESET_AVATARS: Array<{ id: string; label: string; bg: string; emoji: string }> = [
  { id: 'preset:owl', label: 'Wise Owl', bg: 'from-teal-500 to-emerald-600', emoji: '🦉' },
  { id: 'preset:fox', label: 'Clever Fox', bg: 'from-amber-500 to-orange-600', emoji: '🦊' },
  { id: 'preset:dolphin', label: 'Ocean Dolphin', bg: 'from-sky-500 to-blue-700', emoji: '🐬' },
  { id: 'preset:cat', label: 'Study Cat', bg: 'from-indigo-500 to-purple-600', emoji: '🐱' },
  { id: 'preset:panda', label: 'Calm Panda', bg: 'from-emerald-500 to-teal-700', emoji: '🐼' },
  { id: 'preset:rocket', label: 'Explorer', bg: 'from-rose-500 to-pink-600', emoji: '🚀' },
];

export function pickRandomAvatarUrl(excludeUrl?: string | null): string {
  const pool = RANDOM_AVATARS.filter((a) => a.url !== excludeUrl);
  const list = pool.length > 0 ? pool : RANDOM_AVATARS;
  return list[Math.floor(Math.random() * list.length)].url;
}

/** Deterministic fallback avatar when `avatarUrl` is empty/null */
export function getFallbackAvatarUrl(seed: string): string {
  let hash = 0;
  const clean = seed || 'self-studying';
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  const idx = (hash % RANDOM_AVATARS.length) + 1;
  return `/random_avatar/avatar${idx}.jpg`;
}

export type RankTierKey = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

export interface RankTierInfo {
  key: RankTierKey;
  name: string;
  nameVi: string;
  icon: string;
  minXp: number;
  nextXp: number | null;
  nextRankName: string | null;
  nextRankNameVi: string | null;
  progressPct: number;
  remainingXp: number;
  /** Ring & outer glow inspired by `profile.ejs` rank borders */
  ringClass: string;
  /** Soft pill badge styles */
  badgeClass: string;
  /** Progress bar fill gradient */
  barClass: string;
}

const RANK_LADDER: Array<{
  key: RankTierKey;
  name: string;
  nameVi: string;
  icon: string;
  minXp: number;
  ringClass: string;
  badgeClass: string;
  barClass: string;
}> = [
  {
    key: 'bronze',
    name: 'Bronze',
    nameVi: 'Đồng',
    icon: '🟤',
    minXp: 0,
    ringClass: 'p-[2.5px] bg-gradient-to-tr from-[#9A3412] via-[#D97706] to-[#FDE68A] shadow-[0_2px_10px_rgba(180,83,9,0.28)]',
    badgeClass: 'bg-amber-100/90 text-amber-900 border-amber-300 dark:bg-amber-500/18 dark:text-amber-200 dark:border-amber-500/35',
    barClass: 'bg-gradient-to-r from-amber-600 to-orange-500',
  },
  {
    key: 'silver',
    name: 'Silver',
    nameVi: 'Bạc',
    icon: '⚪',
    minXp: 300,
    ringClass: 'p-[2.5px] bg-gradient-to-tr from-[#64748B] via-[#E2E8F0] to-[#94A3B8] shadow-[0_2px_10px_rgba(148,163,184,0.32)]',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-400/18 dark:text-slate-200 dark:border-slate-400/35',
    barClass: 'bg-gradient-to-r from-slate-400 to-slate-600',
  },
  {
    key: 'gold',
    name: 'Gold',
    nameVi: 'Vàng',
    icon: '🟡',
    minXp: 800,
    ringClass: 'p-[3px] bg-gradient-to-tr from-[#B45309] via-[#FACC15] to-[#FEF08A] shadow-[0_0_14px_rgba(250,204,21,0.42)]',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-400/70 dark:bg-amber-400/20 dark:text-amber-200 dark:border-amber-400/40',
    barClass: 'bg-gradient-to-r from-amber-400 via-yellow-500 to-orange-500',
  },
  {
    key: 'platinum',
    name: 'Platinum',
    nameVi: 'Bạch Kim',
    icon: '✨',
    minXp: 1500,
    ringClass: 'p-[3px] bg-gradient-to-tr from-[#0F766E] via-[#5EEAD4] to-[#E0F2FE] shadow-[0_0_16px_rgba(45,212,191,0.45)]',
    badgeClass: 'bg-teal-100/90 text-teal-900 border-teal-400/70 dark:bg-teal-400/18 dark:text-teal-200 dark:border-teal-400/40',
    barClass: 'bg-gradient-to-r from-teal-400 via-cyan-500 to-emerald-500',
  },
  {
    key: 'diamond',
    name: 'Diamond',
    nameVi: 'Kim Cương',
    icon: '💎',
    minXp: 2400,
    ringClass: 'p-[3px] bg-gradient-to-tr from-[#4F46E5] via-[#38BDF8] to-[#E0F2FE] shadow-[0_0_18px_rgba(56,189,248,0.5)]',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-400/70 dark:bg-sky-400/20 dark:text-sky-200 dark:border-sky-400/40',
    barClass: 'bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500',
  },
];

export function getRankFromXp(rawXp = 0): RankTierInfo {
  const xp = Math.max(0, Math.floor(rawXp));
  let idx = 0;
  for (let i = 0; i < RANK_LADDER.length; i++) {
    if (xp >= RANK_LADDER[i].minXp) idx = i;
  }

  const current = RANK_LADDER[idx];
  const next = idx < RANK_LADDER.length - 1 ? RANK_LADDER[idx + 1] : null;
  const span = next ? Math.max(1, next.minXp - current.minXp) : 1;
  const progressPct = next
    ? Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / span) * 100)))
    : 100;

  return {
    key: current.key,
    name: current.name,
    nameVi: current.nameVi,
    icon: current.icon,
    minXp: current.minXp,
    nextXp: next ? next.minXp : null,
    nextRankName: next ? next.name : null,
    nextRankNameVi: next ? next.nameVi : null,
    progressPct,
    remainingXp: next ? Math.max(0, next.minXp - xp) : 0,
    ringClass: current.ringClass,
    badgeClass: current.badgeClass,
    barClass: current.barClass,
  };
}
