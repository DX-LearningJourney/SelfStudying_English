import { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { cn } from '../../lib/cn';

interface FaqItem {
  id: string;
  shortLabel: string;
  question: string;
  answer: string;
  keywords: string[];
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is',
    shortLabel: 'Self-Studying là gì?',
    question: 'Self-Studying là nền tảng như thế nào?',
    answer:
      'Self-Studying là nền tảng học từ vựng tiếng Anh thông minh theo phương châm "Learn a little. Improve every day." — tập trung cho người học IELTS, TOEIC và General English.\n\nBạn chỉ cần 5–15 phút mỗi ngày để học từ theo ngữ cảnh (IPA, collocations, word family, ví dụ song ngữ), ôn tập lặp lại ngắt quãng SRS (SM-2), luyện Reading/Listening/Writing và tranh tài tại Đấu Trường Tri Thức Pixel realtime.',
    keywords: ['là gì', 'giới thiệu', 'about', 'website', 'trang web', 'nền tảng', 'self-studying'],
  },
  {
    id: 'srs',
    shortLabel: 'Học SRS hoạt động sao?',
    question: 'Thuật toán Spaced Repetition (SRS) hoạt động như thế nào?',
    answer:
      'Hệ thống sử dụng thuật toán SM-2 để tự động tính thời điểm tối ưu nhất bạn cần ôn lại từng từ trước khi quên:\n\n• After recall, bạn đánh giá theo 4 mức: Again (1) • Hard (2) • Good (3) • Easy (4).\n• Từ khó sẽ được lặp lại sớm hơn, từ đã thuộc vững sẽ giãn khoảng cách (3d → 7d → 21d+).\n• Hỗ trợ 6 chế độ ôn tập: Flashcard, Multiple Choice, Type the Answer, Matching, Fill in the Blank và Listening Recognition.',
    keywords: ['srs', 'sm-2', 'lặp lại', 'ôn tập', 'flashcard', 'active recall', 'nhớ lâu', 'quên'],
  },
  {
    id: 'exams',
    shortLabel: 'IELTS hay TOEIC?',
    question: 'Nền tảng phù hợp với IELTS hay TOEIC?',
    answer:
      'Phù hợp cho cả IELTS, TOEIC lẫn General English!\n\n• IELTS: Từ vựng học thuật (Foundation → Academic Topics), collocations, paraphrase và bài Reading/Writing Task 1–2.\n• TOEIC: Từ vựng công sở (Office Essentials, Listening cues), tình huống email, họp hành.\n• General English: Từ vựng đời sống nền tảng cho người mất gốc bắt đầu từ Beginner.',
    keywords: ['ielts', 'toeic', 'general', 'lộ trình', 'kỳ thi', 'mất gốc', 'beginner', 'level'],
  },
  {
    id: 'daily-time',
    shortLabel: 'Mỗi ngày học bao lâu?',
    question: 'Mỗi ngày tôi cần học bao lâu để thấy hiệu quả?',
    answer:
      'Chỉ cần 5–15 phút mỗi ngày theo triết lý micro-learning!\n\nMỗi phiên học tiêu chuẩn gồm khoảng 10 từ mới + 8 từ ôn tập đến hạn (~8–12 phút). Bạn có thể tự đặt mục tiêu số từ/ngày và số phút/ngày trong mục Cài đặt → Learning Goal. Học đều mỗi ngày sẽ giúp giữ chuỗi Streak và tiến lên bảng xếp hạng.',
    keywords: ['bao lâu', 'thời gian', 'phút', 'mỗi ngày', 'streak', 'hiệu quả', 'mục tiêu'],
  },
  {
    id: 'skills',
    shortLabel: 'Luyện 4 kỹ năng',
    question: 'Website có luyện Reading, Listening, Writing, Speaking không?',
    answer:
      'Có! Khu vực Luyện tập (Practice) cung cấp:\n\n• Reading: Chia đôi màn hình passage & câu hỏi, đồng hồ đếm ngược, chấm tự động & giải thích chi tiết.\n• Listening: Chỉnh tốc độ 0.75x–1.5x, khóa transcript trước khi nộp bài.\n• Writing: Bộ đếm từ realtime, checklist & Rubric tự đánh giá (nhãn Demo minh bạch, không có điểm AI giả).\n• Speaking: AI Speaking Assistant hiện ở trạng thái Coming soon và sẽ ra mắt ở bản cập nhật sau.',
    keywords: ['kỹ năng', 'reading', 'listening', 'writing', 'speaking', 'ai', 'chấm điểm'],
  },
  {
    id: 'challenge',
    shortLabel: 'Đấu Trường Pixel',
    question: 'Đấu Trường Tri Thức (Challenge Arena) chơi như thế nào?',
    answer:
      'Challenge Arena là khu vực thi đấu từ vựng thời gian thực với giao diện Pixel RPG cực cuốn:\n\n• Chọn 1 trong 6 nhân vật Pixel Heroes (Hiệp Sĩ, Pháp Sư, Cung Thủ, Cyber, Giả Kim, Mèo Học Giả).\n• 2 chế độ chơi: Listening Challenge (chọn nhanh) & Correct Dictation (gõ chính xác).\n• Hỗ trợ ghép trận 1v1 ngẫu nhiên (hoặc đấu nhanh với LexiBot), tạo phòng riêng 2–4 người kèm Chat sảnh & Chat phòng chờ.',
    keywords: ['thách đấu', 'challenge', 'game', 'pixel', 'đấu trường', 'bot', 'phòng', 'chat'],
  },
  {
    id: 'profile-rank',
    shortLabel: 'Profile & Hạng XP',
    question: 'Hệ thống Hạng XP và trang Profile hoạt động thế nào?',
    answer:
      'Mỗi lần học từ mới, ôn tập SRS, hoàn thành bài luyện tập hoặc thắng trận thách đấu, bạn nhận XP để thăng cấp và mở khóa 5 bậc viền Rank:\n\n• Đồng (0+) → Bạc (300+) → Vàng (800+) → Bạch Kim (1.500+) → Kim Cương (2.400+ XP).\n• Trang Profile riêng (bấm vào Avatar ở góc phải Topbar) hoạt động như một trang mạng xã hội: hiển thị Activity Heatmap 12 tháng, tổng lượt xem hồ sơ, liên kết mạng xã hội (Facebook, Instagram, Threads, X...) và bảng đăng bài viết.',
    keywords: ['profile', 'xp', 'rank', 'hạng', 'bảng xếp hạng', 'heatmap', 'bài viết', 'mạng xã hội', 'avatar'],
  },
  {
    id: 'free',
    shortLabel: 'Có miễn phí không?',
    question: 'Sử dụng Self-Studying có miễn phí không?',
    answer:
      'Hoàn toàn miễn phí trong phiên bản MVP hiện tại! Bạn có thể đăng ký bằng Email hoặc đăng nhập nhanh bằng Google để lưu toàn bộ tiến độ, chuỗi streak, từ đã lưu và bảng xếp hạng của mình.',
    keywords: ['miễn phí', 'free', 'giá', 'tiền', 'phí', 'tài khoản', 'đăng ký', 'google'],
  },
];

