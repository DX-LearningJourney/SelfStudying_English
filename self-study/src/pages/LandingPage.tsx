import { useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flame,
  GraduationCap,
  Layers,
  Sparkles,
  Swords,
  Target,
  Volume2,
} from 'lucide-react';
import { PublicFooter, PublicHeader } from '../components/layout/PublicLayout';
import { DemoBanner } from '../components/shared/SharedComponents';
import { Badge, Button, Card, Progress } from '../components/ui/primitives';
import { cn } from '../lib/cn';

const PAIN_POINTS = [
  {
    title: 'Học trước quên sau',
    desc: 'Ghi chép hàng trăm từ ra sổ nhưng không ôn đúng thời điểm vàng trước khi não quên.',
  },
  {
    title: 'Không biết bắt đầu từ đâu',
    desc: 'Tài liệu IELTS & TOEIC tràn lan, thiếu lộ trình phân cấp theo mục tiêu cụ thể.',
  },
  {
    title: 'Thiếu thời gian mỗi ngày',
    desc: 'Lịch học và công việc dày đặc khiến các buổi học kéo dài 1–2 tiếng dễ bị bỏ dở.',
  },
  {
    title: 'Từ vựng rời rạc, khó áp dụng',
    desc: 'Chỉ học nghĩa đơn lẻ mà thiếu collocations, word family và ngữ cảnh câu thi thực tế.',
  },
];

const ROADMAP = [
  { step: '01', level: 'Beginner', focus: 'Từ vựng giao tiếp nền tảng, phát âm IPA & thói quen 10 phút/ngày.' },
  { step: '02', level: 'Foundation', focus: 'Chủ đề cốt lõi IELTS & TOEIC công sở, collocations thông dụng.' },
  { step: '03', level: 'Intermediate', focus: 'Đọc – Nghe theo ngữ cảnh bài thi, mở rộng word family & synonyms.' },
  { step: '04', level: 'Upper-Intermediate', focus: 'Từ học thuật chuyên sâu, viết đoạn/email chuẩn mực, tốc độ phản xạ.' },
  { step: '05', level: 'Advanced', focus: 'Paraphrase học thuật, phân tích sắc thái từ & duy trì trí nhớ dài hạn.' },
];

