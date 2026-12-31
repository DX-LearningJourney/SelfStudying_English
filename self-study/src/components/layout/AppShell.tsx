import { useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flame,
  GraduationCap,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  Swords,
  Trophy,
  User as UserIcon,
  WifiOff,
  X,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { api } from '../../lib/api/endpoints';
import { queryKeys } from '../../lib/api/queryKeys';
import { disconnectChallengeSocket } from '../../lib/socket';
import { useOnlineStatus } from '../../hooks/useSpeech';
import { useAuthStore } from '../../stores/useAuthStore';
import { useThemeStore } from '../../stores/useThemeStore';
import { useUiStore } from '../../stores/useUiStore';
import { Avatar, BrandLogo } from '../shared/SharedComponents';
import { Button, Input } from '../ui/primitives';
import { Dialog, DropdownMenu } from '../ui/overlay';

const NAV_ITEMS = [
  { to: '/app/dashboard', label: 'Trang chủ', icon: Home, badgeDue: false },
  { to: '/app/vocabulary', label: 'Học từ vựng', icon: BookOpen, badgeDue: true },
  { to: '/app/practice', label: 'Học tập', icon: GraduationCap, badgeDue: false },
  { to: '/app/ranking', label: 'Xếp hạng', icon: Trophy, badgeDue: false },
  { to: '/app/challenge', label: 'Thách đấu', icon: Swords, badgeDue: false },
  { to: '/app/settings/profile', label: 'Cài đặt', icon: Settings, badgeDue: false, matchPrefix: '/app/settings' },
];

export function AppShell() {
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);
  const theme = useThemeStore((s) => s.theme);
  const setAppearance = useThemeStore((s) => s.setAppearance);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const mobileDrawerOpen = useUiStore((s) => s.mobileDrawerOpen);
  const setMobileDrawerOpen = useUiStore((s) => s.setMobileDrawerOpen);
  const helpModalOpen = useUiStore((s) => s.helpModalOpen);
  const setHelpModalOpen = useUiStore((s) => s.setHelpModalOpen);
  const pushToast = useUiStore((s) => s.pushToast);

  const [searchTerm, setSearchTerm] = useState('');
  const [feedbackText, setFeedbackText] = useState('');

  const summaryQuery = useQuery({
    queryKey: queryKeys.dashboard.summary,
    queryFn: api.dashboard.summary,
    staleTime: 30_000,
  });

  const dueCount = summaryQuery.data?.dueCount ?? 0;
  const xp = summaryQuery.data?.xp.total ?? user?.profile?.xp ?? 0;
  const level = summaryQuery.data?.xp.level ?? user?.profile?.level ?? 1;
  const streak = summaryQuery.data?.streak.current ?? user?.streak?.currentStreak ?? 0;

  const handleLogout = async () => {
    try {
      await api.auth.logout();
    } catch {
      // ignore
    }
    disconnectChallengeSocket();
    clearSession();
    navigate('/login');
  };

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    navigate(`/app/vocabulary?q=${encodeURIComponent(searchTerm.trim())}`);
  };

  return (
    <div className="flex min-h-screen bg-bg text-text">
      {/* Desktop + Tablet Sidebar */}
      <aside
        aria-label="Thanh điều hướng ứng dụng"
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-surface transition-all duration-200 md:flex',
          collapsed ? 'w-[72px]' : 'w-[72px] lg:w-[248px]',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link to="/app/dashboard" className="overflow-hidden">
            <div className={cn(collapsed ? 'block' : 'block lg:hidden')}>
              <BrandLogo compact />
            </div>
            <div className={cn(collapsed ? 'hidden' : 'hidden lg:block')}>
              <BrandLogo />
            </div>
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
            className="hidden rounded-lg p-1.5 text-text-subtle hover:bg-bg-subtle hover:text-text lg:inline-flex cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-2.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                className={({ isActive }) => {
                  const active =
                    isActive || (item.matchPrefix && window.location.pathname.startsWith(item.matchPrefix));
                  return cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                    active
                      ? 'bg-accent-soft text-accent-fg font-semibold'
                      : 'text-text-muted hover:bg-bg-subtle hover:text-text',
                    collapsed ? 'justify-center' : 'justify-center lg:justify-start',
                  );
                }}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
                <span className={cn('truncate', collapsed ? 'hidden' : 'hidden lg:inline')}>
                  {item.label}
                </span>
                {item.badgeDue && dueCount > 0 && (
                  <span
                    className={cn(
                      'ml-auto rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums',
                      collapsed ? 'hidden' : 'hidden lg:inline-block',
                    )}
                  >
                    {dueCount}
                  </span>
                )}
              </NavLink>
            );
          })}

          <div className="my-2 border-t border-border" />

          <button
            type="button"
            onClick={() => setHelpModalOpen(true)}
            title="Trợ giúp & Góp ý"
            className={cn(
              'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-text-muted hover:bg-bg-subtle hover:text-text transition cursor-pointer',
              collapsed ? 'justify-center' : 'justify-center lg:justify-start',
            )}
          >
            <HelpCircle className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
            <span className={cn(collapsed ? 'hidden' : 'hidden lg:inline')}>Trợ giúp / Góp ý</span>
          </button>
        </nav>

        {/* Pinned Profile Mini */}
        {user && (
          <div className="border-t border-border p-3">
            <div
              className={cn(
                'flex items-center gap-2.5',
                collapsed ? 'justify-center' : 'justify-center lg:justify-between',
              )}
            >
              <Link
                to="/app/settings/profile"
                className="flex min-w-0 items-center gap-2.5 hover:opacity-90"
              >
                <Avatar name={user.displayName} avatarUrl={user.avatarUrl} size="sm" />
                <div className={cn('min-w-0', collapsed ? 'hidden' : 'hidden lg:block')}>
                  <p className="truncate text-sm font-semibold text-text">{user.displayName}</p>
                  <p className="text-xs text-text-subtle tabular-nums">
                    Lv.{level} • {xp} XP
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Đăng xuất"
                title="Đăng xuất"
                className={cn(
                  'rounded-lg p-1.5 text-text-subtle hover:bg-danger-soft hover:text-danger cursor-pointer',
                  collapsed ? 'hidden' : 'hidden lg:inline-flex',
                )}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 md:pb-0">
        {!online && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 bg-warning px-4 py-2 text-xs font-semibold text-white"
          >
            <WifiOff className="h-4 w-4" />
            <span>Bạn đang ngoại tuyến. Một số thao tác lưu tiến độ sẽ tạm khóa cho tới khi có mạng.</span>
          </div>
        )}

        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3 md:hidden">
            <Link to="/app/dashboard">
              <BrandLogo compact />
            </Link>
          </div>

          <form onSubmit={handleQuickSearch} className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm nhanh từ vựng, nghĩa tiếng Việt..."
              aria-label="Tìm nhanh từ vựng"
              className="h-9 bg-bg-subtle pl-9 text-sm"
            />
          </form>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-1.5 rounded-full bg-lime-soft px-3 py-1 text-xs font-bold text-lime-fg sm:inline-flex tabular-nums">
              <Flame className="h-3.5 w-3.5 fill-current" />
              <span>{streak} ngày</span>
            </div>

            <Button
              variant="ghost"
              size="icon"
              aria-label="Chuyển chế độ Sáng / Tối"
              onClick={() => setAppearance({ theme: theme === 'dark' ? 'light' : 'dark' })}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {user && (
              <DropdownMenu
                trigger={
                  <button
                    type="button"
                    aria-label="Mở menu tài khoản"
                    className="flex items-center gap-2 rounded-full p-0.5 hover:opacity-90 cursor-pointer"
                  >
                    <Avatar name={user.displayName} avatarUrl={user.avatarUrl} size="sm" />
                  </button>
                }
                items={[
                  {
                    label: 'Hồ sơ & Cài đặt',
                    icon: <UserIcon className="h-4 w-4" />,
                    onClick: () => navigate('/app/settings/profile'),
                  },
                  {
                    label: 'Giao diện & Màu sắc',
                    icon: <Settings className="h-4 w-4" />,
                    onClick: () => navigate('/app/settings/appearance'),
                  },
                  {
                    label: 'Trợ giúp & FAQ',
                    icon: <HelpCircle className="h-4 w-4" />,
                    onClick: () => setHelpModalOpen(true),
                  },
                  {
                    label: 'Đăng xuất',
                    icon: <LogOut className="h-4 w-4" />,
                    danger: true,
                    onClick: handleLogout,
                  },
                ]}
              />
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-border bg-surface px-1 md:hidden"
      >
        {[
          { to: '/app/dashboard', label: 'Trang chủ', icon: Home },
          { to: '/app/vocabulary', label: 'Từ vựng', icon: BookOpen },
          { to: '/app/practice', label: 'Học tập', icon: GraduationCap },
          { to: '/app/challenge', label: 'Thách đấu', icon: Swords },
        ].map((m) => {
          const Icon = m.icon;
          return (
            <NavLink
              key={m.to}
              to={m.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium',
                  isActive ? 'text-accent font-semibold' : 'text-text-subtle',
                )
              }
            >
              <Icon className="h-5 w-5" strokeWidth={1.75} />
              <span>{m.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium text-text-subtle cursor-pointer"
        >
          <Menu className="h-5 w-5" strokeWidth={1.75} />
          <span>Thêm</span>
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/60 md:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="absolute bottom-0 left-0 right-0 rounded-t-2xl border-t border-border bg-surface p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-heading text-base font-bold">Menu mở rộng</span>
              <button
                type="button"
                aria-label="Đóng menu"
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-lg p-1 text-text-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/app/ranking"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex items-center gap-2.5 rounded-xl border border-border p-3 text-sm font-medium"
              >
                <Trophy className="h-4 w-4 text-accent" /> Xếp hạng
              </Link>
              <Link
                to="/app/settings/profile"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex items-center gap-2.5 rounded-xl border border-border p-3 text-sm font-medium"
              >
                <Settings className="h-4 w-4 text-accent" /> Cài đặt
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  setHelpModalOpen(true);
                }}
                className="flex items-center gap-2.5 rounded-xl border border-border p-3 text-sm font-medium"
              >
                <HelpCircle className="h-4 w-4 text-accent" /> Trợ giúp
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2.5 rounded-xl border border-danger/30 p-3 text-sm font-medium text-danger"
              >
                <LogOut className="h-4 w-4" /> Đăng xuất
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help & Feedback Dialog */}
      <Dialog
        open={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        title="Trợ giúp & Góp ý nội dung"
        description="Phím tắt học nhanh & gửi báo lỗi học thuật cho đội ngũ biên tập."
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-xl bg-bg-subtle p-3.5">
            <p className="font-semibold text-text">Phím tắt trong phiên học / ôn tập:</p>
            <ul className="mt-1.5 space-y-1 text-xs text-text-muted">
              <li>• <kbd className="rounded bg-surface px-1.5 py-0.5 font-mono">Space</kbd> — Lật thẻ Flashcard</li>
              <li>• <kbd className="rounded bg-surface px-1.5 py-0.5 font-mono">1 / 2 / 3 / 4</kbd> — Đánh giá Again / Hard / Good / Easy</li>
              <li>• <kbd className="rounded bg-surface px-1.5 py-0.5 font-mono">A</kbd> — Nghe phát âm từ hiện tại</li>
            </ul>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text-muted">
              Gửi góp ý hoặc báo lỗi từ vựng / câu hỏi
            </label>
            <textarea
              rows={3}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Mô tả từ vựng hoặc trải nghiệm bạn muốn cải thiện..."
              className="w-full rounded-xl border border-border-strong bg-surface p-3 text-sm text-text focus:border-accent"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setHelpModalOpen(false)}>
              Đóng
            </Button>
            <Button
              onClick={() => {
                if (!feedbackText.trim()) return;
                setFeedbackText('');
                setHelpModalOpen(false);
                pushToast({
                  title: 'Cảm ơn bạn đã góp ý!',
                  description: 'Phản hồi đã được ghi nhận cho đội ngũ nội dung.',
                  variant: 'success',
                });
              }}
            >
              Gửi góp ý
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
