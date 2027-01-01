# FRONTEND_WEBSITE.md — Self-Studying

> **Mục đích file:** Memory context chính thức cho agents/developers khi thiết kế, code và review phần **Frontend** của nền tảng học từ vựng tiếng Anh **Self-Studying**.
>
> - **Sản phẩm:** Self-Studying — *"Learn a little. Improve every day."* / *"Mỗi ngày một bước tiến – chinh phục tiếng Anh theo mục tiêu của bạn."*
> - **Nguồn đặc tả:** `self-study/.agents/document.docx` (Đề án ý tưởng v1.0, 31/12/2026)
> - **Vị trí source code:** `/Users/dxanoynomus/Desktop/SelfStudy_English/self-study/`
> - **Cập nhật lần cuối:** 2027-01-01 (Design System v2 "Aurora Academy")
> - **Trạng thái hiện tại:** **Implemented & Build Verified (MVP Full-Stack)** — toàn bộ pages, layouts, stores, API client, Socket.IO `/challenge` và build `tsc -b && vite build` đã hoàn tất.
> - **Ghi chú điều chỉnh thực tế so với đề án ban đầu:**
>   - **Không dùng MSW:** Frontend kết nối trực tiếp Backend NestJS/PostgreSQL thật qua Vite proxy (`/api` & `/socket.io`).
>   - **Audio = Web Speech API (`speechSynthesis`, `en-US`)** thay vì tải file MP3 từ S3 (qua hook `useSpeech()` + `AudioButton`), hỗ trợ chỉnh tốc độ `0.75x–1.5x`.
>   - **UI Primitives tự build bằng Tailwind CSS v4** (accessibility: aria, focus ring, Escape) thay vì cài Radix.
>   - **Vercel ready:** có `self-study/vercel.json` rewrite `/api/:path*` + SPA fallback và `VITE_WS_URL` cho Socket.IO kết nối thẳng tới Render/Railway.
>   - **Google OAuth tùy chọn:** UI đọc `GET /api/v1/auth/config`, vô hiệu hóa nút Google khi chưa cấu hình credentials; có nút 1-click **"Dùng tài khoản demo (Alex • Lv.6)"**.
> - **Cross-reference:** Xem hợp đồng API, database schema, Realtime events và business rules tại [BACKEND_WEBSITE.md](./BACKEND_WEBSITE.md). Mọi tên entity, enum (`NEW`, `LEARNING`, `REVIEW`, `MASTERED`, `DIFFICULT`, `Role`, `ContentStatus`, ...) và Socket.IO event (`queue:join`, `question:show`, `answer:submit`, ...) phải **giữ giống hệt** giữa hai file.

---

## TL;DR cho Agents

1. **Giữ nguyên scaffold Vite 8 + React 19 + TypeScript** đang có trong `self-study/` (KHÔNG chuyển sang Next.js dù đề án gợi ý Next.js; lý do: repo đã khởi tạo SPA, landing page xử lý SEO bằng prerender/meta tags & Open Graph).
2. **Design System:** Phong cách học thuật nhưng hiện đại, hơi hướng game hóa tinh tế. v2 *Aurora Academy*: Navy học thuật (`#0F1E3D` / `#1E3A8A`) + Aurora gradient Teal→Cyan (`#0F766E → #0E7490`) cho hành động chính; gamification ấm: Flame `#F97316` (streak), Gold `#F59E0B` (XP), Lime `#A3E635` (success). Nền Light Warm Paper (`#F7F9F6`) + mesh gradient, Dark Midnight (`#070D1A`). Font: **Plus Jakarta Sans** (headings) + **Inter** (body), subset tiếng Việt đầy đủ. Chữ trên nền accent luôn dùng `text-on-accent`.
3. **Tách biệt data layer khỏi UI:** Dùng **MSW (Mock Service Worker)** + JSON seed để mô phỏng REST API `/api/v1/*`. Khi backend `self-study-api` sẵn sàng, chỉ cần tắt `VITE_USE_MOCKS=false` mà không viết lại màn hình.
4. **Quy tắc trung thực bắt buộc:**
   - Số liệu demo/mock phải gắn nhãn rõ `"Demo"` hoặc `"minh họa"` (không quảng bá như số liệu thật).
   - **Không có điểm AI giả** ở Writing (MVP chỉ cung cấp checklist/rubric tự đánh giá hoặc feedback mẫu gắn nhãn `"Demo"`).
   - **Speaking = Coming soon** có chủ đích — tuyệt đối KHÔNG tạo nút giả vờ ghi âm hay chấm điểm.
   - Challenge nếu chưa nối WebSocket thật phải gắn nhãn `"Demo / Prototype"`.
5. **Thứ tự ưu tiên:** Hoàn thiện core learning loop (Dashboard → Vocabulary → Flashcard/Review → Session summary) trước khi đầu tư sâu vào Challenge realtime.

---

## 1. Nguyên tắc Sản phẩm & Quy tắc Trung thực

### 1.1. 6 nguyên tắc trải nghiệm (UX Principles)

| Nguyên tắc | Áp dụng trong UI |
|---|---|
| **Micro-learning (5–15 phút)** | Mỗi phiên học mặc định gọn nhẹ (ví dụ 10 từ mới + 8 từ ôn, ~8–12 phút), luôn hiển thị thời lượng ước tính trên card. |
| **Context first** | Không bao giờ chỉ hiện "từ – nghĩa đơn". Luôn ưu tiên collocations, word family, câu ví dụ và ngữ cảnh IELTS/TOEIC. |
| **Active recall** | Người học phải tự nhớ/chọn/gõ trước khi lật thẻ hoặc xem đáp án. |
| **Spaced repetition (SRS)** | Sau mỗi lượt nhớ, hiển thị 4 nút đánh giá `Again` / `Hard` / `Good` / `Easy` kèm khoảng thời gian ôn lại dự kiến (`< 10m`, `1d`, `3d`, `7d`). |
| **Progress transparency** | Mọi mục tiêu ngày/tuần, course, kỹ năng và level đều có progress bar rõ ràng và phản hồi tức thì. |
| **Accessible by design** | Tương phản WCAG AA, focus ring rõ, thao tác bàn phím (flip thẻ bằng `Space`, đánh giá bằng `1-4`), hỗ trợ `prefers-reduced-motion`. |

### 1.2. Đối tượng mục tiêu

- **Sinh viên đại học:** Cần IELTS/TOEIC để tốt nghiệp/học bổng/xin việc; học xen kẽ lịch học dày.
- **Nhân viên văn phòng:** Ít thời gian, học trên mobile; ưu tiên từ vựng TOEIC/Business/Office.
- **Người tự học / mất gốc:** Cần Beginner path, giải thích tiếng Việt dễ hiểu, placement quiz.
- **Người ôn IELTS:** Từ học thuật, collocations, word families, paraphrase, 4 kỹ năng.
- **Người ôn TOEIC:** Từ vựng theo Part & bối cảnh công sở, rèn tốc độ nghe–đọc.

### 1.3. Quy tắc trung thực & bản quyền (Honesty & Legal Rules)

- Mọi con số marketing demo (số học viên, số bộ từ, testimonial) nếu chưa có thật phải gắn badge `"Minh họa"` / `"Demo"`.
- Lộ trình `Beginner → Foundation → Intermediate → Upper-intermediate → Advanced` ghi chú rõ là **tham khảo**, không tự động quy đổi band IELTS hay điểm TOEIC chính thức.
- Không hiển thị điểm AI giả cho Writing. Khi có AI ở Phase 6, phải hiển thị disclaimer: *"Điểm tham khảo từ AI không thay thế giám khảo chính thức."*
- Speaking hiển thị giao diện **Coming soon**; mic/recording disabled có chủ đích, không giả lập ghi âm.
- Chỉ hiển thị audio, hình ảnh, đoạn trích thuộc quyền sở hữu của dự án hoặc có license hợp lệ; không trích nguyên văn đề thi có bản quyền.

---

## 2. Tech Stack & Kiến trúc Thư mục

### 2.1. Tech Stack Frontend

