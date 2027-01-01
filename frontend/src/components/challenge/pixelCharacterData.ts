import type { PixelCharacterId } from '../../stores/useChallengeStore';

export interface PixelCharacterMeta {
  id: PixelCharacterId;
  name: string;
  role: string;
  trait: string;
  accentHex: string;
  bgClass: string;
  badgeText: string;
}

export const PIXEL_CHARACTERS: PixelCharacterMeta[] = [
  {
    id: 'knight',
    name: 'Hiệp Sĩ Từ Vựng',
    role: 'Word Knight',
    trait: 'Giáp thép • Đấu 1v1',
    accentHex: '#14B8A6',
    bgClass: 'from-teal-500/25 to-slate-900/80',
    badgeText: 'ATK +10',
  },
  {
    id: 'mage',
    name: 'Pháp Sư Ngữ Pháp',
    role: 'Arcane Mage',
    trait: 'Trượng sao • IELTS Pro',
    accentHex: '#818CF8',
    bgClass: 'from-indigo-500/30 to-slate-900/80',
    badgeText: 'INT +12',
  },
  {
    id: 'archer',
    name: 'Cung Thủ Phản Xạ',
    role: 'Swift Ranger',
    trait: 'Tốc độ • Bắn chuẩn',
    accentHex: '#34D399',
    bgClass: 'from-emerald-500/25 to-slate-900/80',
    badgeText: 'SPD +15',
  },
  {
    id: 'cyber',
    name: 'Chiến Binh Cyber',
    role: 'Cyber Scholar',
    trait: 'Kính AI • Dictation',
    accentHex: '#22D3EE',
    bgClass: 'from-cyan-500/25 to-slate-900/80',
    badgeText: 'ACC +14',
  },
  {
    id: 'alchemist',
    name: 'Nhà Giả Kim',
    role: 'Gold Alchemist',
    trait: 'Thuốc XP • Luyện trí',
    accentHex: '#FBBF24',
    bgClass: 'from-amber-500/25 to-slate-900/80',
    badgeText: 'LUK +11',
  },
  {
    id: 'cat',
    name: 'Mèo Học Giả',
    role: 'Pixel Neko',
    trait: 'Nghe thính • Dễ thương',
    accentHex: '#FB7185',
    bgClass: 'from-rose-500/25 to-slate-900/80',
    badgeText: 'EAR +13',
  },
];

export function getPixelCharacter(id?: string | null): PixelCharacterMeta {
  return PIXEL_CHARACTERS.find((c) => c.id === id) ?? PIXEL_CHARACTERS[0];
}
