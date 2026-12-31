import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import {
  Bell,
  Download,
  Palette,
  Quote,
  RotateCcw,
  Shield,
  Target,
  Trash2,
  User as UserIcon,
  Volume2,
} from 'lucide-react';
import { api } from '../lib/api/endpoints';
import { useAuthStore } from '../stores/useAuthStore';
import { useThemeStore } from '../stores/useThemeStore';
import { useUiStore } from '../stores/useUiStore';
import type { AccentKey, BgPreset, DensityMode, ExamType, LevelType, ThemeMode } from '../types/entities';
import { Avatar } from '../components/shared/SharedComponents';
import { PRESET_AVATARS } from '../lib/avatars';
import { Button, Card, Input, Select, Switch } from '../components/ui/primitives';
import { Dialog } from '../components/ui/overlay';
import { cn } from '../lib/cn';

const SETTINGS_TABS = [
  { key: 'profile', label: 'Profile', icon: UserIcon },
  { key: 'goal', label: 'Learning Goal', icon: Target },
  { key: 'appearance', label: 'Appearance', icon: Palette },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'privacy', label: 'Privacy', icon: Shield },
  { key: 'study', label: 'Study Preferences', icon: Volume2 },
  { key: 'quote', label: 'Personal Quote', icon: Quote },
];

const ACCENT_PALETTES: Array<{ key: AccentKey; name: string; swatch: string }> = [
  { key: 'teal', name: 'Ocean Teal', swatch: '#0D9488' },
  { key: 'navy', name: 'Academic Cobalt', swatch: '#1E40AF' },
  { key: 'emerald', name: 'Fresh Meadow', swatch: '#047857' },
  { key: 'indigo', name: 'Deep Dusk', swatch: '#4338CA' },
  { key: 'amber', name: 'Warm Focus', swatch: '#B45309' },
  { key: 'rose', name: 'Soft Berry', swatch: '#BE123C' },
];

const PRESET_QUOTES = [
  'Small daily progress beats occasional perfection.',
  'Learn a little. Improve every day.',
  'Consistency turns effort into fluency.',
  'A word a day builds a stronger voice tomorrow.',
  'Focus on understanding, not rushing.',
];