| Lớp | Công nghệ | Trạng thái / Ghi chú |
|---|---|---|
| Build tool | **Vite 8** | Đã có sẵn trong `self-study/`. SPA + prerender meta/OG cho `/` landing. |
| Core UI | **React 19 + TypeScript 6** | Đã có sẵn. Strict mode bật. |
| Routing | **React Router v7 (data router)** | Cần cài. Hỗ trợ loader/guards/nested layouts. |
| Styling | **Tailwind CSS v4** + CSS Variables (`tokens.css`) | Cần cài. Không hardcode màu hex trong component. |
| UI Primitives | **shadcn/ui style (Radix UI primitives)** | Cần cài theo nhu cầu: Dialog, Tabs, Select, Tooltip, Dropdown, Sheet, Progress, Switch, Slider. |
| Icons | **lucide-react** | Cần cài. Stroke thống nhất `1.75`. |
| Charts & Heatmap | **Recharts** + **Custom SVG Heatmap** | Cần cài Recharts cho analytics bar/area/radar. Heatmap 12 tháng tự build SVG nhẹ, accessible. |
| Server state | **TanStack Query v5** | Cần cài. Caching, optimistic updates, invalidation chuẩn. |
| Client/UI state | **Zustand** | Cần cài. Quản lý theme/sidebar/auth session/active challenge state. |
| Forms & Validation | **React Hook Form + Zod** | Cần cài. Share rule validation gần giống backend DTO. |
| Motion | **Framer Motion** | Cần cài. Micro-interactions 150–250ms, flip flashcard, confetti nhẹ. |
| Realtime | **socket.io-client** | Cần cài. Kết nối namespace `/challenge`. |
| Mock API | **MSW (Mock Service Worker)** | Cần cài. Intercept `/api/v1/*` trong dev/demo khi `VITE_USE_MOCKS=true`. |
| Testing | **Vitest + Testing Library + Playwright** | Cần cài. Unit/component tests + e2e smoke flows. |

> **Ghi chú kiến trúc (Vite SPA thay vì Next.js):** Đề án gốc đề xuất Next.js để tối ưu SEO cho landing page. Vì repo `self-study/` đã được scaffold sẵn bằng Vite 8 + React 19, dự án giữ Vite để triển khai nhanh, nhất quán và nhẹ nhàng. Landing page `/` sẽ cấu hình đầy đủ `<title>`, meta description, Open Graph, JSON-LD, và có thể thêm plugin prerender tĩnh (`vite-plugin-prerender` / Cloudflare Pages prerender) nếu cần SEO mạnh. Nếu sau này team muốn SSR, có thể migrate route `/` sang Astro/Next.js độc lập mà không động đến `/app/*`.

### 2.2. Cấu trúc thư mục `self-study/src/`

```text
self-study/
├── .agents/
│   ├── document.docx            # Bản đề án gốc (KHÔNG chỉnh sửa)
│   ├── FRONTEND_WEBSITE.md      # File này
│   └── BACKEND_WEBSITE.md       # Memory context backend
├── public/
│   ├── favicon.svg
│   ├── icons.svg
│   └── mockServiceWorker.js     # Tạo tự động bởi MSW init
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── providers.tsx        # QueryClient, ThemeProvider, Toaster, AuthBootstrap
│   │   ├── router.tsx           # React Router v7 createBrowserRouter + route guards
│   │   └── guards.tsx           # ProtectedRoute, OnboardingGuard, PublicOnlyRoute
│   ├── assets/                  # Illustrations, avatar mặc định, logo SVG
│   ├── components/
│   │   ├── layout/
│   │   │   ├── PublicHeader.tsx
│   │   │   ├── PublicFooter.tsx
│   │   │   ├── AppShell.tsx     # Sidebar + Topbar + Mobile BottomNav wrapper
│   │   │   ├── Sidebar.tsx
│   │   │   ├── MobileBottomNav.tsx
│   │   │   └── Topbar.tsx
│   │   ├── ui/                  # shadcn/Radix components (Button, Card, Badge, Dialog, ...)
│   │   └── shared/              # EmptyState, ErrorState, Skeleton, ComingSoonCard, DemoBanner, AudioPlayer
│   ├── features/
│   │   ├── landing/             # Hero, PainPoints, FeatureShowcase, HowItWorks, Roadmap, FAQ
│   │   ├── auth/                # LoginForm, RegisterForm, GoogleAuthButton, ForgotPassword, OnboardingWizard
│   │   ├── dashboard/           # WelcomeHeader, DailyGoalCard, StreakCard, XpCard, AnalyticsChart, ActivityHeatmap, SkillProgress, QuickActions, RecentActivity
│   │   ├── vocabulary/          # CourseCard, VocabularyFilters, WordList, WordDetailCard, WordStatusBadge
│   │   ├── review/              # FlashcardDeck, McqQuestion, TypeAnswer, MatchingGame, FillBlank, ListeningRec, SessionSummary
│   │   ├── practice/            # ReadingWorkspace, ListeningWorkspace, WritingEditor, SelfRubricDrawer, SpeakingComingSoon
│   │   ├── ranking/             # PodiumTop3, LeaderboardTable, StickyMyRank, BadgeShowcase, RankingTabs
│   │   ├── challenge/           # ModeSelector, RoomLobby, CountdownOverlay, TimerRing, DictationPrompt, ListeningPrompt, MatchResult, MatchReview, useChallengeSocket
│   │   └── settings/            # ProfileTab, GoalTab, AppearanceTab, NotificationsTab, PrivacyTab, StudyPrefsTab, QuoteTab
│   ├── hooks/                   # useAudio, useDebounce, useHotkey, useMediaQuery, useReducedMotion, useOfflineStatus
│   ├── lib/
│   │   ├── api/
│   │   │   ├── client.ts        # Fetch/ky wrapper, baseURL, auth header, refresh retry, ApiError
│   │   │   ├── queryKeys.ts     # Centralized TanStack Query keys
│   │   │   └── endpoints.ts     # Typed API functions theo module
│   │   ├── socket.ts            # socket.io-client singleton factory (/challenge)
│   │   ├── i18n/                # vi.ts, en.ts (lightweight dictionary, sẵn sàng mở rộng)
│   │   ├── cn.ts                # clsx + tailwind-merge helper
│   │   └── format.ts            # formatDate, formatRelative, formatXp, formatDuration
│   ├── mocks/
│   │   ├── browser.ts           # MSW setupWorker
│   │   ├── server.ts            # MSW setupServer cho Vitest
│   │   ├── handlers/            # auth, dashboard, vocabulary, review, practice, ranking, challenge, settings
│   │   └── data/                # users.json, courses.json, words.json, activity.json, practice.json, questions.json
│   ├── pages/                   # Thin page components map 1-1 với routes
│   ├── stores/
│   │   ├── useAuthStore.ts      # user, accessToken (in-memory), status
│   │   ├── useThemeStore.ts     # mode (light/dark/system), accent, bgPreset, density
│   │   ├── useUiStore.ts        # sidebarCollapsed, mobileDrawerOpen
│   │   └── useChallengeStore.ts # room, matchState, countdown, answers
│   ├── styles/
│   │   ├── tokens.css           # CSS Custom Properties (Light/Dark + 6 accent palettes)
│   │   └── index.css            # @import "tailwindcss", base typography, focus styles
│   ├── types/
│   │   ├── entities.ts          # Mirror backend Prisma entities
│   │   ├── api.ts               # ApiResponse<T>, ApiError, Paginated<T>
│   │   └── socket.ts            # Socket.IO event payloads (cùng contract backend)
│   └── main.tsx
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## 3. Design System — "Self-Studying"

### 3.1. Tinh thần thị giác — v2 "Aurora Academy" (cập nhật 2027-01-01)

- **Từ khóa cảm xúc:** Học thuật nhưng *sang* & *có năng lượng* • Sáng sủa, tập trung • Chuyển động mượt (spring nhẹ) • Mỗi hành động đều có phản hồi thị giác & cảm giác "được thưởng".
- **3 lớp màu có vai trò rõ ràng:**
  1. **Nền tảng tin cậy — Navy học thuật** `#0F1E3D → #1E3A8A`: hero dashboard, logo, văn bản (`--color-text: #0B1530` navy-ink thay cho slate).
  2. **Năng lượng hành động — Aurora Teal → Cyan** (`--gradient-primary`: `#0F766E → #0E7490` light / `#2DD4BF → #22D3EE` dark): nút chính, progress, nav active, focus ring.
  3. **Gamification ấm:** 🔥 **Flame** `#F97316` (streak – `--gradient-flame`), ⚡ **Gold XP** `#F59E0B` (XP/Level/Huy hiệu – `--gradient-xp`), ✅ **Lime** `#A3E635 → #22C55E` (đạt mục tiêu / thành công – `--gradient-success`).