const FAQS = [
  {
    q: 'Mỗi ngày tôi cần học bao lâu để thấy hiệu quả?',
    a: 'Chỉ cần 5–15 phút mỗi ngày (tương đương 10 từ mới + 8 từ ôn tập). Thuật toán Spaced Repetition (SRS) giúp bạn nhớ sâu mà không cần nhồi nhét.',
  },
  {
    q: 'Nền tảng phù hợp cho IELTS hay TOEIC?',
    a: 'Phù hợp cho cả hai! Kho từ vựng được tách rõ theo lộ trình IELTS Academic, TOEIC Workplace/Listening và General English kèm ví dụ sát ngữ cảnh.',
  },
  {
    q: 'Website đã có AI chấm Writing và Speaking chưa?',
    a: 'Ở phiên bản MVP hiện tại, Reading & Listening được chấm tự động kèm giải thích; Writing cung cấp bộ khung Tự đánh giá (Demo Rubric); còn AI Speaking Assistant đang ở trạng thái Coming soon.',
  },
  {
    q: 'Tôi có thể dùng trên điện thoại không?',
    a: 'Có. Giao diện được tối ưu responsive cho cả máy tính, máy tính bảng và thao tác một tay trên điện thoại.',
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [flippedPreview, setFlippedPreview] = useState(false);

  return (
    <div className="min-h-screen bg-bg text-text">
      <PublicHeader />

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border pt-12 pb-20 sm:pt-16 lg:pt-20">
        <div className="pointer-events-none absolute -top-32 right-1/4 h-96 w-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Badge tone="accent" className="mb-4 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" /> Học ngắn mỗi ngày • 5–15 phút
            </Badge>
            <h1 className="font-heading text-4xl font-extrabold leading-[1.12] tracking-tight text-text sm:text-5xl">
              Chinh phục từ vựng{' '}
              <span className="text-accent">IELTS & TOEIC</span> theo cách dễ nhớ nhất.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-text-muted sm:text-lg">
              Học từ trong ngữ cảnh collocations thực tế, chủ động nhớ lại với Spaced Repetition,
              luyện kỹ năng và giữ lửa mỗi ngày bằng Streak & Đấu trường Thách đấu.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/register">
                <Button variant="navy" size="lg">
                  Học miễn phí ngay <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#roadmap">
                <Button variant="outline" size="lg">
                  Khám phá lộ trình
                </Button>
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-text-subtle">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-accent" /> Không cần thẻ tín dụng
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-accent" /> Có sẵn tài khoản Demo trải nghiệm 1 chạm
              </span>
            </div>
          </div>

          {/* Interactive Dashboard Preview Mockup */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <div className="rounded-3xl border border-border-strong bg-surface p-5 shadow-[var(--shadow-md)] sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-text-subtle">Good evening, Alex!</p>
                  <p className="font-heading text-lg font-bold text-text">Bảng điều khiển hôm nay</p>
                </div>
                <DemoBanner text="Dữ liệu minh họa" />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-bg-subtle p-3.5">
                  <p className="text-xs text-text-muted">Daily Goal</p>
                  <p className="mt-1 font-heading text-xl font-extrabold tabular-nums">18 / 25 từ</p>
                  <Progress value={72} className="mt-2 h-2" />
                </div>
                <div className="rounded-2xl bg-lime-soft/70 p-3.5">
                  <p className="text-xs text-lime-fg">Chuỗi ngày học</p>
                  <p className="mt-1 flex items-center gap-1.5 font-heading text-xl font-extrabold text-lime-fg tabular-nums">
                    <Flame className="h-5 w-5 fill-current" /> 7 ngày
                  </p>
                  <p className="mt-1 text-[11px] text-lime-fg/80">Kỷ lục: 14 ngày</p>
                </div>
                <div className="rounded-2xl bg-accent-soft/60 p-3.5">
                  <p className="text-xs text-accent-fg">Cấp độ</p>
                  <p className="mt-1 font-heading text-xl font-extrabold text-accent-fg tabular-nums">
                    1,280 XP
                  </p>
                  <p className="mt-1 text-[11px] text-accent-fg/80">Lv.6 • Word Explorer</p>
                </div>
              </div>

              {/* Mini interactive flashcard inside hero */}
              <button
                type="button"
                onClick={() => setFlippedPreview((v) => !v)}
                className="mt-4 w-full rounded-2xl border border-border bg-bg p-4 text-left transition hover:border-accent cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <Badge tone="info">IELTS • Environment</Badge>
                  <span className="text-xs text-text-subtle">Nhấn để lật thẻ thử</span>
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
          </motion.div>
        </div>
      </section>

      {/* SOCIAL PROOF STRIP */}
      <section className="border-b border-border bg-surface py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-3 flex justify-center">
            <DemoBanner text="Thông số nội dung có sẵn trong bản MVP" />
          </div>
          <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
            {[
              { value: '7 Bộ từ', label: 'IELTS, TOEIC & General English' },
              { value: '210+ Từ vựng', label: 'Đủ IPA, Collocations & Ví dụ song ngữ' },
              { value: '25 Bài luyện', label: 'Reading, Listening & Writing Prompts' },
              { value: '5–15 Phút', label: 'Thời lượng tối ưu mỗi phiên học' },
            ].map((item) => (
              <div key={item.label}>
                <p className="font-heading text-2xl font-extrabold text-text sm:text-3xl">{item.value}</p>
                <p className="mt-1 text-xs sm:text-sm text-text-muted">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PAIN POINTS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <Badge tone="neutral">Vấn đề thường gặp</Badge>
          <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
            Vì sao tự học từ vựng thường dễ bỏ cuộc?
          </h2>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PAIN_POINTS.map((p) => (
            <Card key={p.title} className="hover:-translate-y-0.5 transition-transform">
              <h3 className="font-heading text-base font-bold text-text">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">{p.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* FEATURE SHOWCASE BENTO */}
      <section id="features" className="border-y border-border bg-bg-subtle/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <Badge tone="accent">Hệ sinh thái học tập</Badge>
            <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
              Mọi công cụ cần thiết trong một nền tảng gọn gàng
            </h2>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-6">
            <Card className="md:col-span-3">
              <Brain className="h-7 w-7 text-accent" />
              <h3 className="mt-3 font-heading text-lg font-bold">Smart Vocabulary & SRS (SM-2)</h3>
              <p className="mt-1.5 text-sm text-text-muted">
                Tự động lên lịch ôn lại với 4 mức phản hồi Again / Hard / Good / Easy và 6 chế độ
                active recall: Flashcard, Trắc nghiệm, Gõ từ, Nối nghĩa, Điền chỗ trống và Nghe nhận diện.
              </p>
            </Card>
            <Card className="md:col-span-3">
              <Layers className="h-7 w-7 text-accent" />
              <h3 className="mt-3 font-heading text-lg font-bold">Lộ trình IELTS & TOEIC chuyên biệt</h3>
              <p className="mt-1.5 text-sm text-text-muted">
                Phân loại theo kỳ thi, cấp độ và chủ đề thực chiến: Environment, Technology, Urbanisation,
                Meetings, HR, Logistics & Finance.
              </p>
            </Card>
            <Card className="md:col-span-2">
              <GraduationCap className="h-7 w-7 text-accent" />
              <h3 className="mt-3 font-heading text-lg font-bold">Luyện tập 4 Kỹ năng</h3>
              <p className="mt-1.5 text-sm text-text-muted">
                Reading chia đôi màn hình, Listening khóa transcript trước khi nộp, Writing checklist &
                Speaking Assistant (Coming soon).
              </p>
            </Card>
            <Card className="md:col-span-2">
              <Target className="h-7 w-7 text-accent" />
              <h3 className="mt-3 font-heading text-lg font-bold">Daily Goal, Heatmap & Streak</h3>
              <p className="mt-1.5 text-sm text-text-muted">
                Biểu đồ nhiệt 12 tháng kiểu GitHub chỉ ghi nhận ngày có hoạt động học thực chất, giúp bạn
                nhìn rõ sự bền bỉ của mình.
              </p>
            </Card>
            <Card className="md:col-span-2">
              <Swords className="h-7 w-7 text-accent" />
              <h3 className="mt-3 font-heading text-lg font-bold">Đấu trường Thách đấu Realtime</h3>
              <p className="mt-1.5 text-sm text-text-muted">
                Đấu nhanh Correct Dictation & Listening Challenge cùng bạn bè qua mã phòng hoặc luyện phản xạ
                cùng LexiBot.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <Badge tone="neutral">Quy trình 5 bước</Badge>
          <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
            Vòng lặp học tập khoa học mỗi ngày
          </h2>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { icon: Target, title: '1. Chọn mục tiêu', text: 'Chọn IELTS, TOEIC hoặc General & số phút học/ngày.' },
            { icon: Award, title: '2. Định vị trình độ', text: 'Bắt đầu từ level phù hợp với vốn từ hiện tại.' },
            { icon: BookOpen, title: '3. Học trong ngữ cảnh', text: 'Nghe phát âm, đọc collocations và câu ví dụ.' },
            { icon: Clock, title: '4. Ôn đúng thời điểm', text: 'Active recall các từ sắp quên theo lịch SRS.' },
            { icon: GraduationCap, title: '5. Áp dụng vào kỹ năng', text: 'Đọc bài, nghe hội thoại và viết đoạn văn.' },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.title} className="text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-heading text-sm font-bold">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-text-muted">{s.text}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* ROADMAP */}
      <section id="roadmap" className="border-t border-border bg-surface py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <Badge tone="accent">Lộ trình phát triển vốn từ</Badge>
              <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">
                Từ mất gốc đến làm chủ từ vựng học thuật
              </h2>
            </div>
            <p className="max-w-md text-xs text-text-subtle">
              *Lưu ý: Đây là lộ trình học tập tham khảo theo cấp độ từ vựng, không tự động quy đổi trực tiếp sang band điểm IELTS hay điểm thi TOEIC chính thức.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-5">
            {ROADMAP.map((r) => (
              <div key={r.step} className="rounded-2xl border border-border bg-bg p-4">
                <span className="font-mono text-xs font-bold text-accent">BƯỚC {r.step}</span>
                <h3 className="mt-1 font-heading text-base font-extrabold">{r.level}</h3>
                <p className="mt-2 text-xs leading-relaxed text-text-muted">{r.focus}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <Badge tone="neutral">Giải đáp thắc mắc</Badge>
          <h2 className="mt-3 font-heading text-2xl font-extrabold sm:text-3xl">Câu hỏi thường gặp</h2>
        </div>

        <div className="mt-8 space-y-3">
          {FAQS.map((f, idx) => {
            const open = openFaq === idx;
            return (
              <div key={f.q} className="rounded-2xl border border-border bg-surface">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-heading text-sm font-bold text-text sm:text-base cursor-pointer"
                >
                  <span>{f.q}</span>
                  <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform', open && 'rotate-180')} />
                </button>
                {open && (
                  <p className="border-t border-border px-5 py-3.5 text-sm leading-relaxed text-text-muted">
                    {f.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-12 rounded-3xl bg-navy-900 p-8 text-center text-white">
          <h3 className="font-heading text-2xl font-extrabold">Sẵn sàng bắt đầu 10 phút đầu tiên hôm nay?</h3>
          <p className="mt-2 text-sm text-slate-300">
            Tạo tài khoản miễn phí hoặc đăng nhập nhanh bằng tài khoản Demo Alex để khám phá toàn bộ tính năng.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/register">
              <Button variant="primary" size="lg">Tạo tài khoản miễn phí</Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="lg">Trải nghiệm bản Demo</Button>
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
