# BACKEND_WEBSITE.md — Self-Studying API

> **Mục đích file:** Memory context chính thức cho agents/developers khi thiết kế, code và vận hành phần **Backend** của nền tảng học từ vựng tiếng Anh **Self-Studying**.
>
> - **Sản phẩm:** Self-Studying — *"Learn a little. Improve every day."*
> - **Nguồn đặc tả:** `self-study/.agents/document.docx` (Đề án ý tưởng v1.0, 31/12/2026)
> - **Vị trí dự kiến:** `/Users/dxanoynomus/Desktop/SelfStudy_English/self-study-api/` *(chưa khởi tạo)*
> - **Cập nhật lần cuối:** 2026-12-31
> - **Trạng thái hiện tại:** **Implemented & Verified (MVP Full-Stack)** — NestJS 12 ESM + Prisma 6 + PostgreSQL 16 + Vitest + Socket.IO `/challenge` đã build, pass 10/10 unit tests, seed và smoke-test thành công.
> - **Ghi chú điều chỉnh thực tế so với kiến trúc ban đầu:**
>   - **NestJS 12 ESM + Vitest 5** (thay vì CommonJS + Jest); mọi relative import dùng đuôi `.js`.
>   - **Prisma pinned v6** (`prisma@6`, `@prisma/client@6`) kèm `directUrl = env("DIRECT_URL")` tương thích Supabase Pooler (`6543`) + Direct (`5432`).
>   - **Không dùng Redis / BullMQ / S3 / Docker ở MVP:** thay bằng `@nestjs/throttler` (rate-limit in-memory), `@nestjs/schedule` (cron rollover/snapshot/cleanup), SQL aggregation cho Leaderboard, in-memory Maps trong `ChallengeService` cho phòng & queue, và Web Speech API trên client.
>   - **Challenge Bot (`LexiBot`):** ghép tự động sau 8s khi không có đối thủ hoặc bắt đầu phòng solo; `isSolo=true` và **không cộng XP**.
>   - **Deploy recommendation:** Vercel (Frontend) + Supabase (PostgreSQL) + Render/Railway/Fly (NestJS API chạy liên tục cho Socket.IO & cron); đã thêm `GET /api/v1/health`, `trust proxy`, comma-separated `FRONTEND_URL` CORS và env `COOKIE_SECURE`/`COOKIE_SAMESITE`.
> - **Cross-reference:** Xem giao diện, routes, TypeScript client types và MSW mock contracts tại [FRONTEND_WEBSITE.md](./FRONTEND_WEBSITE.md). Mọi tên entity, enum (`NEW`, `LEARNING`, `REVIEW`, `MASTERED`, `DIFFICULT`, `Role`, `ContentStatus`, ...) và Socket.IO event (`queue:join`, `question:show`, `answer:submit`, ...) phải **giữ giống hệt** giữa hai file.

---

## TL;DR cho Agents

1. **Stack backend:** **Node.js 22 + NestJS + TypeScript**, **PostgreSQL 16 + Prisma ORM**, **Redis** (rate-limit, matchmaking queue, leaderboard sorted sets, ephemeral room state), **Socket.IO** (`/challenge` namespace), **BullMQ** (cron jobs), **S3-compatible Storage** (MinIO local / Supabase Storage prod).
2. **API surface:** REST base path `/api/v1`, tài liệu OpenAPI/Swagger tại `/api/docs`. Auth = Google OAuth 2.0/OIDC + Email/Password (`argon2`), JWT access token `15m` + `httpOnly` refresh token cookie rotation.
3. **Server là nguồn sự thật (Source of Truth):** Timer trận Thách đấu, chấm điểm, speed bonus, SRS scheduling, XP cap, streak theo user timezone — **tuyệt đối không tin dữ liệu thời gian hay điểm số từ client**.
4. **Chống lộ đáp án & chống gian lận:** `question:show` **KHÔNG BAO GIỜ** trả `answer` hay `acceptedAnswers`; chỉ trả khi phát `question:reveal`. Mọi XP ghi qua `XpLedger` (idempotent + daily cap). Không cộng XP cho trận solo hoặc trận bị flag.
5. **Trung thực & bản quyền:** `ContentAsset` bắt buộc lưu `source`, `license`, `editorId`. Writing AI feedback (Phase 6) phải kèm disclaimer; Speaking hoãn cho tới khi chốt chính sách lưu trữ dữ liệu giọng nói.

---

## 1. Kiến trúc Hệ thống

### 1.1. Sơ đồ kiến trúc tổng quan

```mermaid
flowchart LR
    Client["Frontend SPA (Vite + React 19)"]
    API["NestJS API Gateway (/api/v1 + OpenAPI)"]
    WS["Socket.IO Gateway (/challenge)"]

    subgraph Modules["Domain Modules"]
        Auth["AuthModule"]
        Users["UsersModule"]
        Vocab["VocabularyModule"]
        Learn["LearningModule (SRS)"]
        Practice["PracticeModule"]
        Gami["GamificationModule (XP/Streak)"]
        Rank["LeaderboardModule"]
        Chall["ChallengeModule"]
        Admin["AdminCmsModule"]
        AI["AiModule (Phase 6)"]
    end

    PG[("PostgreSQL 16 (Prisma)")]
    Redis[("Redis 7 (Cache / ZSET / Queue)")]
    Queue["BullMQ Workers"]
    S3[("S3 Storage (Audio / Avatars)")]

    Client -->|"HTTPS REST + Cookies"| API
    Client <-->|"WebSocket"| WS
    API --> Modules
    WS --> Chall
    Modules --> PG
    Modules --> Redis
    Modules --> S3
    Modules --> Queue
    Queue --> PG
    Queue --> Redis
```

### 1.2. Cấu trúc thư mục `self-study-api/`