- **Bề mặt:** nền Warm Paper `#F7F9F6` + *mesh gradient* rất nhẹ (`--gradient-mesh`, `background-attachment: fixed`); card trắng bo `16px`, viền hairline + **shadow nhiều lớp tint navy** (không dùng shadow đen xám).
- **Dark "Midnight Aurora":** nền `#070D1A`, surface `#101A2F`, elevated `#16233D`, viền `#1F2D4A`; mesh tint teal + indigo.
- **Chữ trên nền accent:** luôn dùng `text-on-accent` (light = trắng, dark = navy rất đậm) trên `bg-accent-strong` / `bg-gradient-primary` — **không** dùng `bg-accent text-white` (teal `#0D9488` + trắng chỉ đạt 3.7:1, và fail nặng ở dark mode).

### 3.2. CSS Design Tokens (`src/styles/tokens.css` — nguồn sự thật)

> File `tokens.css` là nguồn chuẩn; bảng dưới là tóm tắt. Mọi token được map sang Tailwind qua `@theme inline` trong `index.css` (vd: `bg-accent-strong`, `text-on-accent`, `bg-flame-soft`, `text-xp-fg`, `shadow-glow`).

| Nhóm | Token chính | Light | Dark |
|---|---|---|---|
| Accent | `--color-accent` / `-strong` / `-2` | `#0D9488` / `#0F766E` / `#0E7490` | `#2DD4BF` / `#2DD4BF` / `#22D3EE` |
| On-accent | `--color-on-accent` | `#FFFFFF` | `#04201D` |
| Flame (streak) | `--color-flame` / `-soft` / `-fg` | `#F97316` / `#FFEDD5` / `#9A3412` | `#FB923C` / `rgba(249,115,22,.16)` / `#FDBA74` |
| XP (gold) | `--color-xp` / `-soft` / `-fg` | `#F59E0B` / `#FEF3C7` / `#92400E` | `#FBBF24` / `rgba(245,158,11,.16)` / `#FCD34D` |
| Nền | `--color-bg` / `-subtle` / `--color-surface` | `#F7F9F6` / `#EEF2EE` / `#FFFFFF` | `#070D1A` / `#0D1628` / `#101A2F` |
| Chữ | `--color-text` / `-muted` / `-subtle` | `#0B1530` / `#475569` / `#64748B` | `#EEF2F8` / `#C3CCDA` / `#8F9BB3` |
| Viền | `--color-border` / `-strong` | `#E3E8EF` / `#CBD5E1` | `#1F2D4A` / `#2E4166` |

**Gradients:** `--gradient-primary`, `--gradient-brand` (navy → cobalt → teal, dùng cho hero), `--gradient-flame`, `--gradient-xp`, `--gradient-success`, `--gradient-text` (chữ gradient tiêu đề), `--gradient-mesh` (nền body).

**Shadows:** `--shadow-xs/sm/md/lg` (nhiều lớp, tint navy), `--shadow-glow` (hào quang theo accent cho nút chính/chip icon), `--shadow-focus` (tự theo accent qua `color-mix`).

**Motion tokens:** `--ease-out: cubic-bezier(0.22,1,0.36,1)`, `--ease-spring: cubic-bezier(0.34,1.56,0.64,1)`, `--dur-fast 150ms`, `--dur-base 220ms`, `--dur-slow 420ms`.

**Utilities có sẵn (`index.css`):** `text-gradient`, `bg-gradient-primary|brand|flame|xp|success`, `glass` (topbar / bottom-nav mờ kính), `card-hover` (nhấc `-2px` + viền accent), `bg-dots` (texture hero), `animate-fade-up`, `stagger` (xuất hiện lần lượt 50ms), `animate-flame` (ngọn lửa streak), `skeleton-shimmer`, `progress-shine`. Tất cả tắt khi `prefers-reduced-motion: reduce`.

> **Lưu ý Tailwind v4:** `dark:` variant được khai báo `@custom-variant dark` theo `[data-theme="dark"]` (không theo OS) — bắt buộc giữ để toggle Sáng/Tối trong app hoạt động đúng.

### 3.3. 6 Accent Palettes cho Settings (đã kiểm thử tương phản WCAG AA)

Giới hạn user chọn trong 6 palette kiểm định sẵn (không cho chọn mã hex tùy tiện gây khó đọc). Có nút **"Reset to default"**.

| Key | Tên | Accent Light | Accent Dark | Gợi cảm xúc |
|---|---|---|---|---|
| `teal` *(mặc định)* | Ocean Teal | `#0D9488` | `#2DD4BF` | Cân bằng, tập trung |
| `navy` | Academic Cobalt | `#1E40AF` | `#60A5FA` | Nghiêm túc, ôn thi |
| `emerald` | Fresh Meadow | `#047857` | `#34D399` | Tươi mới, bền bỉ |
| `indigo` | Deep Dusk | `#4338CA` | `#818CF8` | Học đêm, sáng tạo |
| `amber` | Warm Focus | `#B45309` | `#FBBF24` | Năng lượng, ấm áp |
| `rose` | Soft Berry | `#BE123C` | `#FB7185` | Nổi bật, trẻ trung |

> Nền dashboard (`bgPreset`) cũng giới hạn 3 preset: `Warm Paper` (mặc định), `Cool Slate`, `Pure Clean` (light) / `Midnight Navy`, `Deep Charcoal`, `Obsidian` (dark). Density: `Comfortable` / `Compact`.

### 3.4. Typography Scale (Vietnamese-ready)

Load từ Google Fonts (`Plus+Jakarta+Sans:wght@500;600;700;800`, `Inter:wght@400;500;600;700`, `JetBrains+Mono:wght@500`). Đảm bảo `display=swap` và subset `vietnamese`.

| Token | Font / Size / Line Height | Dùng cho |
|---|---|---|
| `display` | Plus Jakarta Sans 800 • `clamp(2rem, 4vw, 3.25rem)` / `1.1` | Hero headline |
| `h1` | Plus Jakarta Sans 700 • `28px` / `1.25` | Tiêu đề trang |
| `h2` | Plus Jakarta Sans 700 • `22px` / `1.3` | Tiêu đề section |
| `h3` | Plus Jakarta Sans 600 • `18px` / `1.35` | Tiêu đề card |
| `word` | Plus Jakarta Sans 800 • `32px–40px` / `1.15` | Headword trên flashcard / word detail |
| `ipa` | JetBrains Mono 500 • `14px–16px` / `1.4` | Phiên âm `/səˈsteɪ.nə.bəl/`, room code, timer |
| `body` | Inter 400 • `15px` / `1.6` | Nội dung đọc, passage |
| `body-sm` | Inter 400 • `13.5px` / `1.5` | Mô tả phụ, metadata |
| `caption` | Inter 500 • `12px` / `1.4` | Badge, axis label, hint |

> Số liệu KPI/XP/Timer luôn bật `font-variant-numeric: tabular-nums`.

### 3.5. Iconography & Motion

- **Icons:** `lucide-react`, strokeWidth `1.75`, size chuẩn `18px` (sidebar), `20px` (button/topbar), `24px` (feature card). Sidebar luôn có label đi kèm icon khi mở rộng.
- **Motion:**
  - Transition tiêu chuẩn: `150–220ms cubic-bezier(0.22, 1, 0.36, 1)`.
  - Flashcard flip: `320ms` 3D `rotateY(180deg)`.
  - Hover card: translateY `-2px` + tăng border contrast (utility `card-hover`).
  - Chuyển trang trong AppShell: `animate-fade-up` (420ms, key theo pathname); lưới KPI dùng `stagger`.
  - Nút: `active:scale-[0.97]` (cảm giác bấm); Switch dùng `--ease-spring`; Skeleton dùng shimmer thay cho pulse.
  - Session complete / daily goal reached: confetti burst nhẹ (≤ 1.2s).
  - Bắt buộc bọc `<MotionConfig reducedMotion="user">` ở `providers.tsx`.