interface ChatMsg {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  streaming?: boolean;
}

const WELCOME_MESSAGE =
  'Xin chào! Mình là trợ lý AI của **Self-Studying**.\nBạn muốn tìm hiểu về lộ trình IELTS/TOEIC, phương pháp SRS, Đấu Trường Pixel hay cách bắt đầu học mỗi ngày? Chọn một câu hỏi gợi ý bên dưới hoặc nhắn trực tiếp cho mình nhé!';

function findBestAnswer(input: string): string {
  const q = input.toLowerCase().trim();
  let best: { item: FaqItem; score: number } | null = null;

  for (const item of FAQ_ITEMS) {
    let score = 0;
    if (q.includes(item.shortLabel.toLowerCase())) score += 4;
    for (const kw of item.keywords) {
      if (q.includes(kw.toLowerCase())) score += 2;
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { item, score };
    }
  }

  if (best) return best.item.answer;

  return (
    'Cảm ơn bạn đã đặt câu hỏi! Hiện mình là trợ lý hướng dẫn nhanh về **Self-Studying**.\n\n' +
    'Bạn có thể thử hỏi hoặc bấm nhanh các chủ đề phổ biến như: **lộ trình IELTS/TOEIC**, **cách học SRS**, **luyện 4 kỹ năng**, **Đấu Trường Pixel**, **Profile & Hạng XP**, hoặc nhấn **Bắt đầu miễn phí** để trải nghiệm ngay trong 1 phút!'
  );
}