export function SettingsPage() {
  const { tab = 'profile' } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const clearSession = useAuthStore((s) => s.clearSession);
  const pushToast = useUiStore((s) => s.pushToast);

  const theme = useThemeStore((s) => s.theme);
  const accent = useThemeStore((s) => s.accent);
  const bgPreset = useThemeStore((s) => s.bgPreset);
  const density = useThemeStore((s) => s.density);
  const setAppearance = useThemeStore((s) => s.setAppearance);
  const setAudioPrefs = useThemeStore((s) => s.setAudioPrefs);
  const resetToDefault = useThemeStore((s) => s.resetToDefault);

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [bio, setBio] = useState(user?.profile?.bio ?? '');
  const [quote, setQuote] = useState(user?.profile?.quote ?? '');
  const [timezone, setTimezone] = useState(user?.profile?.timezone ?? 'Asia/Ho_Chi_Minh');
  const [targetExam, setTargetExam] = useState<ExamType>(user?.profile?.targetExam ?? 'IELTS');
  const [currentLevel, setCurrentLevel] = useState<LevelType>(user?.profile?.currentLevel ?? 'FOUNDATION');
  const [wordsPerDay, setWordsPerDay] = useState(user?.goal?.wordsPerDay ?? 20);
  const [minutesPerDay, setMinutesPerDay] = useState(user?.goal?.minutesPerDay ?? 15);
  const [weeklySessions, setWeeklySessions] = useState(user?.goal?.weeklySessions ?? 5);
  const [targetDate, setTargetDate] = useState(user?.goal?.targetDate?.slice(0, 10) ?? '');
  const [reminderTime, setReminderTime] = useState(user?.settings?.reminderTime ?? '20:00');
  const [audioAutoplay, setAudioAutoplay] = useState(user?.settings?.audioAutoplay ?? true);
  const [audioSpeed, setAudioSpeed] = useState(user?.settings?.audioSpeed ?? 1.0);
  const [explainLang, setExplainLang] = useState<'vi' | 'en' | 'both'>(user?.settings?.explainLang ?? 'vi');
  const [showOnRanking, setShowOnRanking] = useState(user?.settings?.showOnRanking ?? true);
  const [showStreak, setShowStreak] = useState(user?.settings?.showStreak ?? true);
  const [saving, setSaving] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);

  if (!SETTINGS_TABS.some((t) => t.key === tab)) {
    return <Navigate to="/app/settings/profile" replace />;
  }

  const syncSettings = async (patch: Record<string, unknown>) => {
    const updated = await api.users.updateSettings(patch);
    if (user) setUser({ ...user, settings: updated });
  };

  const handleAppearanceChange = async (partial: {
    theme?: ThemeMode;
    accent?: AccentKey;
    bgPreset?: BgPreset;
    density?: DensityMode;
  }) => {
    setAppearance(partial);
    try {
      await syncSettings(partial);
    } catch {
      // keep local preview even if offline
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-text">Cài đặt</h1>
        <p className="mt-1 text-sm text-text-muted">Tùy chỉnh hồ sơ, mục tiêu, giao diện & quyền riêng tư.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Vertical tabs desktop / horizontal mobile */}
        <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:col-span-3 lg:flex-col">
          {SETTINGS_TABS.map((t) => {
            const Icon = t.icon;
            const active = t.key === tab;
            return (
              <Link
                key={t.key}
                to={`/app/settings/${t.key}`}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
                  active
                    ? 'bg-accent-soft text-accent-fg font-semibold'
                    : 'text-text-muted hover:bg-bg-subtle hover:text-text',
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Tab content */}
        <Card className="lg:col-span-9 p-6 space-y-5">
          {tab === 'profile' && (
            <>
              <h2 className="font-heading text-lg font-bold">Hồ sơ cá nhân</h2>
              <div className="flex flex-wrap items-center gap-4">
                <Avatar name={displayName || 'U'} avatarUrl={avatarUrl || null} size="xl" />
                <div>
                  <p className="text-xs font-semibold text-text-muted mb-2">Chọn avatar mặc định</p>
                  <div className="flex flex-wrap gap-2">
                    {PRESET_AVATARS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setAvatarUrl(av.id)}
                        className={cn(
                          'flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br text-lg cursor-pointer transition',
                          av.bg,
                          avatarUrl === av.id ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : 'opacity-85 hover:opacity-100',
                        )}
                        title={av.label}
                      >
                        {av.emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-muted">Tên hiển thị</label>
                  <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-muted">Email</label>
                  <Input value={user?.email ?? ''} disabled />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-text-muted">Giới thiệu ngắn (Bio)</label>
                  <Input value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Mục tiêu tiếng Anh của bạn..." />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-muted">Múi giờ (Timezone)</label>
                  <Select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full">
                    <option value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh (GMT+7)</option>
                    <option value="Asia/Tokyo">Asia/Tokyo (GMT+9)</option>
                    <option value="UTC">UTC (GMT+0)</option>
                  </Select>
                </div>
              </div>

              <Button
                variant="navy"
                loading={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    const updated = await api.users.updateProfile({ displayName, avatarUrl, bio, timezone });
                    setUser(updated);
                    pushToast({ title: 'Đã cập nhật hồ sơ!', variant: 'success' });
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                Lưu hồ sơ
              </Button>
            </>
          )}

          {tab === 'goal' && (
            <>
              <h2 className="font-heading text-lg font-bold">Mục tiêu học tập</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-muted">Kỳ thi mục tiêu</label>
                  <Select value={targetExam} onChange={(e) => setTargetExam(e.target.value as ExamType)} className="w-full">
                    <option value="IELTS">IELTS</option>
                    <option value="TOEIC">TOEIC</option>
                    <option value="GENERAL">General English</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-muted">Cấp độ hiện tại</label>
                  <Select value={currentLevel} onChange={(e) => setCurrentLevel(e.target.value as LevelType)} className="w-full">
                    <option value="BEGINNER">Beginner</option>
                    <option value="FOUNDATION">Foundation</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="UPPER_INTERMEDIATE">Upper-Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-muted">Số từ / ngày</label>
                  <Input type="number" min={5} max={200} value={wordsPerDay} onChange={(e) => setWordsPerDay(Number(e.target.value))} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-muted">Số phút / ngày</label>
                  <Input type="number" min={5} max={180} value={minutesPerDay} onChange={(e) => setMinutesPerDay(Number(e.target.value))} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-muted">Số buổi / tuần</label>
                  <Input type="number" min={1} max={7} value={weeklySessions} onChange={(e) => setWeeklySessions(Number(e.target.value))} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-muted">Ngày thi dự kiến</label>
                  <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
                </div>
              </div>
              <Button
                variant="navy"
                loading={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await api.users.updateProfile({ targetExam, currentLevel });
                    await api.users.updateGoal({
                      wordsPerDay,
                      minutesPerDay,
                      weeklySessions,
                      targetDate: targetDate || null,
                    });
                    const fresh = await api.users.me();
                    setUser(fresh);
                    pushToast({ title: 'Đã lưu mục tiêu học tập!', variant: 'success' });
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                Lưu mục tiêu
              </Button>
            </>
          )}

          {tab === 'appearance' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-bold">Giao diện & Màu sắc (WCAG AA)</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    resetToDefault();
                    void syncSettings({ theme: 'light', accent: 'teal', bgPreset: 'warm', density: 'comfortable' });
                    pushToast({ title: 'Đã khôi phục giao diện mặc định' });
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset to default
                </Button>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-text-muted">Chế độ nền</p>
                <div className="flex flex-wrap gap-2">
                  {(['light', 'dark', 'system'] as ThemeMode[]).map((m) => (
                    <Button
                      key={m}
                      variant={theme === m ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => handleAppearanceChange({ theme: m })}
                    >
                      {m === 'light' ? 'Light' : m === 'dark' ? 'Dark' : 'System'}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-text-muted">Bảng màu Accent (6 palette kiểm định tương phản)</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {ACCENT_PALETTES.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => handleAppearanceChange({ accent: p.key })}
                      className={cn(
                        'flex items-center gap-3 rounded-xl border p-3 text-left text-sm font-semibold transition cursor-pointer',
                        accent === p.key ? 'border-accent bg-accent-soft/40' : 'border-border hover:bg-bg-subtle',
                      )}
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full shadow-xs"
                        style={{ backgroundColor: p.swatch }}
                      />
                      <span>{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold text-text-muted">Nền Dashboard</p>
                  <div className="flex gap-2">
                    {(['warm', 'slate', 'clean'] as BgPreset[]).map((b) => (
                      <Button
                        key={b}
                        variant={bgPreset === b ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => handleAppearanceChange({ bgPreset: b })}
                      >
                        {b === 'warm' ? 'Warm Paper' : b === 'slate' ? 'Cool Slate' : 'Pure Clean'}
                      </Button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold text-text-muted">Mật độ hiển thị</p>
                  <div className="flex gap-2">
                    {(['comfortable', 'compact'] as DensityMode[]).map((d) => (
                      <Button
                        key={d}
                        variant={density === d ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => handleAppearanceChange({ density: d })}
                      >
                        {d === 'comfortable' ? 'Comfortable' : 'Compact'}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'notifications' && (
            <>
              <h2 className="font-heading text-lg font-bold">Nhắc học & Thông báo</h2>
              <div className="max-w-xs">
                <label className="mb-1 block text-xs font-semibold text-text-muted">Giờ nhắc ôn tập mỗi ngày</label>
                <Input type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} />
              </div>
              <Button
                variant="navy"
                onClick={async () => {
                  await syncSettings({ reminderTime });
                  pushToast({ title: 'Đã lưu lịch nhắc học!', variant: 'success' });
                }}
              >
                Lưu cài đặt thông báo
              </Button>
            </>
          )}

          {tab === 'privacy' && (
            <>
              <h2 className="font-heading text-lg font-bold">Quyền riêng tư & Dữ liệu</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-border p-4">
                  <div>
                    <p className="text-sm font-bold text-text">Hiển thị trên Bảng xếp hạng công khai</p>
                    <p className="text-xs text-text-muted">Email của bạn luôn được ẩn hoàn toàn.</p>
                  </div>
                  <Switch
                    checked={showOnRanking}
                    label="Hiển thị trên bảng xếp hạng"
                    onChange={async (v) => {
                      setShowOnRanking(v);
                      await syncSettings({ showOnRanking: v });
                    }}
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border p-4">
                  <div>
                    <p className="text-sm font-bold text-text">Hiển thị chuỗi Streak</p>
                    <p className="text-xs text-text-muted">Cho phép hiện số ngày streak trên leaderboard.</p>
                  </div>
                  <Switch
                    checked={showStreak}
                    label="Hiển thị streak"
                    onChange={async (v) => {
                      setShowStreak(v);
                      await syncSettings({ showStreak: v });
                    }}
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Button
                    variant="outline"
                    onClick={async () => {
                      const data = await api.users.exportData();
                      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'self-studying-data.json';
                      a.click();
                      URL.revokeObjectURL(url);
                      pushToast({ title: 'Đã xuất file JSON dữ liệu cá nhân!', variant: 'success' });
                    }}
                  >
                    <Download className="h-4 w-4" /> Tải dữ liệu cá nhân (JSON)
                  </Button>
                  <Button variant="danger" onClick={() => setDeleteDialog(true)}>
                    <Trash2 className="h-4 w-4" /> Xóa tài khoản
                  </Button>
                </div>
              </div>
            </>
          )}

          {tab === 'study' && (
            <>
              <h2 className="font-heading text-lg font-bold">Tùy chọn học tập & Audio</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-border p-4">
                  <div>
                    <p className="text-sm font-bold text-text">Tự động phát âm (Audio Autoplay)</p>
                    <p className="text-xs text-text-muted">Tự đọc từ khi mở thẻ mới trong phiên học.</p>
                  </div>
                  <Switch
                    checked={audioAutoplay}
                    label="Tự động phát âm"
                    onChange={(v) => {
                      setAudioAutoplay(v);
                      setAudioPrefs({ audioAutoplay: v });
                    }}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-text-muted">Tốc độ đọc mặc định</label>
                    <Select
                      value={String(audioSpeed)}
                      onChange={(e) => {
                        const spd = Number(e.target.value);
                        setAudioSpeed(spd);
                        setAudioPrefs({ audioSpeed: spd });
                      }}
                      className="w-full"
                    >
                      <option value="0.75">0.75x (Chậm)</option>
                      <option value="1">1.0x (Chuẩn)</option>
                      <option value="1.25">1.25x (Nhanh)</option>
                      <option value="1.5">1.5x (Rất nhanh)</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-text-muted">Ngôn ngữ giải thích</label>
                    <Select
                      value={explainLang}
                      onChange={(e) => setExplainLang(e.target.value as 'vi' | 'en' | 'both')}
                      className="w-full"
                    >
                      <option value="vi">Tiếng Việt</option>
                      <option value="en">English</option>
                      <option value="both">Song ngữ</option>
                    </Select>
                  </div>
                </div>

                <Button
                  variant="navy"
                  onClick={async () => {
                    await syncSettings({ audioAutoplay, audioSpeed, explainLang });
                    pushToast({ title: 'Đã lưu tùy chọn học tập!', variant: 'success' });
                  }}
                >
                  Lưu tùy chọn
                </Button>
              </div>
            </>
          )}

          {tab === 'quote' && (
            <>
              <h2 className="font-heading text-lg font-bold">Câu Quote truyền cảm hứng</h2>
              <p className="text-xs text-text-muted">Hiển thị ngay dưới lời chào ở Dashboard của bạn.</p>
              <Input value={quote} onChange={(e) => setQuote(e.target.value)} maxLength={180} />
              <div className="flex flex-wrap gap-2">
                {PRESET_QUOTES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuote(q)}
                    className="rounded-full border border-border bg-bg-subtle px-3 py-1 text-xs text-text-muted hover:border-accent hover:text-text cursor-pointer"
                  >
                    “{q}”
                  </button>
                ))}
              </div>
              <Button
                variant="navy"
                loading={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    const updated = await api.users.updateProfile({ quote });
                    setUser(updated);
                    pushToast({ title: 'Đã cập nhật Personal Quote!', variant: 'success' });
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                Lưu Quote
              </Button>
            </>
          )}
        </Card>
      </div>

      <Dialog
        open={deleteDialog}
        onClose={() => setDeleteDialog(false)}
        title="Xác nhận xóa tài khoản"
        description="Hành động này sẽ vô hiệu hóa tài khoản và thu hồi mọi phiên đăng nhập hiện tại."
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteDialog(false)}>Hủy</Button>
          <Button
            variant="danger"
            onClick={async () => {
              await api.users.deleteAccount();
              clearSession();
              navigate('/');
            }}
          >
            Xác nhận xóa
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