### 3.6. Vocabulary Status Badges (`VocabStatus`)

| Enum (khớp Backend) | Nhãn UI | Light (bg / text) | Dark (bg / text) | Ý nghĩa |
|---|---|---|---|---|
| `NEW` | New / Mới | `#F1F5F9` / `#475569` | `#1E293B` / `#CBD5E1` | Chưa học |
| `LEARNING` | Learning / Đang học | `#FEF3C7` / `#B45309` | `rgba(217,119,6,0.2)` / `#FCD34D` | Đã gặp, chưa vững |
| `REVIEW` | Review / Đến hạn | `#E0F2FE` / `#0369A1` | `rgba(2,132,199,0.2)` / `#7DD3FC` | Đến hạn active recall |
| `MASTERED` | Mastered / Thành thạo | `#DCFCE7` / `#15803D` | `rgba(22,163,74,0.2)` / `#86EFAC` | Đạt chuẩn nhớ dài hạn |
| `DIFFICULT` | Difficult / Khó | `#FEE2E2` / `#B91C1C` | `rgba(220,38,38,0.2)` / `#FCA5A5` | User đánh dấu khó |

### 3.7. Avatar Frames & Achievement Badges

Không bán khung avatar bằng tiền — mọi khung đều mở khóa bằng thành tích học tập:

| Badge Key | Tên hiển thị | Điều kiện mở khóa | Style khung |
|---|---|---|---|
| `newcomer` | Newcomer | Hoàn thành phiên học đầu tiên | Viền mảnh slate |
| `consistent_learner` | Consistent Learner | Đạt chuỗi 7 ngày liên tiếp | Viền gradient Teal → Lime |
| `vocabulary_explorer` | Vocabulary Explorer | Học/master ≥ 100 từ vựng | Viền Navy + icon la bàn |
| `challenge_champion` | Challenge Champion | Thắng 10 trận Thách đấu hợp lệ | Viền Amber ánh kim + vương miện |

---

## 4. Layout, Responsive & Accessibility

### 4.1. Breakpoints

| Breakpoint | Kích thước | Sidebar / Nav | Grid Dashboard |
|---|---|---|---|
| Mobile | `< 768px` | Bottom Nav (5 icon) + Drawer cho phần còn lại | 1 cột (compact) |
| Tablet | `768px – 1023px` | Compact icon rail `72px` (có tooltip label) | 2 cột |
| Desktop | `≥ 1024px` | Sidebar cố định `248px`, thu gọn được còn `72px` | 3 cột (12-col grid) |
| Wide | `≥ 1280px` | Sidebar `248px`, `max-width` nội dung `1360px` | 3–4 cột |

### 4.2. Thứ tự Sidebar sau đăng nhập (đúng theo đề án)

1. **Trang chủ** (`/app/dashboard`) — `Home`
2. **Học từ vựng** (`/app/vocabulary`) — `BookOpen` *(badge số từ đến hạn ôn)*
3. **Học tập** (`/app/practice`) — `GraduationCap` *(sub: Reading, Listening, Writing, Speaking · Soon)*
4. **Xếp hạng** (`/app/ranking`) — `Trophy`
5. **Thách đấu** (`/app/challenge`) — `Swords`
6. **Cài đặt** (`/app/settings`) — `Settings`
7. *(divider)* **Trợ giúp / Feedback** — `HelpCircle` (mở modal FAQ & gửi góp ý/báo lỗi nội dung)
8. *(bottom pinned)* **Profile mini:** Avatar + Display Name + Level/XP → dropdown mở Hồ sơ / Đăng xuất.

**Mobile Bottom Nav (5 item):** Trang chủ • Từ vựng • Học tập • Thách đấu • Thêm (mở drawer chứa Xếp hạng, Cài đặt, Trợ giúp, Profile).

### 4.3. Trạng thái bắt buộc (UI States)

Mỗi trang/widget data-driven đều phải xử lý đủ 7 trạng thái:
1. **Loading skeleton** (dùng shimmer shape khớp layout thật, tránh spinner trắng màn hình).
2. **Empty state** (illustration nhẹ + microcopy khích lệ + CTA rõ ràng).
3. **Error state** (thông báo thân thiện + nút Retry + log requestId nếu có).
4. **Offline state** (banner trên topbar khi `navigator.onLine === false`, khóa submit mạng).
5. **Success state** (toast ngắn gọn / inline check / session summary).
6. **Disabled state** (giảm opacity + `cursor-not-allowed` + tooltip lý do).
7. **Coming soon state** (badge rõ `"Coming soon"`, mô tả tính năng sắp ra mắt, không có nút giả hoạt động).

### 4.4. Accessibility Checklist (WCAG AA)

- [ ] Contrast chữ thường ≥ `4.5:1`, chữ lớn / UI control ≥ `3:1` trên cả Light & Dark và cả 6 accent palette.
- [ ] Mọi control tương tác có `focus-visible` ring (`--shadow-focus`).
- [ ] Semantic HTML: 1 `<h1>`/trang, `<nav>`, `<main>`, `<aside>`, `<button>` đúng nghĩa.
- [ ] Mọi icon-only button có `aria-label` rõ ràng.
- [ ] Biểu đồ Recharts & Heatmap có tooltip, nhãn số liệu và không phụ thuộc riêng màu sắc (có text summary/table aria).
- [ ] Keyboard navigation cho toàn bộ flow học: `Tab`, `Enter`, `Space` (lật flashcard), `1/2/3/4` (Again/Hard/Good/Easy), `A` (nghe audio), `Esc` (đóng dialog).

---

## 5. Sơ đồ Routes (Route Map)

| Route | Trang | Guard | Layout |
|---|---|---|---|
| `/` | Landing / About us | Public | PublicHeader + Footer |
| `/login` | Đăng nhập | PublicOnly *(đã login → redirect `/app/dashboard`)* | Auth Split 2-col |
| `/register` | Đăng ký | PublicOnly | Auth Split 2-col |
| `/forgot-password` | Quên mật khẩu | PublicOnly | Auth Split 2-col |
| `/auth/callback` | Nhận Google OAuth callback | Public | Minimal Loader |
| `/onboarding` | Wizard 4 bước lần đầu | Auth *(đã onboard → `/app/dashboard`)* | Centered Wizard |
| `/app/dashboard` | Dashboard tổng quan | Auth + Onboarded | AppShell |
| `/app/vocabulary` | Kho từ vựng (IELTS/TOEIC/General/Skill) | Auth + Onboarded | AppShell |
| `/app/vocabulary/:courseId` | Chi tiết course & danh sách topic/từ | Auth + Onboarded | AppShell |
| `/app/vocabulary/word/:wordId` | Chi tiết 1 từ vựng | Auth + Onboarded | AppShell |
| `/app/review` | Phiên ôn tập từ đến hạn (SRS) | Auth + Onboarded | Focus Session *(ẩn sidebar)* |
| `/app/learn/:sessionId` | Phiên học từ mới + ôn kết hợp | Auth + Onboarded | Focus Session *(ẩn sidebar)* |
| `/app/practice` | Hub luyện 4 kỹ năng | Auth + Onboarded | AppShell |
| `/app/practice/reading/:id` | Bài luyện Reading | Auth + Onboarded | Focus Practice |
| `/app/practice/listening/:id` | Bài luyện Listening | Auth + Onboarded | Focus Practice |
| `/app/practice/writing/:id` | Bài luyện Writing | Auth + Onboarded | Focus Practice |
| `/app/practice/speaking` | Speaking AI Assistant (Coming soon) | Auth + Onboarded | AppShell |
| `/app/ranking` | Bảng xếp hạng XP & Streak | Auth + Onboarded | AppShell |
| `/app/challenge` | Lobby hub Thách đấu | Auth + Onboarded | AppShell |
| `/app/challenge/room/:code` | Phòng chờ Custom Room | Auth + Onboarded | Focus Challenge |
| `/app/challenge/match/:id` | Gameplay & Kết quả/Review trận | Auth + Onboarded | Focus Challenge |
| `/app/settings` | Cài đặt *(redirect `/app/settings/profile`)* | Auth + Onboarded | AppShell |
| `/app/settings/:tab` | `profile`, `goal`, `appearance`, `notifications`, `privacy`, `study`, `quote` | Auth + Onboarded | AppShell |
| `*` | 404 Not Found | Public | Minimal Centered |

