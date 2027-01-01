import type { LevelType, VocabStatus } from '../types/entities';

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('vi-VN').format(n);
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}p ${s}s` : `${m} phút`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(d);
}

export function formatFullDate(date = new Date()): string {
  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export interface TimeGreetingMeta {
  greeting: string;
  subtitle: string;
  badge: string;
}

export function getTimeGreetingMeta(name: string): TimeGreetingMeta {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) {
    return {
      greeting: `Chào buổi sáng, ${name}!`,
      subtitle: 'Khởi động ngày mới nhẹ nhàng với 10 phút từ vựng nhé?',
      badge: '🌅 Buổi sáng tràn năng lượng',
    };
  }
  if (h >= 12 && h < 18) {
    return {
      greeting: `Chào buổi chiều, ${name}!`,
      subtitle: 'Giờ nghỉ ngắn — ôn vài từ để nạp lại sự tập trung nào!',
      badge: '☀️ Nhịp học buổi chiều',
    };
  }
  if (h >= 18 && h < 23) {
    return {
      greeting: `Chào buổi tối, ${name}!`,
      subtitle: 'Khép lại ngày hôm nay với phiên học 10 phút thật trọn vẹn nhé?',
      badge: '🌙 Phiên tối tập trung',
    };
  }
  return {
    greeting: `Chào cú đêm chăm chỉ, ${name}!`,
    subtitle: 'Ôn nhẹ vài từ đến hạn rồi nghỉ ngơi để não bộ ghi nhớ sâu hơn nhé!',
    badge: '✨ Khung giờ yên tĩnh',
  };
}

export function getTimeGreeting(name: string): string {
  return getTimeGreetingMeta(name).greeting;
}

export const LEVEL_LABELS: Record<LevelType, string> = {
  BEGINNER: 'Beginner',
  FOUNDATION: 'Foundation',
  INTERMEDIATE: 'Intermediate',
  UPPER_INTERMEDIATE: 'Upper-Intermediate',
  ADVANCED: 'Advanced',
};

export const STATUS_META: Record<
  VocabStatus,
  { label: string; className: string }
> = {
  NEW: {
    label: 'Mới',
    className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
  LEARNING: {
    label: 'Đang học',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  },
  REVIEW: {
    label: 'Đến hạn',
    className: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
  },
  MASTERED: {
    label: 'Thành thạo',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  DIFFICULT: {
    label: 'Từ khó',
    className: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
  },
};
