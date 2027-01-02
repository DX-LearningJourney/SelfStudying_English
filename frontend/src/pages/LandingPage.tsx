import { useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Brain,
  Briefcase,
  CheckCircle2,
  Flame,
  GraduationCap,
  Headphones,
  MicOff,
  PenTool,
  Play,
  Plus,
  Sparkles,
  Swords,
  Target,
  UserCheck,
  Users,
  Volume2,
  Zap,
} from 'lucide-react';
import { PublicFooter, PublicHeader } from '../components/layout/PublicLayout';
import { DemoBanner } from '../components/shared/SharedComponents';
import { FloatingChatbot } from '../components/shared/FloatingChatbot';
import { Badge, Button, Card, Progress } from '../components/ui/primitives';
import { cn } from '../lib/cn';

const VALUE_PILLARS = [
  {
    icon: Target,
    title: 'Lộ trình rõ theo kỳ thi',
    desc: 'Phân tách mạch lạc IELTS Academic, TOEIC công sở và General English theo từng cấp độ.',
    tone: 'bg-accent-soft text-accent-fg',
  },
  {
    icon: Brain,
    title: 'Ôn tập thông minh SRS',
    desc: 'Thuật toán SM-2 nhắc lại từ sắp quên với 6 chế độ active recall — nhớ sâu không nhồi nhét.',
    tone: 'bg-lime-soft text-lime-fg',
  },
  {
    icon: BarChart3,
    title: 'Số liệu dẫn đường mỗi ngày',
    desc: 'Daily goal, chuỗi Streak, biểu đồ 7–90 ngày và Heatmap 12 tháng ghi nhận đúng ngày học thật.',
    tone: 'bg-info-soft text-info',
  },
];

const AUDIENCES = [
  {
    icon: GraduationCap,
    title: 'Sinh viên đại học',
    desc: 'Cần IELTS/TOEIC để tốt nghiệp, săn học bổng hoặc thực tập nhưng lịch học dày đặc.',
  },
  {
    icon: Briefcase,
    title: 'Nhân viên văn phòng',
    desc: 'Ít thời gian rảnh, cần từ vựng TOEIC công sở, email, họp hành và tranh thủ học 10 phút/ngày.',
  },
  {
    icon: UserCheck,
    title: 'Người tự học / mất gốc',
    desc: 'Chưa biết bắt đầu từ đâu, cần giải thích tiếng Việt rõ ràng và lộ trình từ Beginner.',
  },
  {
    icon: Users,
    title: 'Người ôn thi nước rút',
    desc: 'Muốn củng cố collocations, paraphrase và rèn phản xạ nghe – đọc trong thời gian ngắn.',
  },
];

const SKILLS = [
  {
    icon: BookOpen,
    title: 'Kho Từ vựng & SRS',
    badge: 'Sẵn sàng',
    tone: 'accent' as const,
    desc: '7 bộ từ (210+ từ mẫu) đủ IPA, collocations, word family, ví dụ song ngữ và phát âm en-US.',
  },
  {
    icon: GraduationCap,
    title: 'Luyện Reading',
    badge: '10 bài đọc',
    tone: 'info' as const,
    desc: 'Giao diện chia đôi passage & câu hỏi kèm đồng hồ đếm ngược, chấm tự động & giải thích chi tiết.',
  },
  {
    icon: Headphones,
    title: 'Luyện Listening',
    badge: '10 bài nghe',
    tone: 'info' as const,
    desc: 'Điều chỉnh tốc độ 0.75x–1.5x, giới hạn lượt nghe và khóa transcript trước khi nộp bài.',
  },
  {
    icon: PenTool,
    title: 'Luyện Writing & Speaking',
    badge: 'Demo / Coming soon',
    tone: 'neutral' as const,
    desc: 'Writing có bộ đếm từ, checklist & Rubric tự đánh giá (Demo); AI Speaking Assistant đang Coming soon.',
  },
];