---

## 6. Đặc tả Chi tiết Từng Trang

### 6.1. Landing / About us (`/`)

- **Header:** Logo `Self-Studying` • Nav (`Tính năng`, `Lộ trình`, `IELTS`, `TOEIC`, `Về chúng tôi`) • `Đăng nhập` • CTA `Bắt đầu miễn phí`.
- **Hero:** Split 2 cột — trái: badge *"Học ngắn mỗi ngày • 5–15 phút"*, headline lớn *"Chinh phục từ vựng IELTS & TOEIC theo cách dễ nhớ nhất"*, mô tả ngắn, CTA chính `Học miễn phí ngay` (`/register`), CTA phụ `Khám phá lộ trình` (scroll `#roadmap`); phải: mockup Dashboard thu nhỏ tương tác nhẹ (gắn tag tinh tế `"Dữ liệu minh họa"`).
- **Social proof strip:** 4 chỉ số (số bộ từ, chủ đề, phút học gợi ý, chế độ ôn) — gắn rõ nhãn `"Minh họa MVP"`.
- **Pain points (4 card):** Học trước quên sau • Không biết học gì • Thiếu thời gian • Từ vựng rời rạc.
- **Feature showcase (bento grid 5 card):** Smart Vocabulary (SRS) • IELTS/TOEIC Paths • 4 Skills Practice • Daily Goal & Streak • Challenge Arena.
- **How it works (5 bước ngang):** Chọn mục tiêu → Kiểm tra đầu vào → Học từ theo chủ đề → Ôn tập đúng thời điểm → Luyện kỹ năng.
- **Roadmap minh họa:** `Beginner → Foundation → Intermediate → Upper-intermediate → Advanced` (có note rõ: *lộ trình tham khảo, không tự động quy đổi band/điểm thi*).
- **FAQ Accordion & Testimonials** (gắn nhãn `"Minh họa"` nếu demo): giải đáp thời lượng học, thiết bị, tài khoản, nội dung, trạng thái AI.
- **Footer:** About, Contact, Terms, Privacy, Social links, © 2026 Self-Studying.

### 6.2. Login / Register (`/login`, `/register`, `/forgot-password`)

```text
+---------------------------+---------------------------+
|  [Illustration Panel]     |  [Self-Studying Logo]     |
|  "Mỗi ngày một bước tiến" |  Welcome back             |
|  • Quote truyền cảm hứng  |  [G Continue with Google] |
|  • Mini streak card mẫu   |  -------- or --------     |
|  (ẩn/thu gọn trên mobile) |  Email [________________] |
|                           |  Pass  [___________ (eye)]|
|                           |  [x] Remember  Forgot?    |
|                           |  [       Sign in        ] |
|                           |  Chưa có TK? Đăng ký      |
+---------------------------+---------------------------+
```

- **Login:** Logo, `"Welcome back"`, `Continue with Google`, divider `"or"`, email, password (có nút show/hide), remember me, forgot password, `Sign in`, link sang `/register`.
- **Register:** Full name, email, password (indicator độ mạnh), confirm password, checkbox đồng ý Terms/Privacy, `Create account`, nút Google sign-up, link sang `/login`.
- **Validation:** Zod realtime khi blur/submit; lỗi rõ ràng bằng tiếng Việt; loading spinner trên nút submit; disable khi đang request.
- **Forgot password:** Nhập email → hiển thị trạng thái đã gửi hướng dẫn (chống lộ email tồn tại).

### 6.3. Onboarding (`/onboarding`)

4 bước gọn, có thanh tiến độ ở trên, nút `Quay lại` / `Tiếp tục`:
1. **Mục tiêu học:** `IELTS` / `TOEIC` / `General English` (+ target score tùy chọn).
2. **Trình độ tự đánh giá:** `Beginner` / `Elementary` / `Intermediate` / `Upper-intermediate` / `Advanced`.
3. **Cam kết mỗi ngày:** Chọn `10` / `20` / `30` từ/ngày và `5` / `10` / `15` / `30` phút/ngày.
4. **Ngày thi dự kiến (không bắt buộc):** Date picker hoặc `"Chưa xác định"` → nhấn `Bắt đầu học` → vào `/app/dashboard`.

### 6.4. Dashboard (`/app/dashboard`)

Mục tiêu: trả lời trong **3 giây** — hôm nay nên học gì, tiến bộ ra sao, hành động kế tiếp là gì.

**Wireframe Desktop (12-col grid):**
```text
+-------------------------------------------------------------------+
| Welcome header: "Good evening, Alex!" + ngày + quote + bell notif |
+--------------------------+-------------------+--------------------+
| Daily Goal (col 5)       | Streak (col 4)    | XP & Level (col 3) |
| 18 / 25 words • 72%      | 🔥 7-day streak   | 1,280 XP • Level 6 |
| [Progress bar]           | Best: 14 days     | "Word Explorer"    |
| [CTA: Tiếp tục học]      | Lịch tuần M-S     | Bar → Level 7      |
+--------------------------+-------------------+--------------------+
| Recommended Next Step Banner: "Review 12 words due today" [Ôn ngay]|
+--------------------------------------+----------------------------+
| Learning Analytics (col 8)           | Skill Progress (col 4)     |
| Recharts Bar/Area (7d | 30d | 90d)   | Reading   42% [====----]   |
| 96 learned • 74 reviewed this week   | Listening 35% [===-----]   |
|                                      | Writing   18% [==------]   |
|                                      | Speaking  [Coming soon]    |
+--------------------------------------+----------------------------+
| Activity Heatmap 12 tháng (GitHub-style SVG, col 12)              |
| Ghi chú: Chỉ tính "active learning day" hợp lệ (không tính F5)    |
+--------------------------------------+----------------------------+
| Quick Actions (col 5)                | Recent Activity (col 7)    |
| [Học từ mới] [Ôn tập] [Reading]      | Các buổi học gần đây,      |
| [Listening]  [Thách đấu]             | kết quả, thời lượng, XP    |
+--------------------------------------+----------------------------+
```

- **Mock data mẫu (§14.1 đề án):** `Good evening, Alex! Ready for a 10-minute session?` • `18 / 25 words • 72%` • `7-day streak • Best: 14 days` • `1,280 XP • Level 6 – Word Explorer` • `96 words learned • 74 words reviewed` • `Reading 42% • Listening 35% • Writing 18% • Speaking Coming soon` • `Review 12 words due today`.
- **Heatmap:** 5 mức màu từ `--heatmap-0` đến `--heatmap-4`. Tooltip hiển thị ngày, số phút học, số từ mới/ôn. Rõ ràng tách riêng khái niệm `active learning day` và `visit count`.

### 6.5. Kho Từ vựng (`/app/vocabulary` & `/:courseId`)

- **Tabs chính:** `IELTS` • `TOEIC` • `General English` • `Skill-based` • `Từ đã lưu`.
- **Thanh lọc:** Search headword/nghĩa, Exam (`IELTS`/`TOEIC`/`General`), Level, Topic, Skill tags (một từ gắn nhiều skill tag linh hoạt), Trạng thái (`NEW`/`LEARNING`/`REVIEW`/`MASTERED`/`DIFFICULT`), Độ khó.
- **Course Card mẫu (§14.2):**
  - *IELTS Foundation Vocabulary* — Core academic and everyday vocabulary (`36 / 120 words`)
  - *IELTS Advanced Collocations* — Topic-based collocations and paraphrases (`12 / 80 words`)
  - *TOEIC Office Essentials* — Workplace vocabulary for common TOEIC contexts (`58 / 150 words`)
  - *TOEIC Listening Vocabulary* — Common expressions and listening cues (`21 / 90 words`)
  - Mỗi card có: badge Exam + Level, progress bar, số từ, thời lượng ước tính, nút `Continue`.