```text
self-study-api/
├── prisma/
│   ├── schema.prisma            # Nguồn chân lý DB schema
│   ├── migrations/
│   └── seed.ts                  # Seed theo §8.1 đề án
├── src/
│   ├── main.ts                  # Bootstrap NestJS, Helmet, CORS, Swagger, ValidationPipe
│   ├── app.module.ts
│   ├── config/                  # Typed env validation (Zod/Joi)
│   ├── common/
│   │   ├── decorators/          # @CurrentUser(), @Roles(), @Public()
│   │   ├── filters/             # HttpExceptionFilter (chuẩn error envelope)
│   │   ├── guards/              # JwtAuthGuard, RolesGuard, CustomThrottlerGuard
│   │   ├── interceptors/        # ResponseEnvelopeInterceptor, LoggingInterceptor
│   │   └── utils/               # text normalization, timezone date helper, crypto
│   ├── prisma/                  # PrismaService, PrismaModule
│   ├── redis/                   # RedisService, RedisModule
│   ├── storage/                 # S3StorageService (presigned URLs, upload)
│   ├── jobs/                    # BullMQ processors (streak, leaderboard, reminders, cleanup)
│   └── modules/
│       ├── auth/                # Email/pass, Google OAuth, refresh rotation, verify email
│       ├── users/               # Me, profile, learning goal, settings, onboarding, export/delete
│       ├── vocabulary/          # Courses, topics, vocabulary items, search/filter
│       ├── learning/            # Study sessions, SRS SM-2 scheduler, review queue
│       ├── practice/            # Reading, Listening, Writing attempts
│       ├── gamification/        # XpLedger, Streak engine, Badges, Dashboard analytics/heatmap
│       ├── leaderboard/         # Redis ZSET + LeaderboardSnapshot queries
│       ├── challenge/           # Rooms, Matchmaking, Socket.IO Gateway, Scoring, Anti-cheat
│       ├── admin-cms/           # CRUD + CSV/JSON bulk import + workflow DRAFT→PUBLISHED
│       └── ai/                  # (Phase 6 placeholder) Writing rubric feedback
├── test/
│   ├── unit/
│   └── e2e/                     # supertest + testcontainers (postgres + redis)
├── docker-compose.yml           # postgres:16, redis:7, minio
├── .env.example
└── package.json
```

---

## 2. Tech Stack & Biến Môi Trường

### 2.1. Tech Stack

| Lớp | Công nghệ | Ghi chú |
|---|---|---|
| Runtime | **Node.js 22 LTS** | Native fetch, performance ổn định |
| Framework | **NestJS 11 + TypeScript** | Modular, DI rõ ràng, hỗ trợ REST + WebSocket |
| Database | **PostgreSQL 16** | Quan hệ chặt chẽ, JSONB linh hoạt cho examples/settings |
| ORM | **Prisma** | Migration & type-safe query |
| Cache / Realtime state | **Redis 7** | Rate-limit, leaderboard ZSET, matchmaking queue, room state |
| Jobs / Cron | **BullMQ** | Rollover streak theo timezone, leaderboard snapshots, nhắc học |
| Realtime | **Socket.IO** (`@nestjs/websockets`) | Adapter Redis khi scale ngang |
| Auth & Crypto | **argon2** + **@nestjs/jwt** + **passport-google-oauth20** | JWT access 15m + refresh cookie rotation |
| Validation | **class-validator** + **class-transformer** (hoặc Zod pipe) | Whitelist & strip unknown props |
| Storage | **S3-compatible** (MinIO dev / Supabase Storage prod) | Audio, avatar, image assets |
| Docs | **@nestjs/swagger** | OpenAPI UI tại `/api/docs` |
| Testing | **Jest + Supertest + Testcontainers** | Unit + integration + e2e |

### 2.2. Environment Variables (`self-study-api/.env.example`)

```env
NODE_ENV=development
PORT=3000
API_PREFIX=api/v1
CORS_ORIGIN=http://localhost:5173
APP_TIMEZONE_DEFAULT=Asia/Ho_Chi_Minh

DATABASE_URL=postgresql://postgres:postgres@localhost:5432/selfstudy?schema=SelftStudying
REDIS_URL=redis://localhost:6379

JWT_ACCESS_SECRET=change-me-access-secret-min-32-chars
JWT_ACCESS_TTL=15m
JWT_REFRESH_SECRET=change-me-refresh-secret-min-32-chars
JWT_REFRESH_TTL_DAYS=30
COOKIE_DOMAIN=localhost
COOKIE_SECURE=false

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=http://localhost:3000/api/v1/auth/google/callback

S3_ENDPOINT=http://localhost:9000
S3_REGION=us-east-1
S3_BUCKET=selfstudy-assets
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_PUBLIC_BASE_URL=http://localhost:9000/selfstudy-assets

SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM="Self-Studying <no-reply@selfstudying.local>"
```

---

## 3. Data Model (PostgreSQL + Prisma)

### 3.1. Sơ đồ quan hệ cốt lõi (ER Diagram)

```mermaid
erDiagram
    User ||--|| UserProfile : has
    User ||--|| LearningGoal : sets
    User ||--|| UserSettings : configures
    User ||--|| Streak : tracks
    User ||--o{ RefreshToken : owns
    User ||--o{ UserVocabulary : learns
    User ||--o{ StudySession : completes
    User ||--o{ DailyActivity : logs
    User ||--o{ XpLedger : earns
    User ||--o{ UserBadge : unlocks
    User ||--o{ PracticeAttempt : submits
    User ||--o{ MatchPlayer : plays

    Course ||--o{ Topic : contains
    Topic ||--o{ VocabularyItem : groups
    VocabularyItem ||--o{ UserVocabulary : tracked_by
    VocabularyItem ||--o{ ReviewLog : reviewed_in

    StudySession ||--o{ ReviewLog : includes
    Badge ||--o{ UserBadge : awarded_as
    PracticeItem ||--o{ PracticeAttempt : attempted_in
    ChallengeRoom ||--o| ChallengeMatch : spawns
    ChallengeMatch ||--o{ MatchPlayer : has
    ChallengeMatch ||--o{ MatchAnswer : records
    Question ||--o{ MatchAnswer : answered_in
```

### 3.2. Prisma Schema (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ── ENUMS (khớp 1-1 với FRONTEND_WEBSITE.md) ─────────────────────────

enum AuthProvider {
  EMAIL
  GOOGLE
}

enum Role {
  USER
  MODERATOR
  CONTENT_EDITOR
  ADMIN
}

enum ContentStatus {
  DRAFT
  REVIEW
  PUBLISHED
  ARCHIVED
}

enum ExamType {
  IELTS
  TOEIC
  GENERAL
}

enum LevelType {
  BEGINNER
  FOUNDATION
  INTERMEDIATE
  UPPER_INTERMEDIATE
  ADVANCED
}

enum VocabStatus {
  NEW
  LEARNING
  REVIEW
  MASTERED
  DIFFICULT
}

enum SrsRating {
  AGAIN
  HARD
  GOOD
  EASY
}

enum SessionType {
  LEARN_NEW
  REVIEW
  MIXED
}

enum PracticeType {
  READING
  LISTENING
  WRITING
}

enum ChallengeMode {
  CORRECT_DICTATION
  LISTENING_CHALLENGE
}