const ROADMAP = [
  { step: '01', level: 'Beginner', focus: 'Từ vựng đời sống nền tảng, IPA & thói quen 10 phút/ngày.' },
  { step: '02', level: 'Foundation', focus: 'Chủ đề cốt lõi IELTS & TOEIC văn phòng, collocations cơ bản.' },
  { step: '03', level: 'Intermediate', focus: 'Đọc – Nghe ngữ cảnh bài thi, mở rộng word family & synonyms.' },
  { step: '04', level: 'Upper-Intermediate', focus: 'Từ học thuật chuyên sâu, viết đoạn/email chuẩn mực.' },
  { step: '05', level: 'Advanced', focus: 'Paraphrase nâng cao, sắc thái từ & duy trì trí nhớ dài hạn.' },
];

const TESTIMONIALS = [
  {
    name: 'Minh Anh',
    role: 'Sinh viên năm 3 • Mục tiêu IELTS 7.5',
    quote: 'Mình thích nhất phần heatmap và nhắc ôn 12 từ đến hạn mỗi tối — mất chưa tới 10 phút mà nhớ từ lâu hơn hẳn.',
  },
  {
    name: 'Hoàng Nam',
    role: 'Nhân viên kinh doanh • Mục tiêu TOEIC 800',
    quote: 'Bộ từ TOEIC Office & Listening sát tình huống email, họp hành. Đấu với LexiBot giúp mình phản xạ nghe nhanh hơn.',
  },
  {
    name: 'Thảo Vy',
    role: 'Người tự học • Cấp độ Foundation',
    quote: 'Thẻ từ có sẵn collocations và lỗi hay sai nên không bị học vẹt nghĩa đơn lẻ như trước nữa.',
  },
];