- **Chi tiết Course (`/app/vocabulary/:courseId`):** Header tổng quan + danh sách Topic (accordion/list) + bảng từ trong topic + CTA `Bắt đầu phiên học (10 mới + 8 ôn)`.

### 6.6. Chi tiết Từ vựng (`/app/vocabulary/word/:wordId`)

Hiển thị đầy đủ theo mẫu `sustainable` (§5.3 đề án):
- **Headword & IPA:** `sustainable` *(adjective)* • `/səˈsteɪ.nə.bəl/` • nút `Play audio` (tốc độ `0.75x`/`1x`/`1.25x`).
- **Status badge** hiện tại + nút thao tác nhanh: `Mark as learned`, `Save`, `Difficult`, `Add note`, `Practice now`.
- **Meaning (VI):** bền vững; có thể duy trì lâu dài.
- **Definition (EN):** Able to continue over a long period without harming resources.
- **Collocations:** `sustainable development`, `sustainable growth` (chip tương tác).
- **Word family:** `sustain (v)`, `sustainability (n)`, `sustainably (adv)`.
- **Synonyms / Antonyms** & **Exam context:** `IELTS – Environment / Urbanisation`.
- **Example:** *"Cities need sustainable transport systems to reduce emissions."* (+ audio nếu có).
- **Common mistakes** + **Personal note** textarea (autosave).
- **Quick check mini quiz:** 1 câu điền từ/chọn nghĩa để active recall ngay.

### 6.7. Phiên Học từ mới & Ôn tập (`/app/learn/:sessionId`, `/app/review`)

**Focus Session Layout** (ẩn sidebar, topbar tối giản: nút `X` thoát có confirm, progress bar `4 / 18`, bộ đếm thời gian, toggle audio autoplay).

**Cấu trúc 1 phiên học (§5.1):**
1. Màn hình intro tóm tắt: `10 từ mới + 8 từ ôn tập` • `~8–12 phút` • nút `Bắt đầu`.
2. **Học từ mới:** Xem thẻ từ đầy đủ (nghe audio, nghĩa, collocation, ví dụ).
3. **Active Recall (6 chế độ ôn hỗ trợ ở `/app/review`):**
   - `Flashcard` (flip mặt trước/sau bằng `Space`)
   - `Multiple Choice` (4 đáp án)
   - `Type the Answer` (gõ chính xác từ theo audio/nghĩa)
   - `Matching` (nối cặp từ – nghĩa)
   - `Fill in the Blank` (hoàn thành câu ngữ cảnh)
   - `Listening Recognition` (nghe audio chọn đúng từ)
4. **Đánh giá SRS sau mỗi thẻ:** `Again (1)` • `Hard (2)` • `Good (3)` • `Easy (4)` — hiển thị interval dự kiến bên dưới mỗi nút.
5. **Session Summary:** Số từ đúng, độ chính xác %, thời gian, XP nhận được (ví dụ `+10 session`, `+16 review`), trạng thái streak hôm nay, danh sách từ cần ôn lại, nút `Về Dashboard` / `Ôn tiếp`.

### 6.8. Học tập / Practice (`/app/practice/*`)

- **Hub `/app/practice`:** 4 card lớn (Reading, Listening, Writing, Speaking · Coming soon) kèm progress %, bộ lọc theo IELTS/TOEIC, level, chủ đề, thời lượng.
- **Reading (`/app/practice/reading/:id`):** Split pane desktop (trái: passage có font size toggle; phải: câu hỏi + timer + bảng đánh dấu câu đã làm). Trên mobile: tab `Passage` / `Questions`. Submit → màn hình giải thích đáp án, highlight evidence & danh sách từ vựng hay trong bài.
- **Listening (`/app/practice/listening/:id`):** Audio player custom (play/pause, seek, speed `0.75x–1.5x`, giới hạn số lần nghe tùy chế độ), **Transcript bị khóa trước khi nộp**, câu hỏi bên dưới. Sau khi nộp → mở transcript + review đáp án + từ khóa.
- **Writing (`/app/practice/writing/:id`):** Prompt Task 1/Task 2 (IELTS) hoặc Email/Response (TOEIC) + editor văn bản sạch + bộ đếm từ (`word count` realtime + mục tiêu) + timer + checklist tiêu chí + **Self-assessment rubric drawer** gắn nhãn rõ `"Demo / Tự đánh giá"` (không hiển thị điểm AI giả).
- **Speaking (`/app/practice/speaking`):** Card giới thiệu **AI Speaking Assistant** sắp ra mắt, chọn topic/part để xem preview câu hỏi, vùng microphone **disabled có chủ đích** kèm nhãn `"Coming soon"`. Copy: *"Speaking AI Assistant is on the way. Practice tools will be available soon."*

### 6.9. Xếp hạng / Ranking (`/app/ranking`)

- **Board switch:** `XP Leaderboard` vs `Streak Leaderboard` (tách riêng 2 chỉ số, không trộn lẫn).
- **Period tabs:** `Weekly` • `Monthly` • `All-time`. Scope filter: `Global` *(Friends/Classroom để phase sau, disabled badge Soon)*.
- **Top 3 Podium:** Thiết kế bậc hạng 2–1–3 nổi bật với avatar + frame thành tích + badge + XP/Streak.
- **Danh sách Top 50:** Rank, avatar, display name, level, XP, streak, badge chính. **Ẩn hoàn toàn email & thông tin cá nhân.**
- **Sticky "Your Rank" bar** ở đáy màn hình kể cả khi user nằm ngoài Top 50.
- **Empty state:** *"Your name will appear here after your first eligible learning activity."*
- **Banner minh họa:** Nếu đang ở chế độ MSW mock data, hiển thị tag nhỏ `"Dữ liệu demo"`.

### 6.10. Thách đấu / Challenge Arena (`/app/challenge/*`)

> Nếu chưa kết nối backend WebSocket thật, hiển thị banner `"Demo / Prototype — đang chạy dữ liệu mô phỏng"`.

- **2 chế độ gameplay:**
  - `Correct Dictation` — nghe audio/nhìn prompt và gõ chính xác từ/cụm từ.
  - `Listening Challenge` — nghe audio chọn/nhập đáp án (từ, cụm, câu ngắn).
- **2 hình thức vào trận:**
  - `Random Match` — ghép ngẫu nhiên 1v1 hoặc multiplayer 2–4 người theo level/điểm gần nhau.
  - `Custom Room` — tạo phòng với `room_code`, host chỉnh mode, số vòng, level, timer/câu (`10/15/20/30s`), số người tối đa 4; nút Copy code/link mời.
- **Ma trận độ khó (§6.1 đề án):**

| Thông số | Easy | Medium | Hard |
|---|---|---|---|
| Độ dài nội dung | Từ đơn / cụm ngắn | Cụm từ / câu ngắn | Câu dài / đoạn ngắn |
| Thời gian / câu | 20–30 giây | 15–20 giây | 10–15 giây |
| Điểm cơ bản | 100 | 150 | 200 |
| Bonus tốc độ (server tính) | Tối đa 20 | Tối đa 30 | Tối đa 40 |
| Số câu / trận | 8–10 | 10–12 | 12–15 |

- **Luồng màn hình:** Chọn mode → Random/Custom → Lobby (avatar, Ready badge, Host badge, room code, settings, Start) → Countdown `3–2–1` → Màn hình câu hỏi (Timer Ring đồng bộ server, audio player, input/options, scoreboard thu gọn bên cạnh) → Reveal đáp án (server mới gửi sau khi hết giờ/tất cả trả lời) → Match Result (podium trận, accuracy, avg time, nút `Rematch` & `Review từ sai` để thêm vào danh sách ôn).
- **Lịch sử trận** nằm ở tab bên dưới tại `/app/challenge`.

