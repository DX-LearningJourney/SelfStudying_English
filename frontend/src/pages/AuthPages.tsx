import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Eye, EyeOff, Flame, Sparkles } from 'lucide-react';
import { api } from '../lib/api/endpoints';
import { API_BASE, ApiError, refreshAccessToken } from '../lib/api/client';
import { queryKeys } from '../lib/api/queryKeys';
import { useAuthStore } from '../stores/useAuthStore';
import { useThemeStore } from '../stores/useThemeStore';
import { useUiStore } from '../stores/useUiStore';
import { BrandLogo } from '../components/shared/SharedComponents';
import { Button, Input } from '../components/ui/primitives';
import { Tooltip } from '../components/ui/overlay';

function AuthSplitLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-12">
      {/* Left Inspiration Panel with Custom Background Artwork */}
      <div className="relative hidden overflow-hidden bg-navy-950 p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
        {/* Background Image */}
        <img
          src="/auth-hero-bg.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center scale-[1.01]"
        />
        {/* Layered Gradient Veil for Crisp Typography Contrast while Showcasing Window Artwork */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-950/80 via-navy-950/30 to-navy-950/92"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_85%,rgba(13,148,136,0.28),transparent_55%)]"
        />

        {/* Top Brand Header */}
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5 drop-shadow">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary font-heading text-base font-extrabold text-on-accent shadow-glow ring-1 ring-white/20">
              S
            </div>
            <div>
              <span className="font-heading text-lg font-extrabold tracking-tight text-white">
                Self-Studying
              </span>
              <span className="block text-[11px] font-medium text-teal-200/90">
                IELTS • TOEIC • General
              </span>
            </div>
          </Link>
        </div>

        {/* Bottom Frosted Glass Inspiration Card */}
        <div className="relative z-10 space-y-5 rounded-3xl border border-white/15 bg-navy-950/55 p-6 shadow-lg backdrop-blur-md">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/25 bg-teal-400/15 px-3 py-1 text-xs font-semibold text-teal-200">
            <Sparkles className="h-3.5 w-3.5" /> Learn a little. Improve every day.
          </span>
          <h2 className="font-heading text-2xl font-extrabold leading-snug text-white xl:text-[28px]">
            Mỗi ngày một bước tiến — chinh phục tiếng Anh theo mục tiêu của bạn.
          </h2>
          <p className="text-sm leading-relaxed text-slate-200/90">
            “Small daily progress beats occasional perfection.” — Chỉ 10 phút chủ động nhớ lại mỗi ngày
            giúp vốn từ IELTS & TOEIC đi vào trí nhớ dài hạn.
          </p>
          <div className="inline-flex items-center gap-3 rounded-2xl border border-white/12 bg-white/10 px-4 py-3 backdrop-blur-xs">
            <Flame className="h-6 w-6 shrink-0 fill-[#FDBA74] text-[#FB923C]" />
            <div>
              <p className="text-xs text-slate-200/85">Mục tiêu gợi ý hôm nay</p>
              <p className="text-sm font-bold text-white">10 từ mới + 8 từ đến hạn ôn tập</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-300/80">
          © 2027 Self-Studying • IELTS & TOEIC Vocabulary
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 lg:hidden">
            <Link to="/">
              <BrandLogo />
            </Link>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function GoogleButton({ label }: { label: string }) {
  const cfg = useQuery({
    queryKey: queryKeys.authConfig,
    queryFn: api.auth.config,
    staleTime: 60_000,
  });
  const enabled = cfg.data?.googleEnabled ?? false;

  const handleGoogleClick = () => {
    if (!enabled) return;
    if (cfg.data?.mode === 'supabase' && cfg.data.supabaseAuthorizeUrl) {
      const redirectTo = `${window.location.origin}/auth/callback`;
      window.location.href = `${cfg.data.supabaseAuthorizeUrl}&redirect_to=${encodeURIComponent(redirectTo)}`;
      return;
    }
    window.location.href = `${API_BASE}/auth/google`;
  };

  const btn = (
    <Button
      variant="outline"
      disabled={!enabled}
      onClick={handleGoogleClick}
      className="mx-auto h-[46px] min-w-[272px] sm:min-w-[304px] rounded-2xl px-7 text-[16.5px] font-semibold gap-3 shadow-sm hover:-translate-y-0.5 hover:border-accent/55 hover:shadow-md"
    >
      <svg className="h-[19px] w-[19px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24A7.18 7.18 0 0 1 4.9 12c0-.78.14-1.54.38-2.24V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.92.46 3.74 1.29 5.38l3.99-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
        />
      </svg>
      <span>{label}</span>
    </Button>
  );

  if (!enabled) {
    return (
      <div className="flex w-full justify-center">
        <Tooltip content="Cần cấu hình GOOGLE_CLIENT_ID/SECRET hoặc SUPABASE_ANON_KEY ở Backend">
          <div className="inline-flex justify-center">{btn}</div>
        </Tooltip>
      </div>
    );
  }

  return <div className="flex w-full justify-center">{btn}</div>;
}

const loginSchema = z.object({
  email: z.string().email('Vui lòng nhập email hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});
type LoginValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const hydrateTheme = useThemeStore((s) => s.hydrateFromUserSettings);
  const pushToast = useUiStore((s) => s.pushToast);
  const [showPass, setShowPass] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const doLogin = async (values: LoginValues) => {
    setServerError(null);
    try {
      const res = await api.auth.login(values);
      setSession(res.accessToken, res.user);
      hydrateTheme(res.user.settings);
      pushToast({ title: `Chào mừng trở lại, ${res.user.displayName}!`, variant: 'success' });
      navigate(res.user.onboarded ? '/app/dashboard' : '/onboarding');
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Đăng nhập thất bại. Vui lòng thử lại.');
    }
  };

  return (
    <AuthSplitLayout>
      <div className="text-center sm:text-left">
        <h1 className="font-heading text-2xl font-extrabold text-text sm:text-[28px]">Welcome back</h1>
        <p className="mt-1 text-sm text-text-muted">Đăng nhập để tiếp tục chuỗi ngày học của bạn.</p>
      </div>

      <div className="mt-7 flex justify-center">
        <GoogleButton label="Continue with Google" />
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-text-subtle">
        <div className="h-px flex-1 bg-border" />
        <span>hoặc đăng nhập bằng email</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      {serverError && (
        <div role="alert" className="mb-4 rounded-xl bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(doLogin)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-text-muted">
            Email
          </label>
          <Input id="login-email" type="email" placeholder="you@example.com" {...register('email')} />
          {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-xs font-semibold text-text-muted">
              Mật khẩu
            </label>
            <Link to="/forgot-password" className="text-xs font-medium text-accent hover:underline">
              Quên mật khẩu?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={showPass ? 'text' : 'password'}
              placeholder="••••••••"
              className="pr-10"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle hover:text-text cursor-pointer"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-danger">{errors.password.message}</p>}
        </div>

        <Button type="submit" variant="navy" className="w-full" loading={isSubmitting}>
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-text-muted">
        Chưa có tài khoản?{' '}
        <Link to="/register" className="font-semibold text-accent hover:underline">
          Đăng ký miễn phí
        </Link>
      </p>
    </AuthSplitLayout>
  );
}

const registerSchema = z
  .object({
    displayName: z.string().min(2, 'Tên hiển thị tối thiểu 2 ký tự'),
    email: z.string().email('Email không hợp lệ'),
    password: z.string().min(8, 'Mật khẩu cần ít nhất 8 ký tự'),
    confirmPassword: z.string(),
    agree: z.boolean().refine((v) => v === true, 'Bạn cần đồng ý với Điều khoản & Chính sách bảo mật'),
  })
  .refine((d) => d.password === confirmPasswordMatch(d), {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  });

function confirmPasswordMatch(d: { confirmPassword: string }) {
  return d.confirmPassword;
}

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [showPass, setShowPass] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { agree: true },
  });

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh';
      const res = await api.auth.register({
        displayName: values.displayName,
        email: values.email,
        password: values.password,
        timezone: tz,
      });
      setSession(res.accessToken, res.user);
      navigate('/onboarding');
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Đăng ký thất bại.');
    }
  };

  return (
    <AuthSplitLayout>
      <div className="text-center sm:text-left">
        <h1 className="font-heading text-2xl font-extrabold text-text sm:text-[28px]">Tạo tài khoản mới</h1>
        <p className="mt-1 text-sm text-text-muted">Thiết lập lộ trình học từ vựng cá nhân trong 1 phút.</p>
      </div>

      <div className="mt-6 flex justify-center">
        <GoogleButton label="Sign up with Google" />
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-text-subtle">
        <div className="h-px flex-1 bg-border" />
        <span>hoặc đăng ký bằng email</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      {serverError && (
        <div role="alert" className="mb-4 rounded-xl bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
        <div>
          <label htmlFor="reg-name" className="mb-1 block text-xs font-semibold text-text-muted">
            Tên hiển thị
          </label>
          <Input id="reg-name" placeholder="Nguyễn Minh" {...register('displayName')} />
          {errors.displayName && <p className="mt-1 text-xs text-danger">{errors.displayName.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-email" className="mb-1 block text-xs font-semibold text-text-muted">
            Email
          </label>
          <Input id="reg-email" type="email" placeholder="you@example.com" {...register('email')} />
          {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-pass" className="mb-1 block text-xs font-semibold text-text-muted">
            Mật khẩu (tối thiểu 8 ký tự)
          </label>
          <div className="relative">
            <Input
              id="reg-pass"
              type={showPass ? 'text' : 'password'}
              placeholder="••••••••"
              className="pr-10"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label="Hiện hoặc ẩn mật khẩu"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle cursor-pointer"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-danger">{errors.password.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-confirm" className="mb-1 block text-xs font-semibold text-text-muted">
            Xác nhận mật khẩu
          </label>
          <Input id="reg-confirm" type="password" placeholder="••••••••" {...register('confirmPassword')} />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-danger">{errors.confirmPassword.message}</p>
          )}
        </div>

        <label className="flex items-start gap-2 pt-1 text-xs text-text-muted">
          <input type="checkbox" className="mt-0.5 accent-[var(--color-accent)]" {...register('agree')} />
          <span>Tôi đồng ý với Điều khoản sử dụng & Chính sách quyền riêng tư của Self-Studying.</span>
        </label>
        {errors.agree && <p className="text-xs text-danger">{errors.agree.message}</p>}

        <Button type="submit" variant="navy" className="w-full" loading={isSubmitting}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-text-muted">
        Đã có tài khoản?{' '}
        <Link to="/login" className="font-semibold text-accent hover:underline">
          Đăng nhập
        </Link>
      </p>
    </AuthSplitLayout>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <AuthSplitLayout>
      <h1 className="font-heading text-2xl font-extrabold text-text">Khôi phục mật khẩu</h1>
      <p className="mt-1 text-sm text-text-muted">
        Nhập email đã đăng ký để nhận hướng dẫn đặt lại mật khẩu.
      </p>

      {sent ? (
        <div className="mt-6 rounded-2xl border border-accent/30 bg-accent-soft/40 p-4 text-sm text-text">
          Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi (trong môi trường
          dev, link được in ra console của API server).
          <div className="mt-4">
            <Link to="/login">
              <Button variant="primary" size="sm">Quay lại Đăng nhập</Button>
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!email.trim()) return;
            setLoading(true);
            try {
              await api.auth.forgotPassword(email.trim());
            } finally {
              setLoading(false);
              setSent(true);
            }
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <label htmlFor="fp-email" className="mb-1.5 block text-xs font-semibold text-text-muted">
              Email
            </label>
            <Input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <Button type="submit" variant="navy" className="w-full" loading={loading}>
            Gửi hướng dẫn
          </Button>
          <p className="text-center text-sm text-text-muted">
            <Link to="/login" className="font-semibold text-accent hover:underline">
              Quay lại đăng nhập
            </Link>
          </p>
        </form>
      )}
    </AuthSplitLayout>
  );
}

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const hydrateTheme = useThemeStore((s) => s.hydrateFromUserSettings);
  const pushToast = useUiStore((s) => s.pushToast);

  useEffect(() => {
    (async () => {
      try {
        // 1. Check if Supabase OAuth redirected back with #access_token=... (or an OAuth error)
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const searchParams = new URLSearchParams(window.location.search);
        const oauthError =
          hashParams.get('error_description') ||
          searchParams.get('error_description') ||
          hashParams.get('error') ||
          searchParams.get('error');
        if (oauthError) {
          pushToast({ title: 'Đăng nhập Google đã hủy', description: oauthError, variant: 'error' });
          navigate('/login', { replace: true });
          return;
        }

        const sbAccessToken = hashParams.get('access_token');
        if (sbAccessToken) {
          const res = await api.auth.supabaseExchange(sbAccessToken);
          setSession(res.accessToken, res.user);
          hydrateTheme(res.user.settings);
          pushToast({ title: `Chào mừng, ${res.user.displayName}!`, variant: 'success' });
          navigate(res.user.onboarded ? '/app/dashboard' : '/onboarding', { replace: true });
          return;
        }

        // 2. Otherwise handle Direct Passport Google OAuth via refresh cookie
        const token = await refreshAccessToken();
        const user = useAuthStore.getState().user;
        if (token && user) {
          navigate(user.onboarded ? '/app/dashboard' : '/onboarding', { replace: true });
          return;
        }
      } catch (err) {
        pushToast({
          title: 'Đăng nhập Google thất bại',
          description: err instanceof ApiError ? err.message : 'Vui lòng thử lại.',
          variant: 'error',
        });
      }
      navigate('/login', { replace: true });
    })();
  }, [hydrateTheme, navigate, pushToast, setSession]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg">
      <p className="text-sm font-medium text-text-muted">Đang hoàn tất đăng nhập...</p>
    </div>
  );
}