const FAQS = [
  {
    q: 'Mỗi ngày tôi cần học bao lâu để thấy hiệu quả?',
    a: 'Chỉ cần 5–15 phút mỗi ngày (ví dụ 10 từ mới + 8 từ ôn tập). Thuật toán Spaced Repetition (SRS) giúp bạn ôn đúng thời điểm trước khi quên.',
  },
  {
    q: 'Nền tảng phù hợp cho IELTS hay TOEIC?',
    a: 'Phù hợp cho cả hai. Kho từ vựng tách riêng lộ trình IELTS Academic, TOEIC Workplace/Listening và General English kèm ví dụ ngữ cảnh.',
  },
  {
    q: 'Website đã có AI chấm Writing và Speaking chưa?',
    a: 'Ở phiên bản MVP, Reading & Listening chấm tự động; Writing cung cấp khung Tự đánh giá (Demo Rubric, không hiển thị điểm AI giả); còn AI Speaking Assistant đang ở trạng thái Coming soon.',
  },
  {
    q: 'Tôi có thể trải nghiệm nhanh mà không cần tự tạo dữ liệu không?',
    a: 'Có. Tại trang Đăng nhập có sẵn nút "Dùng tài khoản demo (Alex • Lv.6)" với đầy đủ 90 ngày hoạt động, từ đến hạn ôn và bảng xếp hạng mẫu.',
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [flippedPreview, setFlippedPreview] = useState(false);

  return (
    <div className="min-h-screen bg-bg text-text">
      <PublicHeader />

      <main>
        {/* 1. HERO (ByeTOEIC-inspired warm open split + floating badges) */}
        <section className="relative overflow-hidden border-b border-border bg-bg-subtle/50 pt-10 pb-16 sm:pt-14 lg:pt-20 lg:pb-24">
          <div className="pointer-events-none absolute -top-28 right-1/4 h-96 w-96 rounded-full bg-accent/12 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-lime/12 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <div className="text-center lg:col-span-6 lg:text-left">
              <span className="inline-block text-xs font-extrabold uppercase tracking-[0.18em] text-accent">
                Nền tảng học từ vựng IELTS • TOEIC toàn diện
              </span>
              <h1 className="mt-3 font-heading text-4xl font-extrabold leading-[1.12] tracking-tight text-text sm:text-5xl">
                Nâng tầm từ vựng, chinh phục{' '}
                <span className="text-accent">mục tiêu tiếng Anh</span>
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-text-muted sm:text-lg lg:mx-0">
                Học ngắn 5–15 phút mỗi ngày với từ vựng gắn ngữ cảnh collocations, ôn tập lặp lại ngắt quãng
                SRS, luyện kỹ năng và thi đấu nhanh cùng cộng đồng.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
                <Link to="/register">
                  <Button
                    variant="primary"
                    size="lg"
                    className="rounded-full px-8 text-base font-bold shadow-md transition-transform hover:scale-[1.03]"
                  >
                    Học miễn phí ngay <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <a
                  href="#how-it-works"
                  className="group inline-flex items-center gap-3 rounded-full py-1.5 pr-3 text-sm font-bold text-text transition hover:text-accent"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface shadow-md transition group-hover:scale-105">
                    <Play className="ml-0.5 h-4 w-4 fill-accent text-accent" />
                  </span>
                  <span>Xem cách hoạt động</span>
                </a>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-text-subtle lg:justify-start">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-accent" /> Miễn phí trải nghiệm MVP
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-accent" /> Có sẵn tài khoản Demo 1 chạm
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-accent" /> Responsive mọi thiết bị
                </span>
              </div>
            </div>

            {/* Right: Interactive Dashboard Card + Floating Animated Pills */}
            <div className="relative mx-auto w-full max-w-xl lg:col-span-6">
              {/* Floating Pills */}
              <div
                aria-hidden="true"
                className="animate-float-y absolute -left-3 -top-4 z-10 hidden items-center gap-2 rounded-2xl border border-border bg-surface/95 px-3.5 py-2 shadow-lg backdrop-blur sm:flex"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime-soft text-lime-fg">
                  <Flame className="h-4 w-4 fill-current" />
                </span>
                <div>
                  <p className="text-[11px] text-text-subtle">Chuỗi học</p>
                  <p className="font-heading text-xs font-extrabold tabular-nums">7 ngày liên tiếp</p>
                </div>
              </div>

              <div
                aria-hidden="true"
                style={{ animationDelay: '1.1s' }}
                className="animate-float-y absolute -right-3 top-14 z-10 hidden items-center gap-2 rounded-2xl border border-border bg-surface/95 px-3.5 py-2 shadow-lg backdrop-blur sm:flex"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-accent-fg">
                  <Zap className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] text-text-subtle">Cấp độ 6</p>
                  <p className="font-heading text-xs font-extrabold tabular-nums">1,280 XP</p>
                </div>
              </div>

              <div
                aria-hidden="true"
                style={{ animationDelay: '2s' }}
                className="animate-float-y absolute -bottom-4 right-6 z-10 hidden items-center gap-2 rounded-2xl border border-border bg-surface/95 px-3.5 py-2 shadow-lg backdrop-blur sm:flex"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-info-soft text-info">
                  <Swords className="h-4 w-4" />
                </span>
                <p className="font-heading text-xs font-extrabold">Challenge Arena Ready</p>
              </div>

              <div className="rounded-3xl border border-border-strong bg-surface p-5 shadow-[var(--shadow-md)] sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-text-subtle">Good evening, Alex!</p>
                    <p className="font-heading text-lg font-extrabold text-text">Tổng quan hôm nay</p>
                  </div>
                  <DemoBanner text="Dữ liệu minh họa" />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-2xl bg-bg-subtle p-3">
                    <p className="text-[11px] text-text-muted">Mục tiêu</p>
                    <p className="mt-0.5 font-heading text-lg font-extrabold tabular-nums">18 / 25 từ</p>
                    <Progress value={72} className="mt-2 h-1.5" />
                  </div>
                  <div className="rounded-2xl bg-lime-soft/75 p-3">
                    <p className="text-[11px] text-lime-fg">Streak</p>
                    <p className="mt-0.5 font-heading text-lg font-extrabold text-lime-fg tabular-nums">
                      7 ngày
                    </p>
                    <p className="mt-1 text-[10px] text-lime-fg/80">Kỷ lục: 14 ngày</p>
                  </div>
                  <div className="rounded-2xl bg-accent-soft/70 p-3">
                    <p className="text-[11px] text-accent-fg">Ôn hôm nay</p>
                    <p className="mt-0.5 font-heading text-lg font-extrabold text-accent-fg tabular-nums">
                      12 từ
                    </p>
                    <p className="mt-1 text-[10px] text-accent-fg/80">Đến hạn SRS</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setFlippedPreview((v) => !v)}
                  className="mt-4 w-full rounded-2xl border border-border bg-bg p-4 text-left transition hover:border-accent cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <Badge tone="info">IELTS • Environment</Badge>
                    <span className="text-xs font-medium text-accent">Nhấn để lật thẻ thử ↻</span>
                  </div>
                  {!flippedPreview ? (
                    <div className="mt-3">
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-2xl font-extrabold text-text">sustainable</span>
                        <span className="font-mono text-sm text-text-subtle">/səˈsteɪ.nə.bəl/</span>
                        <Volume2 className="h-4 w-4 text-accent" />
                      </div>
                      <p className="mt-1.5 text-sm text-text-muted">
                        Collocations: <em>sustainable development • sustainable growth</em>
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <p className="font-heading text-lg font-bold text-accent">
                        bền vững; có thể duy trì lâu dài (adjective)
                      </p>
                      <p className="mt-1 text-sm text-text-muted">
                        “Cities need sustainable transport systems to reduce emissions.”
                      </p>
                    </div>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. THREE VALUE PILLARS */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="accent">Giá trị cốt lõi</Badge>
            <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
              Ba điều bạn nhận được ngay hôm nay
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {VALUE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="p-6 hover:-translate-y-1 transition-transform">
                  <div className={cn('inline-flex h-12 w-12 items-center justify-center rounded-2xl', item.tone)}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-extrabold text-text">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-muted">{item.desc}</p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* 3. TARGET AUDIENCE */}
        <section className="border-y border-border bg-bg-subtle/60 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
              <div>
                <Badge tone="neutral">Đối tượng phù hợp</Badge>
                <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
                  Self-Studying dành cho ai?
                </h2>
              </div>
              <p className="max-w-md text-sm text-text-muted">
                Thiết kế cho người bận rộn muốn biến 10 phút mỗi ngày thành thói quen học tiếng Anh bền vững.
              </p>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {AUDIENCES.map((a) => {
                const Icon = a.icon;
                return (
                  <Card key={a.title} className="p-5">
                    <Icon className="h-6 w-6 text-accent" />
                    <h3 className="mt-3 font-heading text-base font-bold text-text">{a.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{a.desc}</p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. ALTERNATING FEATURE SHOWCASES */}
        <section className="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:px-6">
          {/* Showcase 1: Context + Active Recall */}
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Badge tone="accent">Context First • Active Recall</Badge>
              <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
                Học từ vựng trong ngữ cảnh thực tế, không học vẹt
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-text-muted sm:text-base">
                Mỗi từ vựng đi kèm phát âm IPA, cụm collocations ăn điểm, word family, từ đồng nghĩa và
                ví dụ song ngữ sát đề IELTS/TOEIC. Sau khi học, 6 chế độ ôn tập giúp bạn chủ động nhớ lại.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-text">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent" /> Flashcard 3D lật bằng phím Space
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent" /> Trắc nghiệm, Gõ từ, Điền câu, Nối cặp, Nghe nhận diện
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-accent" /> Đánh dấu Từ khó để ưu tiên nhắc lại
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <Card className="p-6 bg-bg-subtle/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading text-2xl font-extrabold text-text">mitigate</span>
                  <div className="flex gap-1.5">
                    <Badge tone="accent">IELTS Writing</Badge>
                    <Badge tone="info">Advanced</Badge>
                  </div>
                </div>
                <p className="mt-1 font-mono text-xs text-accent">/ˈmɪt.ɪ.ɡeɪt/ • verb</p>
                <p className="mt-3 text-sm font-semibold text-text">giảm nhẹ, làm dịu bớt</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-lg bg-surface px-2.5 py-1 text-xs font-medium border border-border">
                    mitigate the impact
                  </span>
                  <span className="rounded-lg bg-surface px-2.5 py-1 text-xs font-medium border border-border">
                    mitigate risks
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs font-bold">
                  <span className="rounded-xl border border-danger/30 bg-surface py-2 text-danger">Again (1)</span>
                  <span className="rounded-xl border border-warning/30 bg-surface py-2 text-warning">Hard (2)</span>
                  <span className="rounded-xl border border-accent/40 bg-accent-soft/50 py-2 text-accent-fg">Good (3)</span>
                  <span className="rounded-xl border border-success/30 bg-surface py-2 text-success">Easy (4)</span>
                </div>
              </Card>
            </div>
          </div>

          {/* Showcase 2: Analytics & Heatmap */}
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="order-2 lg:order-1 lg:col-span-7">
              <Card className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="font-heading text-base font-bold">Lịch sử chuyên cần 12 tuần gần nhất</p>
                    <p className="text-xs text-text-muted">Chỉ tính ngày có hoạt động học hợp lệ</p>
                  </div>
                  <DemoBanner text="Dữ liệu minh họa" />
                </div>
                <div className="grid grid-cols-12 gap-1.5">
                  {Array.from({ length: 60 }, (_, idx) => {
                    const lv = (idx * 7 + (idx % 5)) % 5;
                    return (
                      <div
                        key={idx}
                        className="aspect-square rounded-[4px]"
                        style={{ backgroundColor: `var(--heatmap-${lv})` }}
                      />
                    );
                  })}
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-text-muted">
                  <span>96 từ mới • 74 lượt ôn tuần này</span>
                  <span className="font-semibold text-accent">+300 XP/ngày tối đa</span>
                </div>
              </Card>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-5">
              <Badge tone="lime">Progress Transparency</Badge>
              <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
                Học có số liệu dẫn đường, không tăng thành tích ảo
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-text-muted sm:text-base">
                Dashboard hiển thị rõ mục tiêu ngày, biểu đồ 7/30/90 ngày, tiến độ từng kỹ năng và Heatmap
                theo múi giờ cá nhân. Chỉ hoàn thành bài học hoặc ôn tập thực chất mới được ghi nhận Streak.
              </p>
            </div>
          </div>

          {/* Showcase 3: Challenge Arena */}
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Badge tone="info">Challenge Arena • WebSocket</Badge>
              <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
                Đấu trường Thách đấu tốc độ & nghe chính tả
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-text-muted sm:text-base">
                Thử sức với 2 chế độ <strong>Listening Challenge</strong> và <strong>Correct Dictation</strong>{' '}
                qua phòng riêng 2–4 người hoặc ghép nhanh cùng LexiBot. Đồng hồ và điểm thưởng tốc độ được
                đồng bộ trực tiếp từ server.
              </p>
            </div>

            <div className="lg:col-span-7">
              <Card className="p-6 bg-navy-900 text-white border-navy-800">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-300">
                    <Swords className="h-4 w-4" /> Match Preview • Easy
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-bold text-lime-bright">
                    00:18 left
                  </span>
                </div>
                <p className="mt-4 font-heading text-lg font-bold">
                  Nghe câu audio và gõ lại chính xác cụm từ bạn nghe được:
                </p>
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3 text-sm">
                  <span>1. Alex (Bạn)</span>
                  <span className="font-mono font-bold text-lime-bright">860 pts</span>
                </div>
                <div className="mt-2 flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3 text-sm text-slate-300">
                  <span>2. LexiBot</span>
                  <span className="font-mono font-bold">640 pts</span>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* 5. 4 SKILLS IN ONE ACCOUNT */}
        <section id="skills" className="border-y border-border bg-surface py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <Badge tone="accent">Toàn diện</Badge>
              <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
                Mọi kỹ năng trong một tài khoản
              </h2>
              <p className="mt-2 text-sm text-text-muted">
                Từ vựng là nền móng — kết nối trực tiếp với Reading, Listening, Writing và lộ trình Speaking sắp ra mắt.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {SKILLS.map((sk) => {
                const Icon = sk.icon;
                return (
                  <Card key={sk.title} className="flex flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between">
                        <Icon className="h-6 w-6 text-accent" />
                        <Badge tone={sk.tone}>{sk.badge}</Badge>
                      </div>
                      <h3 className="mt-3 font-heading text-base font-extrabold text-text">{sk.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{sk.desc}</p>
                    </div>
                  </Card>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-text-subtle">
              <MicOff className="h-3.5 w-3.5" />
              <span>Speaking AI Assistant hiện đang ở trạng thái Coming soon và chưa mở ghi âm.</span>
            </div>
          </div>
        </section>

        {/* 6. HOW IT WORKS + ROADMAP */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <Badge tone="neutral">Quy trình 5 bước</Badge>
            <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
              Cách Self-Studying giúp bạn tiến bộ mỗi ngày
            </h2>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { icon: Target, title: '1. Chọn mục tiêu', text: 'IELTS, TOEIC hoặc General & thời gian học/ngày.' },
              { icon: Award, title: '2. Chọn cấp độ', text: 'Bắt đầu từ level phù hợp với vốn từ hiện tại.' },
              { icon: BookOpen, title: '3. Học theo ngữ cảnh', text: 'Nghe phát âm, đọc collocations và câu ví dụ.' },
              { icon: Brain, title: '4. Ôn đúng thời điểm', text: 'Active recall các từ sắp quên theo lịch SRS.' },
              { icon: GraduationCap, title: '5. Luyện kỹ năng', text: 'Áp dụng vào Reading, Listening & Writing.' },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.title} className="text-center p-5">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent-fg">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 font-heading text-sm font-bold">{s.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-text-muted">{s.text}</p>
                </Card>
              );
            })}
          </div>

          {/* Roadmap */}
          <div id="roadmap" className="mt-16">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <Badge tone="accent">Lộ trình tham khảo</Badge>
                <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
                  Lộ trình đưa bạn tới mục tiêu
                </h2>
              </div>
              <p className="max-w-md text-xs text-text-subtle">
                *Lưu ý: Đây là lộ trình phân cấp từ vựng tham khảo, không tự động quy đổi sang band điểm IELTS hay điểm thi TOEIC chính thức.
              </p>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-5">
              {ROADMAP.map((r) => (
                <div key={r.step} className="rounded-2xl border border-border bg-surface p-4">
                  <span className="font-mono text-xs font-bold text-accent">BƯỚC {r.step}</span>
                  <h3 className="mt-1 font-heading text-base font-extrabold">{r.level}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-text-muted">{r.focus}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. TESTIMONIALS (Demo labeled) */}
        <section className="border-y border-border bg-bg-subtle/60 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col items-center text-center">
              <DemoBanner text="Trải nghiệm mẫu minh họa" />
              <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
                Cảm nhận từ người học
              </h2>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {TESTIMONIALS.map((t) => (
                <Card key={t.name} className="flex flex-col justify-between p-6">
                  <p className="text-sm leading-relaxed text-text">“{t.quote}”</p>
                  <div className="mt-5 border-t border-border pt-3">
                    <p className="font-heading text-sm font-bold text-text">{t.name}</p>
                    <p className="text-xs text-text-subtle">{t.role}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 8. FAQ ACCORDION */}
        <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <Badge tone="neutral">Giải đáp thắc mắc</Badge>
            <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
              Câu hỏi thường gặp
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQS.map((f, idx) => {
              const open = openFaq === idx;
              return (
                <div
                  key={f.q}
                  className={cn(
                    'rounded-2xl border bg-surface transition',
                    open ? 'border-accent/50 shadow-xs' : 'border-border',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-heading text-sm font-bold text-text sm:text-base cursor-pointer"
                  >
                    <span>{f.q}</span>
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-bg-subtle text-accent transition-transform duration-200',
                        open && 'rotate-45',
                      )}
                    >
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>
                  {open && (
                    <p className="border-t border-border px-5 py-4 text-sm leading-relaxed text-text-muted">
                      {f.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 9. ROUNDED CTA BANNER (ByeTOEIC style) */}
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-navy-900 px-6 py-14 text-center text-white shadow-2xl md:px-12 md:py-20">
            <div className="pointer-events-none absolute -top-24 left-1/3 h-72 w-72 rounded-full bg-accent/25 blur-3xl" />
            <div className="relative z-10 mx-auto max-w-2xl">
              <Badge tone="lime" className="mb-4">
                <Sparkles className="h-3.5 w-3.5" /> Learn a little. Improve every day.
              </Badge>
              <h2 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
                Sẵn sàng cho bước tiến tiếng Anh mỗi ngày?
              </h2>
              <p className="mt-3 text-base text-slate-300">
                Đăng ký miễn phí hoặc dùng tài khoản Demo Alex để bắt đầu phiên học 10 phút ngay bây giờ.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3.5">
                <Link to="/register">
                  <Button
                    variant="primary"
                    size="lg"
                    className="rounded-full bg-white px-8 text-navy-950 hover:bg-slate-100 font-bold"
                  >
                    Học miễn phí ngay <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button
                    variant="outline"
                    size="lg"
                    className="rounded-full border-white/25 bg-white/10 text-white hover:bg-white/20"
                  >
                    Trải nghiệm tài khoản Demo
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
      <FloatingChatbot />
    </div>
  );
}
