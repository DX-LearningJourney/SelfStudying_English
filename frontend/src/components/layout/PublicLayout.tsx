import { Link } from 'react-router';
import { Moon, Sun } from 'lucide-react';
import { BrandLogo } from '../shared/SharedComponents';
import { Button } from '../ui/primitives';
import { useThemeStore } from '../../stores/useThemeStore';
import { useAuthStore } from '../../stores/useAuthStore';

export function PublicHeader() {
  const theme = useThemeStore((s) => s.theme);
  const setAppearance = useThemeStore((s) => s.setAppearance);
  const user = useAuthStore((s) => s.user);

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" aria-label="Trang chủ Self-Studying">
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-text-muted md:flex" aria-label="Điều hướng chính">
          <a href="#features" className="hover:text-text transition">Tính năng</a>
          <a href="#how-it-works" className="hover:text-text transition">Cách học</a>
          <a href="#roadmap" className="hover:text-text transition">Lộ trình</a>
          <a href="#faq" className="hover:text-text transition">FAQ</a>
        </nav>

        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Đổi giao diện Sáng / Tối"
            onClick={() => setAppearance({ theme: theme === 'dark' ? 'light' : 'dark' })}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          {user ? (
            <Link to="/app/dashboard">
              <Button variant="primary" size="md">Vào Dashboard</Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="md">Đăng nhập</Button>
              </Link>
              <Link to="/register">
                <Button variant="navy" size="md">Bắt đầu miễn phí</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-surface py-12">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center">
        <div>
          <BrandLogo />
          <p className="mt-2 max-w-sm text-sm text-text-muted">
            Learn a little. Improve every day. — Mỗi ngày một bước tiến chinh phục IELTS & TOEIC.
          </p>
        </div>
        <div className="flex flex-wrap gap-6 text-sm text-text-muted">
          <a href="#features" className="hover:text-text">Tính năng</a>
          <a href="#roadmap" className="hover:text-text">Lộ trình tham khảo</a>
          <a href="#faq" className="hover:text-text">Câu hỏi thường gặp</a>
          <Link to="/login" className="hover:text-text">Đăng nhập</Link>
          <Link to="/register" className="hover:text-text">Đăng ký</Link>
        </div>
      </div>
      <div className="mx-auto mt-8 max-w-7xl border-t border-border px-4 pt-6 text-xs text-text-subtle sm:px-6">
        © 2026 Self-Studying. Nội dung từ vựng và bài đọc tự biên soạn phục vụ học tập.
      </div>
    </footer>
  );
}