/** Render bold **segments** cleanly without dangerouslySetInnerHTML */
function FormattedText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={i} className="font-bold text-text">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

let msgSeq = 0;
const nextMsgId = () => `cb-${++msgSeq}`;

export function FloatingChatbot() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>(() => [
    { id: 'welcome', role: 'assistant', text: WELCOME_MESSAGE },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const streamTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current !== null) {
        window.clearInterval(streamTimerRef.current);
      }
    };
  }, []);

  const streamAnswer = (fullText: string) => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }

    const botId = nextMsgId();
    setIsStreaming(true);
    setMessages((prev) => [...prev, { id: botId, role: 'assistant', text: '', streaming: true }]);

    // Tokenize into short chunks for smooth, natural streaming output
    const tokens = fullText.match(/\S+\s*|\n+/g) ?? [fullText];
    let index = 0;

    streamTimerRef.current = window.setInterval(() => {
      index += 1;
      const slice = tokens.slice(0, index).join('');
      const done = index >= tokens.length;

      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId ? { ...m, text: slice, streaming: !done } : m,
        ),
      );

      if (done) {
        if (streamTimerRef.current !== null) {
          window.clearInterval(streamTimerRef.current);
          streamTimerRef.current = null;
        }
        setIsStreaming(false);
      }
    }, 28);
  };

  const askQuestion = (questionText: string, explicitAnswer?: string) => {
    const clean = questionText.trim();
    if (!clean || isStreaming) return;

    const userMsg: ChatMsg = { id: nextMsgId(), role: 'user', text: clean };
    setMessages((prev) => [...prev, userMsg]);
    setDraft('');

    const reply = explicitAnswer ?? findBestAnswer(clean);
    streamAnswer(reply);
  };

  const handleReset = () => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setIsStreaming(false);
    setMessages([{ id: nextMsgId(), role: 'assistant', text: WELCOME_MESSAGE }]);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Chat Window */}
      {open && (
        <section
          aria-label="Trợ lý AI Self-Studying"
          className={cn(
            'animate-fade-up flex flex-col overflow-hidden rounded-3xl border border-border-strong bg-surface/98 shadow-[0_24px_60px_-12px_rgba(15,30,61,0.35)] backdrop-blur-xl transition-[width,height] duration-300 ease-[var(--ease-out)]',
            expanded
              ? 'h-[min(640px,82vh)] w-[min(560px,calc(100vw-2rem))]'
              : 'h-[min(540px,76vh)] w-[min(380px,calc(100vw-2rem))]',
          )}
        >
          {/* Header */}
          <div className="relative flex items-center justify-between gap-2 overflow-hidden bg-gradient-brand px-4 py-3 text-white">
            <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-teal-300/25 blur-2xl" />
            <div className="relative flex items-center gap-3 min-w-0">
              <div className="relative h-10 w-10 shrink-0 rounded-full p-[2px] chatbot-ring-spin">
                <img
                  src="/chatbot.png"
                  alt="Self-Studying AI"
                  className="h-full w-full rounded-full bg-navy-950 object-cover"
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-navy-950 bg-lime-bright" />
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate font-heading text-sm font-extrabold">
                  <span>Self-Studying AI</span>
                  <Sparkles className="h-3.5 w-3.5 text-lime-bright" />
                </p>
                <p className="text-[11px] text-teal-100/90">
                  {isStreaming ? 'Đang trả lời...' : 'Sẵn sàng giải đáp 24/7'}
                </p>
              </div>
            </div>

            <div className="relative flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Cuộc trò chuyện mới"
                aria-label="Cuộc trò chuyện mới"
                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                title={expanded ? 'Thu gọn chiều ngang' : 'Mở rộng khung chat'}
                aria-label={expanded ? 'Thu gọn chiều ngang' : 'Mở rộng khung chat'}
                className="hidden rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white sm:inline-flex cursor-pointer"
              >
                {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Ẩn chatbot"
                aria-label="Ẩn chatbot"
                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Conversation Feed — ONLY chatbot logo shown, NO user avatar */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3.5 overflow-y-auto bg-bg-subtle/50 px-4 py-4"
          >
            {messages.map((m) => {
              if (m.role === 'user') {
                return (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[82%] whitespace-pre-line rounded-2xl rounded-tr-sm bg-gradient-primary px-3.5 py-2.5 text-sm leading-relaxed text-on-accent shadow-xs">
                      {m.text}
                    </div>
                  </div>
                );
              }

              return (
                <div key={m.id} className="flex items-start gap-2.5">
                  <div className="mt-0.5 h-8 w-8 shrink-0 overflow-hidden rounded-full bg-navy-950 ring-2 ring-accent/40 shadow-xs">
                    <img
                      src="/chatbot.png"
                      alt="Chatbot"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="max-w-[84%] whitespace-pre-line rounded-2xl rounded-tl-sm border border-border bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-text shadow-xs">
                    <FormattedText text={m.text} />
                    {m.streaming && (
                      <span
                        aria-hidden="true"
                        className="chatbot-cursor ml-0.5 inline-block h-3.5 w-1.5 translate-y-[2px] rounded-xs bg-accent align-baseline"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Frequent Questions Chips */}
          <div className="border-t border-border bg-surface px-3.5 pt-2.5 pb-2">
            <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-text-subtle">
              <Sparkles className="h-3 w-3 text-accent" /> Câu hỏi thường gặp
            </p>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {FAQ_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => askQuestion(item.question, item.answer)}
                  className="shrink-0 rounded-full border border-border-strong bg-bg-subtle px-2.5 py-1 text-xs font-medium text-text transition hover:border-accent hover:bg-accent-soft hover:text-accent-fg disabled:opacity-50 cursor-pointer"
                >
                  {item.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(draft);
            }}
            className="flex items-center gap-2 border-t border-border bg-surface px-3 py-2.5"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={isStreaming}
              placeholder="Hỏi bất cứ điều gì về Self-Studying..."
              aria-label="Nhập câu hỏi cho chatbot"
              className="h-10 flex-1 rounded-xl border border-border-strong bg-bg-subtle/60 px-3.5 text-sm text-text placeholder:text-text-subtle focus:border-accent focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isStreaming || !draft.trim()}
              aria-label="Gửi câu hỏi"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-primary text-on-accent shadow-glow transition hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:shadow-none cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* Bright Glowing Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Ẩn trợ lý AI Self-Studying' : 'Mở trợ lý AI Self-Studying'}
        title={open ? 'Ẩn chatbot' : 'Hỏi AI về Self-Studying'}
        className={cn(
          'chatbot-glow-btn group relative flex h-16 w-16 items-center justify-center rounded-full p-[3px] transition-transform duration-200 hover:scale-110 active:scale-95 cursor-pointer',
          !open && 'animate-float-y',
        )}
      >
        <span
          aria-hidden="true"
          className="chatbot-ring-spin absolute inset-0 rounded-full"
        />
        <span className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-navy-950 ring-2 ring-white/40">
          {open ? (
            <X className="h-6 w-6 text-white transition-transform duration-200 group-hover:rotate-90" />
          ) : (
            <img
              src="/chatbot.png"
              alt="AI Chatbot"
              className="h-full w-full object-cover"
            />
          )}
        </span>

        {!open && (
          <>
            <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-lime-400 to-teal-300 text-navy-950 shadow-md ring-2 ring-white">
              <Sparkles className="h-3 w-3" />
            </span>
            <span className="pointer-events-none absolute right-[74px] hidden whitespace-nowrap rounded-full border border-accent/40 bg-surface/95 px-3 py-1.5 text-xs font-bold text-text shadow-lg backdrop-blur sm:inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-lime animate-pulse" />
              Hỏi đáp AI ngay!
            </span>
          </>
        )}
      </button>
    </div>
  );
}