### 6.11. Cài đặt / Settings (`/app/settings/:tab`)

7 tab dọc (desktop) / scroll ngang (mobile):
1. **Profile:** Avatar (Google photo hoặc chọn từ thư viện mặc định), Display Name, Bio, Email *(read-only nếu Google)*, ngôn ngữ UI (`vi`/`en`).
2. **Learning Goal:** Từ/ngày, phút/ngày, buổi/tuần, kỳ thi mục tiêu, điểm mục tiêu, ngày thi dự kiến.
3. **Appearance:** Light / Dark / System, 6 Accent Palettes, 3 Preset nền dashboard, Density (`Comfortable`/`Compact`), nút `Reset to default`.
4. **Notifications:** Nhắc học theo giờ, email/push, nhắc ôn từ đến hạn, thông báo thách đấu.
5. **Privacy:** Hiện/ẩn trên bảng xếp hạng (`opt-out`), hiển thị streak, quản lý phiên đăng nhập, `Tải dữ liệu cá nhân`, `Xóa tài khoản` (confirm dialog).
6. **Study Preferences:** Audio autoplay, tốc độ audio mặc định, số lần nghe, ngôn ngữ giải thích (`vi`/`en`/`both`), chế độ focus.
7. **Personal Quote:** Câu quote riêng hiển thị trên dashboard + thư viện quote gợi ý.

### 6.12. Microcopy chuẩn (§14.3 đề án)

| Tình huống | Microcopy |
|---|---|
| Empty dashboard | *Your learning journey starts here. Complete your first 5-minute session!* |
| Goal completed | *Nice work! You reached today's goal. Keep the momentum going.* |
| Review reminder | *A few words are ready for review. Take 5 minutes to refresh your memory.* |
| Speaking placeholder | *Speaking AI Assistant is on the way. Practice tools will be available soon.* |
| No ranking | *Your name will appear here after your first eligible learning activity.* |

---

## 7. Frontend Data Contracts & Mock Data

### 7.1. TypeScript Interfaces (`src/types/entities.ts`)

Phải khớp 1-1 với response DTO & Prisma schema ở `BACKEND_WEBSITE.md`.

```ts
export type AuthProvider = 'EMAIL' | 'GOOGLE';
export type UserRole = 'USER' | 'MODERATOR' | 'CONTENT_EDITOR' | 'ADMIN';
export type ExamType = 'IELTS' | 'TOEIC' | 'GENERAL';
export type LevelType = 'BEGINNER' | 'FOUNDATION' | 'INTERMEDIATE' | 'UPPER_INTERMEDIATE' | 'ADVANCED';
export type VocabStatus = 'NEW' | 'LEARNING' | 'REVIEW' | 'MASTERED' | 'DIFFICULT';
export type SrsRating = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';
export type SkillTag = 'READING' | 'LISTENING' | 'WRITING' | 'SPEAKING' | 'VOCABULARY';
export type ChallengeMode = 'CORRECT_DICTATION' | 'LISTENING_CHALLENGE';
export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD';
export type RoomStatus = 'WAITING' | 'COUNTDOWN' | 'IN_PROGRESS' | 'FINISHED';
export type PracticeType = 'READING' | 'LISTENING' | 'WRITING';

export interface User {
  id: string;
  provider: AuthProvider;
  email: string;            // KHÔNG bao giờ hiển thị trên leaderboard
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
  createdAt: string;
  onboarded: boolean;
}

export interface UserProfile {
  userId: string;
  bio: string | null;
  quote: string | null;
  targetExam: ExamType;
  targetScore: string | null;
  currentLevel: LevelType;
  timezone: string;         // IANA, vd "Asia/Ho_Chi_Minh"
  xp: number;
  level: number;
  levelTitle: string;       // vd "Word Explorer"
}

export interface LearningGoal {
  userId: string;
  wordsPerDay: number;
  minutesPerDay: number;
  weeklySessions: number;
  targetDate: string | null;
}

export interface UserSettings {
  userId: string;
  theme: 'light' | 'dark' | 'system';
  accent: 'teal' | 'navy' | 'emerald' | 'indigo' | 'amber' | 'rose';
  bgPreset: 'warm' | 'slate' | 'clean';
  density: 'comfortable' | 'compact';
  locale: 'vi' | 'en';
  reminderTime: string | null; // "HH:mm"
  audioAutoplay: boolean;
  audioSpeed: number;          // 0.75 | 1 | 1.25 | 1.5
  maxReplays: number | null;
  explainLang: 'vi' | 'en' | 'both';
  showOnRanking: boolean;
  showStreak: boolean;
}

export interface VocabularyItem {
  id: string;
  courseId: string;
  topicId: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  definitionEn: string;
  collocations: string[];
  wordFamily: Array<{ word: string; pos: string }>;
  synonyms: string[];
  antonyms: string[];
  examples: Array<{ en: string; vi: string; audioUrl?: string }>;
  examContext: string | null;
  commonMistake: string | null;
  audioUrl: string | null;
  level: LevelType;
  examTags: ExamType[];
  skillTags: SkillTag[];
}

export interface UserVocabulary {
  vocabularyId: string;
  status: VocabStatus;
  confidence: number;          // 0..100
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
  correctCount: number;
  wrongCount: number;
  isSaved: boolean;
  note: string | null;
}

export interface StudySession {
  id: string;
  type: 'LEARN_NEW' | 'REVIEW' | 'MIXED';
  startedAt: string;
  completedAt: string | null;
  durationSeconds: number;
  itemsReviewed: number;
  correctCount: number;
  accuracy: number;            // 0..100
  xpEarned: number;
}

export interface DailyActivity {
  date: string;                // YYYY-MM-DD (theo user timezone)
  visitCount: number;          // tách riêng khỏi active learning day
  learningMinutes: number;
  completedSessions: number;
  learnedWords: number;
  reviewedWords: number;
  isActiveLearningDay: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  level: number;
  xp: number;
  streak: number;
  activeDays: number;
  frameBadge: string | null;
  isCurrentUser?: boolean;
}

export interface ChallengeRoom {
  id: string;
  roomCode: string;
  hostId: string;
  mode: ChallengeMode;
  difficulty: DifficultyLevel;
  maxPlayers: number;          // max 4
  questionCount: number;
  timeLimitSeconds: number;    // 10 | 15 | 20 | 30
  status: RoomStatus;
  players: Array<{
    userId: string;
    displayName: string;
    avatarUrl: string | null;
    level: number;
    isReady: boolean;
    isHost: boolean;
  }>;
}

/** Question gửi xuống CLIENT — TUYỆT ĐỐI KHÔNG chứa answer / acceptedAnswers trước khi reveal */
export interface ClientChallengeQuestion {
  questionId: string;
  mode: ChallengeMode;
  exam: ExamType;
  level: LevelType;
  topic: string;
  promptType: 'audio' | 'text' | 'image';
  promptAsset: string | null;
  promptText: string | null;
  options?: string[];          // chỉ có khi multiple choice
  hint: string | null;
  timeLimitSeconds: number;
  basePoints: number;
  serverStartedAt: string;     // ISO timestamp để client render countdown chính xác
}

export interface ChallengeMatch {
  id: string;
  roomId: string | null;
  mode: ChallengeMode;
  difficulty: DifficultyLevel;
  startedAt: string;
  endedAt: string | null;
  isFlagged: boolean;
  players: Array<{
    userId: string;
    displayName: string;
    avatarUrl: string | null;
    score: number;
    correctCount: number;
    avgResponseMs: number;
    xpEarned: number;
    rank: number;
  }>;
}
```

### 7.2. Yêu cầu Mock Data cho MSW (§8.1 đề án)

- **Users:** 12–20 mock users cho Ranking tự nhiên (đánh dấu demo).
- **Courses & Vocabulary:** 3 course IELTS + 3 course TOEIC (+ 1 General mẫu); mỗi course 3–5 topic; mỗi topic 10–20 từ đầy đủ IPA/nghĩa/collocation/ví dụ.
- **Dashboard activity:** 30–90 ngày hoạt động giả lập (mảng `DailyActivity` phủ cả 12 tháng cho heatmap).
- **Practice:** 10 bài Reading, 10 bài Listening, 5 prompt Writing; Speaking là placeholder.
- **Challenge:** ≥ 30 câu hỏi cho mỗi mode (`CORRECT_DICTATION`, `LISTENING_CHALLENGE`), phân bổ đều `EASY`/`MEDIUM`/`HARD`.

