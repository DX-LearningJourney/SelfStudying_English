# Self-Studying — English Vocabulary Learning Platform (IELTS & TOEIC)

Nền tảng web học từ vựng tiếng Anh **Self-Studying** (*"Learn a little. Improve every day."*), gồm:
- **`self-study/`** — Frontend SPA (Vite 8 + React 19 + TypeScript + Tailwind CSS v4 + TanStack Query + Zustand + Recharts + Socket.IO client).
- **`self-study-api/`** — Backend API (Node.js + NestJS 12 ESM + TypeScript + PostgreSQL 16 + Prisma 6 + Socket.IO + Swagger).

---

## 1. Yêu cầu môi trường (Local)

- **Node.js** 22+ (khuyến nghị Node 24 LTS) & `npm`
- **PostgreSQL 16** (trên macOS dùng Homebrew: `postgresql@16`)
- Không bắt buộc Docker / Redis / SMTP ở bản local dev.

---

## 2. Thiết lập Database & Chạy Local

### Bước 1: Bật PostgreSQL & tạo database
```bash
brew services start postgresql@16
/opt/homebrew/opt/postgresql@16/bin/createdb selfstudy
```

### Bước 2: Chạy Backend (`self-study-api/`)
```bash
cd self-study-api
cp .env.example .env   # Chỉnh DATABASE_URL & DIRECT_URL nếu user Postgres khác
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev            # Chạy tại http://localhost:3000/api/v1
```
- **Swagger OpenAPI:** http://localhost:3000/api/docs
- **Health check:** http://localhost:3000/api/v1/health

### Bước 3: Chạy Frontend (`self-study/`)
Mở terminal thứ hai:
```bash
cd self-study
cp .env.example .env   # Mặc định dùng Vite proxy (/api -> localhost:3000)
npm install
npm run dev            # Chạy tại http://localhost:5173
```

---

## 3. Tài khoản Demo có sẵn

Sau khi chạy `npx prisma db seed`, có **16 tài khoản demo** (7 khóa học / 210 từ vựng, 25 bài Reading/Listening/Writing, 240 câu hỏi Thách đấu):

- **Email:** `alex@demo.selfstudying.local`
- **Mật khẩu:** `Demo@12345`
- Hoặc nhấn nút **"Dùng tài khoản demo (Alex • Lv.6)"** ngay tại trang `/login`.

> **Lưu ý về dữ liệu & tính năng MVP:**
> - Phát âm audio sử dụng **Web Speech API** (`en-US`) của trình duyệt (không phụ thuộc file audio bản quyền).
> - Reading & Listening chấm tự động (Listening khóa transcript cho tới khi nộp bài); Writing dùng checklist & rubric tự đánh giá gắn nhãn **Demo** (không có điểm AI giả).
> - Speaking hiển thị giao diện **Coming soon** có chủ đích (mic bị khóa, chưa ghi âm).
> - Google OAuth tự động vô hiệu hóa nếu chưa điền `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.

---

## 4. Kiểm thử & Build

```bash
# Backend
cd self-study-api
npm run build
npm test               # Vitest unit tests (SRS SM-2 & Challenge scoring)

# Frontend
cd self-study
npm run build          # tsc -b && vite build
npm run lint           # ESLint
```

---

## 5. Deploy (Vercel + Supabase + Render)

Kiến trúc production phù hợp nhất:
- **Frontend (`self-study/`):** Deploy trên **Vercel** (static SPA + rewrite `/api/*`).
- **Database:** **Supabase PostgreSQL** (dùng Prisma 6).
- **Backend (`self-study-api/`):** Deploy trên host chạy liên tục như **Render**, **Railway**, hoặc **Fly.io** (KHÔNG chạy NestJS + Socket.IO + cron trên Vercel Serverless Functions).

### A. Supabase
1. Tạo project mới trên Supabase.
2. Lấy 2 connection strings:
   - **`DATABASE_URL`** (Transaction Pooler, port `6543`): `postgresql://postgres.[ref]:[pw]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1`
   - **`DIRECT_URL`** (Direct connection, port `5432`): `postgresql://postgres.[ref]:[pw]@db.[ref].supabase.co:5432/postgres`
3. Chạy seed một lần từ máy local (với 2 biến env trỏ tới Supabase):
   ```bash
   cd self-study-api
   npx prisma migrate deploy
   npx prisma db seed
   ```

### B. Render (Backend `self-study-api`)
- **Root Directory:** `self-study-api`
- **Build Command:** `npm ci && npx prisma generate && npm run build`
- **Start Command:** `npx prisma migrate deploy && node dist/main`
- **Health Check Path:** `/api/v1/health`
- **Environment Variables:** `DATABASE_URL`, `DIRECT_URL`, `FRONTEND_URL` (domain Vercel, phân tách bằng dấu phẩy nếu nhiều domain), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax` (hoặc `none` nếu không dùng rewrite cùng origin), `GOOGLE_CLIENT_ID`/`SECRET`/`CALLBACK_URL` (tùy chọn).

### C. Vercel (Frontend `self-study`)
- **Root Directory:** `self-study`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_URL=/api/v1`
  - `VITE_WS_URL=https://YOUR-API-HOST` (URL backend Render để Socket.IO `/challenge` kết nối trực tiếp).
- Cập nhật đích rewrite `/api/:path*` trong `self-study/vercel.json` thành `https://YOUR-API-HOST/api/:path*`.
