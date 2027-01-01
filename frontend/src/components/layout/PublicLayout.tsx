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
    <header className="sticky top-0 z-30 border-b border-border/70 bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" aria-label="Trang chủ Self-Studying">
          <BrandLogo />
        </Link>

        <nav
          className="hidden items-center gap-7 text-sm font-semibold text-text-muted md:flex"
          aria-label="Điều hướng chính"
        >
          <a href="#features" className="hover:text-text transition">
            Tính năng
          </a>
          <a href="#skills" className="hover:text-text transition">
            Kỹ năng
          </a>
          <a href="#roadmap" className="hover:text-text transition">
            Lộ trình
          </a>
          <a href="#faq" className="hover:text-text transition">
            FAQ
          </a>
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
              <Button variant="primary" size="md" className="rounded-full px-5">
                Vào Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="md" className="rounded-full">
                  Đăng nhập
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="navy" size="md" className="rounded-full px-5">
                  Bắt đầu miễn phí
                </Button>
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
    <footer className="border-t border-border bg-surface py-14">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <BrandLogo />
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-text-muted">
            Learn a little. Improve every day. — Nền tảng học từ vựng IELTS, TOEIC & General English
            ngắn gọn 5–15 phút mỗi ngày với Spaced Repetition.
          </p>
        </div>

        <div className="md:col-span-3 space-y-2.5 text-sm">
          <p className="font-heading text-xs font-extrabold uppercase tracking-wider text-text-subtle">
            Sản phẩm
          </p>
          <ul className="space-y-2 text-text-muted">
            <li><a href="#features" className="hover:text-text">Tính năng nổi bật</a></li>
            <li><a href="#skills" className="hover:text-text">Luyện 4 kỹ năng</a></li>
            <li><a href="#roadmap" className="hover:text-text">Lộ trình tham khảo</a></li>
            <li><a href="#faq" className="hover:text-text">Câu hỏi thường gặp</a></li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-2.5 text-sm">
          <p className="font-heading text-xs font-extrabold uppercase tracking-wider text-text-subtle">
            Bắt đầu nhanh
          </p>
          <ul className="space-y-2 text-text-muted">
            <li><Link to="/login" className="hover:text-text">Đăng nhập / Tài khoản Demo Alex</Link></li>
            <li><Link to="/register" className="hover:text-text">Tạo tài khoản miễn phí</Link></li>
            <li><Link to="/forgot-password" className="hover:text-text">Khôi phục mật khẩu</Link></li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-col justify-between gap-2 border-t border-border px-4 pt-6 text-xs text-text-subtle sm:flex-row sm:px-6">
        <span>© 2026 Self-Studying. Nội dung từ vựng và bài luyện tự biên soạn phục vụ học tập.</span>
        <span>IELTS • TOEIC • General English</span>
      </div>
    </footer>
  );
}