enum DifficultyLevel {
  EASY
  MEDIUM
  HARD
}

enum RoomStatus {
  WAITING
  COUNTDOWN
  IN_PROGRESS
  FINISHED
}

enum LeaderboardPeriod {
  WEEKLY
  MONTHLY
  ALL_TIME
}

enum LeaderboardBoard {
  XP
  STREAK
}

enum XpSourceType {
  STUDY_SESSION
  REVIEW_CORRECT
  PRACTICE_READING
  PRACTICE_LISTENING
  PRACTICE_WRITING
  CHALLENGE_WIN
  DAILY_GOAL
  ADMIN_ADJUST
}

// ── USERS & AUTH ─────────────────────────────────────────────────────

model User {
  id              String        @id @default(cuid())
  provider        AuthProvider  @default(EMAIL)
  providerId      String?
  email           String        @unique
  emailVerifiedAt DateTime?
  passwordHash    String?       // null nếu chỉ đăng nhập Google
  displayName     String
  avatarUrl       String?
  role            Role          @default(USER)
  onboarded       Boolean       @default(false)
  deletedAt       DateTime?     // soft delete cho GDPR/xóa tài khoản
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  profile          UserProfile?
  learningGoal     LearningGoal?
  settings         UserSettings?
  streak           Streak?
  refreshTokens    RefreshToken[]
  userVocabularies UserVocabulary[]
  studySessions    StudySession[]
  reviewLogs       ReviewLog[]
  dailyActivities  DailyActivity[]
  xpLedger         XpLedger[]
  badges           UserBadge[]
  practiceAttempts PracticeAttempt[]
  matchPlayers     MatchPlayer[]
  matchAnswers     MatchAnswer[]
  auditLogs        AuditLog[]

  @@unique([provider, providerId])
  @@index([role])
}

model RefreshToken {
  id         String    @id @default(cuid())
  userId     String
  tokenHash  String    @unique
  familyId   String    // phát hiện reuse token đã rotate
  userAgent  String?
  ipAddress  String?
  expiresAt  DateTime
  revokedAt  DateTime?
  createdAt  DateTime  @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([familyId])
}