---

## 8. State, API & Socket Conventions

### 8.1. Environment Variables (`self-study/.env.example`)

```env
VITE_API_URL=http://localhost:3000/api/v1
VITE_WS_URL=http://localhost:3000
VITE_USE_MOCKS=true
VITE_GOOGLE_CLIENT_ID=
```

### 8.2. TanStack Query Keys (`src/lib/api/queryKeys.ts`)

```ts
export const queryKeys = {
  me: ['me'] as const,
  settings: ['settings'] as const,
  dashboard: {
    summary: ['dashboard', 'summary'] as const,
    analytics: (range: '7d' | '30d' | '90d') => ['dashboard', 'analytics', range] as const,
    heatmap: (year: number) => ['dashboard', 'heatmap', year] as const,
  },
  courses: (filters?: Record<string, unknown>) => ['courses', filters ?? {}] as const,
  course: (courseId: string) => ['courses', courseId] as const,
  word: (wordId: string) => ['words', wordId] as const,
  reviewDue: ['review', 'due'] as const,
  practice: {
    list: (type?: string, filters?: Record<string, unknown>) => ['practice', type, filters ?? {}] as const,
    detail: (id: string) => ['practice', 'detail', id] as const,
  },
  ranking: (board: 'xp' | 'streak', period: 'weekly' | 'monthly' | 'all') =>
    ['ranking', board, period] as const,
  challengeHistory: ['challenge', 'history'] as const,
};
```

### 8.3. API Client Pattern (`src/lib/api/client.ts`)

- Access token lưu **in-memory** trong `useAuthStore` (không lưu `localStorage` để giảm rủi ro XSS); refresh token do backend set trong `httpOnly` cookie (`credentials: 'include'`).
- Khi gặp `401`, client tự gọi `POST /api/v1/auth/refresh` một lần duy nhất (queue các request song song); nếu thất bại → clear auth store và điều hướng về `/login`.
- Mọi response parse qua envelope chuẩn `{ data, meta? }` và lỗi `{ error: { code, message, details? } }`.

### 8.4. Socket.IO Events tiêu thụ (namespace `/challenge`)

Phải khớp 100% với [BACKEND_WEBSITE.md](./BACKEND_WEBSITE.md):
- **Emit (Client → Server):** `queue:join`, `queue:leave`, `room:create`, `room:join`, `room:update`, `room:ready`, `room:start`, `answer:submit`, `rematch:request`
- **Listen (Server → Client):** `match:found`, `room:state`, `match:countdown`, `question:show`, `answer:ack`, `question:reveal`, `match:scoreboard`, `match:end`, `challenge:error`

---

## 9. Coding Conventions

- **Đặt tên:** Components & Pages = `PascalCase.tsx` • Hooks = `useCamelCase.ts` • Stores = `useXxxStore.ts` • Utils/Types = `camelCase.ts`.
- **Component hygiene:** Page component chỉ ghép nối feature + fetch data; business logic UI nằm trong `features/*`. Không hardcode màu hex trong JSX/CSS component — luôn dùng token (`var(--color-accent)` hoặc Tailwind theme mapping).
- **i18n-ready:** Text hiển thị UI gom vào `lib/i18n/vi.ts` và `en.ts` thay vì rải rác trong JSX để dễ chuyển đổi ngôn ngữ trong Settings.
- **Audio UX:** Tạo component `AudioPlayer` dùng chung, tự hủy phát khi đổi màn hình, handle lỗi audio bị thiếu/mạng yếu bằng thông báo thân thiện.
- **Lệnh kiểm tra chuẩn:**
  ```bash
  npm run dev      # Dev server (HMR)
  npm run build    # TypeScript check (tsc -b) + Vite production build
  npm run lint     # ESLint
  npm run test     # (sau khi cài) Vitest unit/component tests
  ```

---

## 10. Lộ trình Triển khai Frontend & Tiêu chí Nghiệm thu MVP

### Phase 1 — UI Foundation
- [ ] Cài Tailwind v4, React Router v7, Radix/shadcn, lucide-react, Recharts, TanStack Query, Zustand, RHF + Zod, Framer Motion, MSW.
- [ ] Thiết lập `tokens.css` (Light/Dark + 6 accent palettes + typography Plus Jakarta Sans/Inter tiếng Việt).
- [ ] Hoàn thiện `PublicHeader/Footer`, `AppShell`, collapsible `Sidebar`, `MobileBottomNav`.
- [ ] Xây Landing page (`/`) + Login/Register/Forgot Password + Onboarding 4 bước.

### Phase 2 — Learning MVP
- [ ] Khởi tạo MSW handlers + mock JSON seed theo §7.2.
- [ ] Dashboard hoàn chỉnh (Daily goal, Streak, XP/Level, Recharts analytics 7d/30d/90d, SVG heatmap 12 tháng, Skill progress, Quick actions, Recent activity).
- [ ] Vocabulary library + Course detail + Word detail (mẫu `sustainable`).
- [ ] Learning session & Review flow (Flashcard flip + 5 chế độ quiz + SRS `AGAIN`/`HARD`/`GOOD`/`EASY` + summary).

### Phase 3 — Practice UI
- [ ] Hub `/app/practice` + Reading workspace (split pane, timer, submit review).
- [ ] Listening workspace (audio player, transcript locked before submit).
- [ ] Writing editor (word count, timer, checklist, self-rubric `"Demo"`).
- [ ] Speaking placeholder **Coming soon** (không có nút giả ghi âm/chấm điểm).

### Phase 4 — Gamification
- [ ] Ranking (`/app/ranking`): podium Top 3, Top 50, tách board XP vs Streak, sticky user rank, avatar frames.
- [ ] Settings 7 tab (đặc biệt Appearance đổi theme/accent/bgPreset/density + Personal Quote cập nhật live).

### Phase 5 — Challenge Arena
- [ ] UI Mode select, Random/Custom Room lobby, Countdown, Question screen với Timer Ring, Result & Review.
- [ ] Tích hợp `socket.io-client` namespace `/challenge` (trước khi nối server thật, gắn nhãn `"Demo / Prototype"`).

### Phase 6 — Real Data & AI (Frontend)
- [ ] Chuyển `VITE_USE_MOCKS=false`, nối `self-study-api` + Google OAuth thật.
- [ ] UI AI Writing feedback (kèm rubric & disclaimer rõ ràng); thiết kế Speaking sau khi có chính sách dữ liệu giọng nói.

### Tiêu chí nghiệm thu MVP (§12 đề án)
- [ ] Landing page responsive, CTA dẫn đúng Login/Register, số liệu demo gắn nhãn `"minh họa"`.
- [ ] Login/Register có validation, loading, error state; Google OAuth rõ trạng thái thật/mô phỏng.
- [ ] Dashboard hiển thị nhất quán goal, streak, XP, chart, heatmap, skill progress, recent activity.
- [ ] Mở course → xem danh sách từ → xem chi tiết từ → hoàn thành 1 phiên học mẫu end-to-end.
- [ ] Review flow đánh dấu `AGAIN`/`HARD`/`GOOD`/`EASY` và cập nhật tiến độ.
- [ ] Reading/Listening/Writing có UI demo; Speaking là Coming soon không có nút giả vờ hoạt động.
- [ ] Ranking có Top 50 mock users, avatar, badge, tabs, vị trí current user và ẩn email.
- [ ] Challenge demo trọn luồng từ chọn mode → kết quả (ghi rõ Demo/Prototype nếu chưa realtime).
- [ ] Settings đổi theme/accent/goal/quote cập nhật UI ngay lập tức.
- [ ] Đủ trạng thái empty/loading/error/offline, responsive desktop–tablet–mobile, keyboard focus và WCAG AA contrast.
- [ ] Toàn bộ mock data tách riêng khỏi component qua MSW/data layer.