model UserProfile {
  userId       String    @id
  bio          String?
  quote        String?
  targetExam   ExamType  @default(IELTS)
  targetScore  String?
  currentLevel LevelType @default(BEGINNER)
  timezone     String    @default("Asia/Ho_Chi_Minh")
  totalXp      Int       @default(0)
  level        Int       @default(1)
  updatedAt    DateTime  @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model LearningGoal {
  userId         String    @id
  wordsPerDay    Int       @default(20)
  minutesPerDay  Int       @default(15)
  weeklySessions Int       @default(5)
  targetDate     DateTime?
  updatedAt      DateTime  @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model UserSettings {
  userId        String   @id
  theme         String   @default("system")   // light | dark | system
  accent        String   @default("teal")     // teal | navy | emerald | indigo | amber | rose
  bgPreset      String   @default("warm")     // warm | slate | clean
  density       String   @default("comfortable")
  locale        String   @default("vi")
  reminderTime  String?                       // "HH:mm"
  audioAutoplay Boolean  @default(true)
  audioSpeed    Float    @default(1.0)
  maxReplays    Int?
  explainLang   String   @default("vi")
  showOnRanking Boolean  @default(true)       // opt-out khỏi public ranking
  showStreak    Boolean  @default(true)
  updatedAt     DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

// ── CONTENT & VOCABULARY ─────────────────────────────────────────────

model Course {
  id          String        @id @default(cuid())
  slug        String        @unique
  title       String
  description String
  exam        ExamType
  level       LevelType
  estMinutes  Int           @default(120)
  status      ContentStatus @default(DRAFT)
  orderIndex  Int           @default(0)
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt

  topics Topic[]

  @@index([exam, level, status])
}

model Topic {
  id         String        @id @default(cuid())
  courseId   String
  slug       String
  title      String
  orderIndex Int           @default(0)
  status     ContentStatus @default(DRAFT)

  course Course           @relation(fields: [courseId], references: [id], onDelete: Cascade)
  items  VocabularyItem[]

  @@unique([courseId, slug])
}

model VocabularyItem {
  id            String        @id @default(cuid())
  topicId       String
  word          String
  ipa           String
  partOfSpeech  String
  meaningVi     String
  definitionEn  String
  collocations  String[]
  wordFamily    Json          // [{ word, pos }]
  synonyms      String[]
  antonyms      String[]
  examples      Json          // [{ en, vi, audioUrl? }]
  examContext   String?
  commonMistake String?
  audioAssetId  String?
  level         LevelType
  examTags      ExamType[]
  skillTags     String[]      // READING | LISTENING | WRITING | SPEAKING | VOCABULARY
  status        ContentStatus @default(DRAFT)
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt

  topic            Topic            @relation(fields: [topicId], references: [id], onDelete: Cascade)
  audioAsset       ContentAsset?    @relation(fields: [audioAssetId], references: [id])
  userVocabularies UserVocabulary[]
  reviewLogs       ReviewLog[]

  @@index([topicId, status])
  @@index([word])
}

model ContentAsset {
  id         String   @id @default(cuid())
  kind       String   // audio | image | passage
  storageKey String   @unique
  url        String
  mimeType   String
  sizeBytes  Int
  source     String   // Nguồn tạo/mua bắt buộc lưu
  license    String   // License hợp lệ (vd "owned-internal", "CC-BY-4.0")
  editorId   String?
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  vocabularyItems VocabularyItem[]
  questions       Question[]
}

// ── LEARNING & SRS ───────────────────────────────────────────────────

model UserVocabulary {
  userId             String
  vocabularyId       String
  status             VocabStatus @default(NEW)
  confidence         Int         @default(0)     // 0..100
  easeFactor         Float       @default(2.5)   // SM-2
  intervalDays       Int         @default(0)
  repetitions        Int         @default(0)
  consecutiveCorrect Int         @default(0)
  lastReviewedAt     DateTime?
  nextReviewAt       DateTime?
  correctCount       Int         @default(0)
  wrongCount         Int         @default(0)
  isSaved            Boolean     @default(false)
  note               String?
  updatedAt          DateTime    @updatedAt

  user       User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  vocabulary VocabularyItem @relation(fields: [vocabularyId], references: [id], onDelete: Cascade)

  @@id([userId, vocabularyId])
  @@index([userId, nextReviewAt])
  @@index([userId, status])
}

model StudySession {
  id              String      @id @default(cuid())
  userId          String
  courseId        String?
  type            SessionType @default(MIXED)
  plannedCount    Int
  itemsReviewed   Int         @default(0)
  correctCount    Int         @default(0)
  accuracy        Float       @default(0)
  durationSeconds Int         @default(0)
  xpEarned        Int         @default(0)
  startedAt       DateTime    @default(now())
  completedAt     DateTime?

  user       User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  reviewLogs ReviewLog[]

  @@index([userId, startedAt])
}

model ReviewLog {
  id           String    @id @default(cuid())
  userId       String
  vocabularyId String
  sessionId    String?
  mode         String    // flashcard | mcq | type | matching | fill_blank | listening
  rating       SrsRating
  isCorrect    Boolean
  responseMs   Int?
  prevInterval Int
  nextInterval Int
  reviewedAt   DateTime  @default(now())

  user       User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  vocabulary VocabularyItem @relation(fields: [vocabularyId], references: [id], onDelete: Cascade)
  session    StudySession?  @relation(fields: [sessionId], references: [id], onDelete: SetNull)

  @@index([userId, reviewedAt])
}

// ── GAMIFICATION & ANALYTICS ─────────────────────────────────────────

model DailyActivity {
  userId              String
  date                DateTime @db.Date // YYYY-MM-DD theo user timezone
  visitCount          Int      @default(0)
  learningMinutes     Int      @default(0)
  completedSessions   Int      @default(0)
  learnedWords        Int      @default(0)
  reviewedWords       Int      @default(0)
  xpEarned            Int      @default(0)
  isActiveLearningDay Boolean  @default(false)
  updatedAt           DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([userId, date])
  @@index([date])
}

model XpLedger {
  id             String       @id @default(cuid())
  userId         String
  sourceType     XpSourceType
  sourceId       String?
  amount         Int
  idempotencyKey String       @unique
  note           String?
  createdAt      DateTime     @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, createdAt])
}

model Streak {
  userId          String    @id
  currentStreak   Int       @default(0)
  bestStreak      Int       @default(0)
  lastActiveDate  DateTime? @db.Date
  freezeAvailable Int       @default(0) // mở rộng Phase sau
  updatedAt       DateTime  @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model Badge {
  id          String   @id @default(cuid())
  key         String   @unique // newcomer | consistent_learner | vocabulary_explorer | challenge_champion
  name        String
  description String
  frameStyle  String?
  createdAt   DateTime @default(now())

  users UserBadge[]
}

model UserBadge {
  userId     String
  badgeId    String
  unlockedAt DateTime @default(now())

  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  badge Badge @relation(fields: [badgeId], references: [id], onDelete: Cascade)

  @@id([userId, badgeId])
}

model LeaderboardSnapshot {
  id         String            @id @default(cuid())
  board      LeaderboardBoard
  period     LeaderboardPeriod
  periodKey  String            // vd "2026-W53", "2026-12", "all"
  userId     String
  score      Int               // XP hoặc streak tương ứng board
  activeDays Int               @default(0)
  reachedAt  DateTime
  rank       Int
  snapshotAt DateTime          @default(now())

  @@unique([board, period, periodKey, userId])
  @@index([board, period, periodKey, rank])
}

// ── PRACTICE (READING / LISTENING / WRITING) ─────────────────────────

model PracticeItem {
  id               String        @id @default(cuid())
  type             PracticeType
  exam             ExamType
  level            LevelType
  topic            String
  title            String
  durationMinutes  Int
  contentJson      Json          // passage/audioUrl/transcript/writing prompt
  questionsJson    Json          // danh sách câu hỏi + đáp án (server giữ kín khi làm bài)
  status           ContentStatus @default(DRAFT)
  createdAt        DateTime      @default(now())
  updatedAt        DateTime      @updatedAt

  attempts PracticeAttempt[]

  @@index([type, exam, level, status])
}

model PracticeAttempt {
  id              String    @id @default(cuid())
  userId          String
  practiceItemId  String
  answersJson     Json
  writingText     String?
  wordCount       Int?
  score           Float?    // objective score (null với Writing nếu chưa có AI)
  maxScore        Float?
  durationSeconds Int
  xpEarned        Int       @default(0)
  startedAt       DateTime  @default(now())
  submittedAt     DateTime?

  user         User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  practiceItem PracticeItem @relation(fields: [practiceItemId], references: [id], onDelete: Cascade)

  @@index([userId, submittedAt])
}

// ── CHALLENGE ARENA ──────────────────────────────────────────────────

model Question {
  id               String          @id @default(cuid())
  code             String          @unique // vd "DICT-IELTS-0001"
  mode             ChallengeMode
  difficulty       DifficultyLevel
  exam             ExamType
  level            LevelType
  topic            String
  promptType       String          // audio | text | image
  assetId          String?
  promptText       String?
  optionsJson      Json?           // chỉ dùng khi multiple choice
  answer           String
  acceptedAnswers  String[]
  hint             String?
  timeLimitSeconds Int             @default(20)
  basePoints       Int             @default(100)
  tags             String[]
  explanation      String
  status           ContentStatus   @default(DRAFT)
  createdAt        DateTime        @default(now())
  updatedAt        DateTime        @updatedAt

  asset   ContentAsset? @relation(fields: [assetId], references: [id])
  answers MatchAnswer[]

  @@index([mode, difficulty, status])
}

model ChallengeRoom {
  id               String          @id @default(cuid())
  roomCode         String          @unique // 6 ký tự uppercase
  hostId           String
  mode             ChallengeMode
  difficulty       DifficultyLevel
  maxPlayers       Int             @default(4)
  questionCount    Int             @default(10)
  timeLimitSeconds Int             @default(20)
  status           RoomStatus      @default(WAITING)
  createdAt        DateTime        @default(now())
  expiresAt        DateTime

  match ChallengeMatch?
}

model ChallengeMatch {
  id          String          @id @default(cuid())
  roomId      String?         @unique
  mode        ChallengeMode
  difficulty  DifficultyLevel
  questionIds String[]
  isSolo      Boolean         @default(false)
  isFlagged   Boolean         @default(false)
  flagReason  String?
  startedAt   DateTime        @default(now())
  endedAt     DateTime?

  room    ChallengeRoom? @relation(fields: [roomId], references: [id], onDelete: SetNull)
  players MatchPlayer[]
  answers MatchAnswer[]
}

model MatchPlayer {
  matchId       String
  userId        String
  score         Int     @default(0)
  correctCount  Int     @default(0)
  avgResponseMs Int     @default(0)
  rank          Int     @default(0)
  xpEarned      Int     @default(0)

  match ChallengeMatch @relation(fields: [matchId], references: [id], onDelete: Cascade)
  user  User           @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([matchId, userId])
  @@index([userId])
}

model MatchAnswer {
  id            String   @id @default(cuid())
  matchId       String
  userId        String
  questionId    String
  submittedText String
  isCorrect     Boolean
  responseMs    Int      // Server đo (serverNow - questionShownAt)
  pointsAwarded Int      @default(0)
  submittedAt   DateTime @default(now())

  match    ChallengeMatch @relation(fields: [matchId], references: [id], onDelete: Cascade)
  user     User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  question Question       @relation(fields: [questionId], references: [id])

  @@unique([matchId, userId, questionId])
}

// ── AUDIT LOG ────────────────────────────────────────────────────────

model AuditLog {
  id         String   @id @default(cuid())
  actorId    String?
  action     String   // vd "xp.flagged", "content.published", "user.role_changed"
  targetType String
  targetId   String?
  metadata   Json?
  ipAddress  String?
  createdAt  DateTime @default(now())

  actor User? @relation(fields: [actorId], references: [id], onDelete: SetNull)

  @@index([action, createdAt])
}
```

---

## 4. REST API Catalogue (`/api/v1`)

### 4.1. Envelope & Quy ước chung

- **Success:** `{ "data": <payload>, "meta"?: { "page", "limit", "total", "totalPages" } }`
- **Error:** `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details"?: [...], "requestId": "..." } }`
- **Pagination:** `?page=1&limit=20` (max `limit=100`).
- **Validation:** `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
- **Auth legend:** `Public` • `Auth` (JWT Bearer) • `Admin/Editor/Mod` (JWT + `@Roles(...)`).

### 4.2. Auth Module (`/auth`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Đăng ký email/password (`argon2`), gửi email xác thực |
| `POST` | `/auth/login` | Public | Đăng nhập, trả `accessToken` + set cookie `refreshToken` |
| `GET` | `/auth/google` | Public | Redirect sang Google OAuth 2.0 (scope tối thiểu: `openid email profile`) |
| `GET` | `/auth/google/callback` | Public | Xác minh OIDC, upsert user, redirect frontend `/auth/callback` |
| `POST` | `/auth/refresh` | Cookie | Rotate refresh token family, cấp `accessToken` mới |
| `POST` | `/auth/logout` | Auth | Revoke refresh token hiện tại & clear cookie |
| `POST` | `/auth/forgot-password` | Public | Gửi link reset mật khẩu (trả 200 kể cả email không tồn tại) |
| `POST` | `/auth/reset-password` | Public | Đặt lại mật khẩu bằng token một lần |
| `POST` | `/auth/verify-email` | Public | Xác minh email bằng token |

### 4.3. Users & Settings (`/users/me`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `GET` | `/users/me` | Auth | Lấy User + Profile + Goal + Settings + Streak tóm tắt |
| `PATCH` | `/users/me/profile` | Auth | Cập nhật displayName, avatarUrl, bio, quote, timezone |
| `PATCH` | `/users/me/goal` | Auth | Cập nhật LearningGoal (từ/ngày, phút/ngày, targetDate) |
| `PATCH` | `/users/me/settings` | Auth | Cập nhật theme, accent, bgPreset, density, audio, privacy |
| `POST` | `/users/me/onboarding` | Auth | Lưu mục tiêu/trình độ/cam kết lần đầu & set `onboarded=true` |
| `GET` | `/users/me/export` | Auth | Xuất JSON dữ liệu cá nhân & lịch sử học |
| `DELETE` | `/users/me` | Auth | Soft-delete + revoke toàn bộ session + lên lịch xóa PII |

### 4.4. Vocabulary & Courses (`/courses`, `/words`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `GET` | `/courses` | Auth | Danh sách course (filter: `exam`, `level`, `status=PUBLISHED`) kèm progress của user |
| `GET` | `/courses/:courseId` | Auth | Chi tiết course + danh sách topic + tiến độ từng topic |
| `GET` | `/words` | Auth | Tìm kiếm/lọc từ (`q`, `exam`, `level`, `topicId`, `skill`, `status`, `saved`) |
| `GET` | `/words/:wordId` | Auth | Chi tiết 1 từ vựng + trạng thái `UserVocabulary` của user |
| `PATCH` | `/words/:wordId/state` | Auth | Toggle `isSaved`, đánh dấu `DIFFICULT`, `note`, hoặc `markLearned` |

### 4.5. Learning & Review (`/sessions`, `/review`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `POST` | `/sessions` | Auth | Tạo phiên học (`courseId?`, `type`, `newCount`, `reviewCount`) |
| `POST` | `/sessions/:id/answer` | Auth | Nộp câu trả lời trong phiên (cập nhật SRS + ghi `ReviewLog`) |
| `POST` | `/sessions/:id/complete` | Auth | Kết thúc phiên, tính accuracy/XP/streak/daily activity |
| `GET` | `/review/due` | Auth | Lấy hàng đợi từ đến hạn ôn (`nextReviewAt <= now` + ưu tiên `DIFFICULT`) |
| `POST` | `/review/:wordId` | Auth | Đánh giá nhanh 1 từ với `rating: AGAIN|HARD|GOOD|EASY` |

### 4.6. Dashboard & Analytics (`/dashboard`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `GET` | `/dashboard/summary` | Auth | Welcome, dailyGoal progress, streak, XP/level, skillProgress, dueCount, recentActivity |
| `GET` | `/dashboard/analytics?range=7d\|30d\|90d` | Auth | Series `learnedWords`, `reviewedWords`, `learningMinutes` |
| `GET` | `/dashboard/heatmap?year=2026` | Auth | Mảng 365/366 ngày `{ date, isActiveLearningDay, level, learningMinutes, visitCount }` |
| `POST` | `/dashboard/visit` | Auth | Ghi nhận `visitCount++` (KHÔNG set `isActiveLearningDay` hay streak) |

### 4.7. Practice (`/practice`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `GET` | `/practice` | Auth | Danh sách bài luyện (filter: `type`, `exam`, `level`, `topic`) |
| `GET` | `/practice/:id` | Auth | Chi tiết bài (**strip đáp án & khóa transcript Listening** trước khi submit) |
| `POST` | `/practice/:id/submit` | Auth | Nộp Reading/Listening → chấm tự động, mở đáp án/transcript, cộng XP |
| `POST` | `/practice/writing/:id/submit` | Auth | Nộp Writing (tính `wordCount`, kiểm tra hợp lệ, cộng +15 XP; không trả điểm AI giả) |

### 4.8. Leaderboard (`/leaderboard`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `GET` | `/leaderboard?period=weekly\|monthly\|all&board=xp\|streak` | Auth | Top 50 + thông tin `me` (rank kể cả ngoài Top 50); ẩn email & user `showOnRanking=false` |

### 4.9. Challenge REST (`/challenge`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `POST` | `/challenge/rooms` | Auth | Tạo Custom Room (sinh `roomCode` 6 ký tự) |
| `POST` | `/challenge/rooms/:code/join` | Auth | Tham gia phòng theo code |
| `POST` | `/challenge/rooms/:code/leave` | Auth | Rời phòng (nếu host rời → chuyển host hoặc đóng phòng) |
| `GET` | `/challenge/matches` | Auth | Lịch sử trận của user |
| `GET` | `/challenge/matches/:id` | Auth | Chi tiết trận + danh sách câu sai để review/thêm vào ô ôn tập |

### 4.10. Admin CMS (`/admin`)

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `POST/PATCH/DELETE` | `/admin/courses`, `/admin/topics`, `/admin/words`, `/admin/questions`, `/admin/practice` | `ADMIN` / `CONTENT_EDITOR` | CRUD nội dung học thuật |
| `POST` | `/admin/import/vocabulary` | `ADMIN` / `CONTENT_EDITOR` | Import CSV/JSON theo template; validate duplicate, thiếu field, thiếu audio |
| `POST` | `/admin/content/:entity/:id/transition` | `ADMIN` / `CONTENT_EDITOR` | Chuyển trạng thái `DRAFT → REVIEW → PUBLISHED → ARCHIVED` |
| `POST` | `/admin/assets/presign` | `ADMIN` / `CONTENT_EDITOR` | Tạo presigned upload URL + bắt buộc gửi `source` & `license` |
| `GET` | `/admin/audit-logs` | `ADMIN` / `MODERATOR` | Xem log hành động quản trị & flag bất thường |

---

## 5. Realtime Specification (Socket.IO `/challenge`)

### 5.1. Xác thực & Trạng thái phòng

- Client handshake gửi `auth: { token: accessToken }`. Gateway verify JWT trước khi cho join.
- State tạm thời của phòng, countdown, câu hiện tại và `questionShownAt` lưu trên **Redis** để chịu restart/scale ngang.
- Tối đa **4 người chơi/phòng**.

### 5.2. Danh sách Events (khớp 100% với `FRONTEND_WEBSITE.md`)

**Client → Server:**
| Event | Payload | Hành vi Server |
|---|---|---|
| `queue:join` | `{ mode, difficulty }` | Đẩy user vào hàng đợi Redis matchmaking theo band level/XP gần nhau |
| `queue:leave` | `{}` | Rời hàng đợi |
| `room:create` | `{ mode, difficulty, questionCount, timeLimitSeconds, maxPlayers }` | Tạo `ChallengeRoom` + join socket room |
| `room:join` | `{ roomCode }` | Kiểm tra tồn tại, chưa full, `status === WAITING` |
| `room:update` | `{ roomCode, settings }` | Chỉ host được đổi cấu hình khi đang `WAITING` |
| `room:ready` | `{ roomCode, isReady }` | Cập nhật ready state và broadcast `room:state` |
| `room:start` | `{ roomCode }` | Chỉ host; yêu cầu ≥ 2 người sẵn sàng (solo không tính XP) |
| `answer:submit` | `{ matchId, questionId, answer }` | Kiểm tra hạn giờ server, chặn submit lặp, ghi `MatchAnswer`, tính điểm |
| `rematch:request` | `{ matchId }` | Đề xuất đấu lại cùng phòng |

**Server → Client:**
| Event | Payload | Lưu ý bảo mật |
|---|---|---|
| `match:found` | `{ matchId, roomCode, players }` | Emit khi matchmaking ghép đủ người |
| `room:state` | `ChallengeRoom` | Đồng bộ avatar, ready, settings |
| `match:countdown` | `{ seconds: 3 \| 2 \| 1 }` | Đồng bộ từ server |
| `question:show` | `ClientChallengeQuestion` | **TUYỆT ĐỐI KHÔNG** chứa `answer` hay `acceptedAnswers` |
| `answer:ack` | `{ questionId, receivedAt }` | Xác nhận đã ghi nhận (không lộ đúng/sai nếu chưa reveal) |
| `question:reveal` | `{ questionId, answer, explanation, playerResults }` | Chỉ phát sau khi hết timer hoặc tất cả player đã submit |
| `match:scoreboard` | `{ rankings: [...] }` | Cập nhật điểm tạm sau mỗi câu |
| `match:end` | `ChallengeMatch` | Lưu DB, cộng XP (nếu hợp lệ), trả bảng xếp hạng + summary |
| `challenge:error` | `{ code, message }` | Lỗi nghiệp vụ trong socket |

### 5.3. Server-Authoritative Timer

1. Khi emit `question:show`, server lưu `questionShownAt = Date.now()` và đặt timer `timeLimitSeconds * 1000 + 500ms` (grace nhỏ cho network jitter).
2. Khi nhận `answer:submit`, server tính `responseMs = Date.now() - questionShownAt`. Nếu vượt quá `timeLimitSeconds * 1000 + 500`, đánh dấu quá giờ (`isCorrect = false, pointsAwarded = 0`).

---

## 6. Business Rules (Core Logic)

### 6.1. Thuật toán SRS (Biến thể SM-2)

Trạng thái `UserVocabulary.status`: `NEW` → `LEARNING` → `REVIEW` → `MASTERED` (hoặc `DIFFICULT` do user đánh dấu ưu tiên).

- **`AGAIN`:** `repetitions = 0`, `consecutiveCorrect = 0`, `intervalDays = 0` (ôn lại sau 10 phút), `easeFactor = max(1.3, ef - 0.2)`, `status = LEARNING`.
- **`HARD`:** `intervalDays = max(1, round(prevInterval * 1.2))` (nếu mới = 1), `easeFactor = max(1.3, ef - 0.15)`, `status = LEARNING`.
- **`GOOD`:**
  - lần 1 (`rep = 0`): `intervalDays = 1`
  - lần 2 (`rep = 1`): `intervalDays = 6`
  - lần ≥ 3: `intervalDays = round(prevInterval * easeFactor)`
  - `repetitions++`, `consecutiveCorrect++`, `status = REVIEW`.
- **`EASY`:** `intervalDays = max(4, round(prevInterval * easeFactor * 1.3))`, `easeFactor += 0.15`, `repetitions++`, `consecutiveCorrect++`.
- **Tiêu chí `MASTERED`:** `intervalDays >= 21 && consecutiveCorrect >= 3`.
- **Lưu ý `DIFFICULT`:** Nếu user tự đánh dấu `DIFFICULT`, từ luôn được đẩy lên đầu hàng đợi `GET /review/due` nhưng vẫn giữ lịch ôn bên dưới.

### 6.2. Hệ thống XP & Daily Cap (§10.1 đề án)

| Nguồn (`XpSourceType`) | XP | Điều kiện / Chống spam |
|---|---|---|
| `STUDY_SESSION` | `+10` | Hoàn thành tối thiểu số item cấu hình của phiên |
| `REVIEW_CORRECT` | `+2 / item` | Tối đa 60 item tính XP/ngày; không cộng lặp trong cùng phiên |
| `PRACTICE_READING` / `PRACTICE_LISTENING` | `+10` đến `+25` | Tùy độ dài & nộp hợp lệ (thời gian làm > ngưỡng tối thiểu) |
| `PRACTICE_WRITING` | `+15` | Đạt word count tối thiểu hợp lệ; không phụ thuộc điểm AI |
| `CHALLENGE_WIN` | `+10 bonus` | Chỉ khi thắng trận **≥ 2 người**, `!isSolo`, `!isFlagged` |
| `DAILY_GOAL` | `+5` | 1 lần/ngày theo user timezone (`idempotencyKey = "daily_goal:{userId}:{date}"`) |

- **Daily XP Cap:** Mặc định `300 XP/ngày` (vẫn ghi nhận học tập/streak nhưng ngừng cộng thêm XP vào leaderboard để chống cày bot).
- Mọi giao dịch XP phải ghi qua `XpLedger` trong transaction Prisma với `idempotencyKey` unique và cập nhật `UserProfile.totalXp` + `level`.
- Công thức Level gợi ý: `level = floor(sqrt(totalXp / 50)) + 1` (ví dụ `1,280 XP` ≈ Level 6 — `"Word Explorer"`).

### 6.3. Streak & Active Learning Day (§10.2 đề án)

- **Active learning day (`isActiveLearningDay = true`)** chỉ bật khi user có **ít nhất 1 hoạt động học hợp lệ trong ngày** (theo `UserProfile.timezone`): hoàn thành 1 `StudySession` tối thiểu, hoặc ≥ 5 phút học, hoặc nộp 1 bài Practice hợp lệ.
- **KHÔNG** tính chỉ đăng nhập hay refresh dashboard (`POST /dashboard/visit` chỉ tăng `visitCount`).
- Khi đạt active learning day:
  - Nếu `lastActiveDate === yesterday` → `currentStreak++`.
  - Nếu `lastActiveDate === today` → giữ nguyên.
  - Ngược lại → `currentStreak = 1`.
  - Cập nhật `bestStreak = max(bestStreak, currentStreak)`.
- *Streak freeze:* 1 freeze miễn phí/tháng được thiết kế sẵn ở cột `Streak.freezeAvailable` (triển khai sau MVP).

### 6.4. Tính điểm Game Thách đấu (§6.1 & §6.3 đề án)

| Difficulty | Base Points | Max Speed Bonus | Time Limit | Câu / Trận |
|---|---|---|---|---|
| `EASY` | `100` | `20` | `20–30s` | `8–10` |
| `MEDIUM` | `150` | `30` | `15–20s` | `10–12` |
| `HARD` | `200` | `40` | `10–15s` | `12–15` |

- **Chuẩn hóa đáp án (`acceptedAnswers`):** `trim()`, gộp khoảng trắng thừa, `toLowerCase()`, chuẩn hóa dấu nháy thông minh (`’` → `'`). Không tự động dùng fuzzy edit-distance bỏ qua mọi lỗi chính tả.
- **Speed bonus:** Nếu đúng: `speedBonus = round(maxBonus * clamp(1 - responseMs / (timeLimitSeconds * 1000), 0, 1))`.
- Điểm trận chỉ là **điểm game**; XP tài khoản là phần thưởng tách riêng (`+10` bonus cho người thắng hợp lệ).

### 6.5. Leaderboard & Tie-breaker (§10.3 đề án)

- Tách riêng 2 bảng: `XP` và `STREAK`.
- Chu kỳ: `WEEKLY` (ISO week), `MONTHLY` (`YYYY-MM`), `ALL_TIME`.
- **Tie-breaker:** `score DESC` → `activeDays DESC` → `reachedAt ASC` (ai đạt mốc trước xếp trên).
- **Cơ chế lưu:** Ghi realtime vào **Redis Sorted Set** (encode tie-breaker trong composite score hoặc secondary lookup) và chốt định kỳ vào bảng `LeaderboardSnapshot` bằng BullMQ.
- Ẩn hoàn toàn email; loại user có `UserSettings.showOnRanking = false`.

---

## 7. Bảo mật, Quyền riêng tư & Chống gian lận

- **Password hashing:** `argon2id` với tham số khuyến nghị OWASP.
- **OAuth:** Google OAuth 2.0/OIDC, chỉ yêu cầu scope tối thiểu (`openid email profile`). Lưu `providerId` + `emailVerifiedAt`.
- **Tokens:** JWT access `15m`; refresh token random opaque hash lưu DB, gửi qua `httpOnly`, `SameSite=Lax`, `Secure` (prod) cookie, bật **refresh token family rotation** (nếu phát hiện token cũ bị tái sử dụng → revoke toàn bộ family).
- **HTTP Hardening:** `helmet`, strict `CORS_ORIGIN` allowlist, rate-limit toàn cục + siết chặt `/auth/*` (`5 req/min/IP`) và `answer:submit`.
- **Chống gian lận game & XP:**
  - Không bao giờ trả đáp án trước `question:reveal` (Challenge) hoặc trước `POST /practice/:id/submit` (Practice).
  - Server-side timer; chặn submit trùng bằng unique constraint `(matchId, userId, questionId)`.
  - Phát hiện bất thường (vd: trả lời đúng 100% < 400ms nhiều câu liên tiếp, farm trận giữa 2 tài khoản lặp lại) → đặt `isFlagged = true`, ghi `AuditLog`, không cộng XP.
- **Bản quyền nội dung:** Bắt buộc `source` và `license` trong `ContentAsset` trước khi publish (`DRAFT → PUBLISHED`).
- **Quyền riêng tư:** Hỗ trợ opt-out leaderboard, export dữ liệu cá nhân (`GET /users/me/export`), xóa tài khoản (`DELETE /users/me` — soft delete rồi job purge PII).

---

## 8. Background Jobs & Cron (BullMQ)

| Job / Queue | Lịch chạy | Nhiệm vụ |
|---|---|---|
| `streak-rollover` | Mỗi giờ (`0 * * * *`) | Tìm các user vừa qua nửa đêm theo `timezone`; reset `currentStreak` nếu hôm qua không phải active learning day. |
| `leaderboard-snapshot` | Mỗi 15 phút + chốt tuần/tháng | Đọc Redis ZSET và upsert vào `LeaderboardSnapshot` để truy vấn nhanh & lưu lịch sử. |
| `review-reminders` | Mỗi 15 phút | Quét user có `reminderTime` khớp giờ địa phương & có từ đến hạn → gửi email/push (tôn trọng opt-in). |
| `challenge-cleanup` | Mỗi 30 phút | Đóng `ChallengeRoom` quá hạn `expiresAt` và dọn key mồ côi trên Redis. |
| `account-purge` | Hằng ngày (`03:00`) | Xóa vĩnh viễn PII của tài khoản đã `deletedAt` quá 30 ngày (giữ record ẩn danh nếu cần thống kê). |

---

## 9. Seed Data, Testing & Local Dev

### 9.1. Kế hoạch Seed (`prisma/seed.ts` — §8.1 đề án)

- **12–20 mock users** với avatar mặc định & dữ liệu XP/streak khác nhau cho Leaderboard (đánh dấu email `@demo.selfstudying.local`).
- **3 course IELTS + 3 course TOEIC** (+ 1 General), mỗi course 3–5 topic, mỗi topic 10–20 từ đầy đủ thông tin.
- **30–90 ngày `DailyActivity`** cho user demo chính (`alex@demo.selfstudying.local`).
- **10 Reading, 10 Listening, 5 Writing** mẫu.
- **≥ 30 câu hỏi** cho mỗi mode (`CORRECT_DICTATION`, `LISTENING_CHALLENGE`), đủ 3 mức `EASY`/`MEDIUM`/`HARD`.
- 4 `Badge` hệ thống (`newcomer`, `consistent_learner`, `vocabulary_explorer`, `challenge_champion`).

### 9.2. Docker Compose (`docker-compose.yml`)

- `postgres`: `postgres:16-alpine` (port `5432`, volume persistent).
- `redis`: `redis:7-alpine` (port `6379`).
- `minio`: `minio/minio` (ports `9000` API / `9001` Console) + init container tạo bucket `selfstudy-assets`.

### 9.3. Chiến lược Testing

- **Unit tests (Jest):** SRS SM-2 state transitions (`AGAIN`/`HARD`/`GOOD`/`EASY`, `MASTERED`), XP cap & idempotency, streak rollover qua ranh giới timezone/DST, đáp án normalization & speed bonus.
- **E2E tests (Supertest + Testcontainers):** Auth flow + refresh rotation, full session learn→review→dashboard update, practice submit không lộ đáp án trước, ranking ẩn email & opt-out, Socket.IO challenge flow trọn vòng.

---

## 10. AI Service (Phase 6 — Tương lai)

- **AI Writing Assistant:** Queue job bất đồng bộ nhận `PracticeAttempt`, gọi LLM theo rubric cố định (IELTS Task Response / Coherence / Lexical / Grammar hoặc TOEIC tone/clarity). Lưu kèm disclaimer: *"Điểm và nhận xét AI chỉ mang tính tham khảo, không thay thế giám khảo chính thức."* Áp rate-limit & quota chi phí theo user/ngày.
- **AI Speaking Assistant:** **Hoãn có chủ đích** cho tới khi hoàn thiện chính sách bảo mật & lưu trữ dữ liệu giọng nói (consent, encryption at rest, retention TTL, xóa audio theo yêu cầu).

---

## 11. Lộ trình Triển khai Backend & KPIs

### Roadmap Checklist (Backend)
- [ ] **Phase 0:** Chốt OpenAPI contract & Prisma schema với frontend.
- [ ] **Phase 1:** Init `self-study-api/`, Docker Compose, Prisma migration, AuthModule (email/pass + Google OAuth + refresh rotation), UsersModule/Settings/Onboarding.
- [ ] **Phase 2:** VocabularyModule + seed data, LearningModule (SM-2 SRS + StudySession + ReviewLog), GamificationModule (XpLedger, Streak, DailyActivity, Dashboard/Heatmap).
- [ ] **Phase 3:** PracticeModule (Reading/Listening auto-grade, locked transcript, Writing submit).
- [ ] **Phase 4:** LeaderboardModule (Redis ZSET + BullMQ snapshots), Badges engine, AdminCmsModule (CRUD + CSV/JSON import + ContentAsset license).
- [ ] **Phase 5:** ChallengeModule (Rooms, Redis Matchmaking, Socket.IO Gateway `/challenge`, server-authoritative timer, scoring & anti-cheat).
- [ ] **Phase 6:** AiModule (Writing rubric feedback async + rate/cost limits), nạp dữ liệu học thuật thật đã kiểm duyệt, chuẩn bị privacy spec cho Speaking.

### KPIs cần đo lường (§13.2 đề án)

| KPI | Cách đo từ Backend |
|---|---|
| **Activation rate** | `%` User có `onboarded = true` & ít nhất 1 `StudySession` `completedAt != null`. |
| **D1 / D7 / D30 retention** | Cohort query dựa trên `DailyActivity.isActiveLearningDay = true` so với `User.createdAt`. |
| **Daily active learners** | `COUNT(DISTINCT userId)` trong `DailyActivity` có `isActiveLearningDay = true`. |
| **Words reviewed / learner** | `AVG(reviewedWords)` từ `DailyActivity` hoặc `COUNT(*)` trong `ReviewLog`. |
| **Goal completion rate** | `%` ngày có `learnedWords >= LearningGoal.wordsPerDay`. |
| **Practice completion** | Tỷ lệ `PracticeAttempt` có `submittedAt != null` / tổng số started. |
| **Challenge participation** | Số `ChallengeMatch` hợp lệ / user & tỷ lệ rematch qua `rematch:request`. |
| **Content quality** | Số ticket/flag lỗi nội dung, audio lỗi, câu hỏi bị flag qua `AuditLog`. |
