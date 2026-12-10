# ARCHITECTURE.md — Kiến trúc Hệ thống Web Quản lý Nội bộ Lab

> **Tài liệu chuẩn (Single Source of Truth)** cho toàn bộ quá trình thiết kế, phát triển, triển khai và bảo trì dự án. Mọi thành viên và AI Agent **bắt buộc** đọc và tuân thủ tài liệu này trước khi thực hiện bất kỳ thay đổi nào trên codebase.

---

## 1. Tổng quan Hệ thống & Tech Stack Cố định

Dự án là hệ thống Web quản lý nội bộ cho Lab, được tổ chức theo mô hình **Monorepo tách biệt hoàn toàn Frontend và Backend** trong cùng một Git repository nhưng độc lập về runtime, dependency và quy trình deploy.

| Thành phần | Công nghệ cố định | Hạ tầng Deploy | Root Directory |
| :--- | :--- | :--- | :--- |
| **Frontend (SPA)** | React + Vite + TypeScript + Tailwind CSS | **Vercel** | `frontend` |
| **Backend (API)** | Python 3.11+ + FastAPI + SQLAlchemy (ORM) + Pydantic + Alembic | **Render** | `backend` |
| **Database** | PostgreSQL (Managed PostgreSQL) | **Supabase** | *(Managed Service)* |

### Nguyên tắc ranh giới với Supabase
- **Supabase chỉ được sử dụng như một Managed PostgreSQL Database thuần túy.**
- **Không** sử dụng Supabase Auth, PostgREST, Supabase Storage SDK trực tiếp từ trình duyệt, hay Supabase Edge Functions cho logic nghiệp vụ.
- Toàn bộ xác thực (Authentication), phân quyền (Authorization/RBAC), kiểm tra dữ liệu và logic nghiệp vụ **bắt buộc** đi qua **Backend FastAPI**.

---

## 2. Kiến trúc Hệ thống & Luồng Dữ liệu

### 2.1. Sơ đồ Tổng quan (Vercel ↔ Render ↔ Supabase)

```mermaid
flowchart LR
    User["Trình duyệt người dùng"] -->|"HTTPS (SPA Assets)"| Vercel["Vercel<br/>Frontend: React + Vite + TS + Tailwind"]
    User -->|"HTTPS JSON + JWT Bearer<br/>/api/v1/*"| Render["Render<br/>Backend: FastAPI + SQLAlchemy + Pydantic"]
    Render -->|"PostgreSQL over TLS (SSL)<br/>DATABASE_URL (IPv4 Pooler)"| Supabase[("Supabase<br/>Managed PostgreSQL")]
```

### 2.2. Luồng Dữ liệu Chuẩn (Request / Response Lifecycle)

1. **Client → Vercel:** Người dùng truy cập ứng dụng SPA trên domain Vercel. Vercel phục vụ static bundle và rewrite toàn bộ SPA routes về `index.html` (cấu hình qua `frontend/vercel.json`).
2. **Frontend → Backend (Render):** Frontend chỉ giao tiếp với Backend thông qua lớp `frontend/src/services/`, gửi HTTP JSON request tới `${VITE_API_BASE_URL}/api/v1/...` kèm header `Authorization: Bearer <access_token>` đối với các route cần xác thực.
3. **Backend Pipeline:**
   - **CORS Middleware:** Chỉ cho phép origin từ domain Frontend đã cấu hình.
   - **Router (`app/api/v1/`):** Tiếp nhận request, parse path/query/body bằng **Pydantic Schema (`app/schemas/`)**, thực thi dependency xác thực/phân quyền (`app/core/security.py`).
   - **Service (`app/services/`):** Xử lý toàn bộ logic nghiệp vụ, kiểm tra ràng buộc domain, điều phối transaction.
   - **Model & DB (`app/models/`, `app/db/`):** Thực thi truy vấn ORM qua SQLAlchemy Session kết nối tới Supabase PostgreSQL.
4. **Response trả ngược:** Dữ liệu từ DB → ORM Model → Service → Pydantic Response Schema → JSON Envelope thống nhất trả về Frontend.

---

## 3. Quy ước Thư mục & Trách nhiệm từng Tầng

### 3.1. Cây thư mục chuẩn của Monorepo

```text
.
├── ARCHITECTURE.md              # Tài liệu kiến trúc chuẩn (Single Source of Truth)
├── README.md                    # Hướng dẫn khởi chạy dự án
├── .gitignore                   # Quy tắc loại trừ file khỏi Git
├── backend/                     # Render Root Directory (Python 3.11+ / FastAPI)
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # Khởi tạo FastAPI app, CORS, exception handlers, mount routers
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   └── v1/              # HTTP Routers cho API version 1
│   │   │       └── __init__.py
│   │   ├── core/                # Cấu hình hệ thống & bảo mật dùng chung
│   │   │   ├── __init__.py
│   │   │   ├── config.py        # Settings đọc từ biến môi trường (pydantic-settings)
│   │   │   └── security.py      # Hash password, tạo/verify JWT, dependency auth/RBAC
│   │   ├── db/                  # Hạ tầng kết nối Database
│   │   │   ├── __init__.py
│   │   │   ├── base.py          # DeclarativeBase và đăng ký tất cả ORM models cho Alembic
│   │   │   └── session.py       # SQLAlchemy Engine, SessionLocal, dependency get_db()
│   │   ├── models/              # SQLAlchemy ORM models (ánh xạ bảng PostgreSQL)
│   │   │   └── __init__.py
│   │   ├── schemas/             # Pydantic schemas (Request/Response DTO & Validation)
│   │   │   └── __init__.py
│   │   └── services/            # Tầng xử lý logic nghiệp vụ (Business Logic)
│   │       └── __init__.py
│   ├── migrations/              # Lịch sử Alembic database migrations
│   ├── tests/                   # Unit & integration tests (pytest)
│   ├── requirements.txt         # Dependency Python của riêng Backend
│   ├── .env.example             # Mẫu biến môi trường Backend (không chứa secret thật)
│   └── Dockerfile               # Container build cho deploy trên Render
└── frontend/                    # Vercel Root Directory (React + Vite + TS + Tailwind)
    ├── public/                  # Static assets không qua bundler
    ├── src/
    │   ├── components/          # Reusable UI components
    │   ├── hooks/               # Custom React hooks (state, data fetching, auth...)
    │   ├── layouts/             # Page layouts dùng chung (AuthLayout, DashboardLayout...)
    │   ├── pages/               # Route-level page components
    │   ├── services/            # HTTP client & API service modules gọi Backend
    │   ├── types/               # TypeScript interfaces/types tương ứng API contract
    │   ├── App.tsx              # Root component & router configuration
    │   ├── main.tsx             # React DOM mount entrypoint
    │   └── index.css            # Global styles & Tailwind CSS directives
    ├── .env.example             # Mẫu biến môi trường Frontend (chỉ dùng prefix VITE_)
    └── vercel.json              # Cấu hình deploy & SPA rewrite cho Vercel
```

### 3.2. Trách nhiệm các tầng ở Backend (`Router → Service → Model/DB`)

Luồng phụ thuộc đi một chiều từ ngoài vào trong: **`api/v1` → `services` → `models` / `db`**.

| Tầng | Thư mục / File | Trách nhiệm chính | Ràng buộc bắt buộc |
| :--- | :--- | :--- | :--- |
| **App Bootstrap** | `app/main.py` | Khởi tạo FastAPI, gắn CORS middleware, global exception handlers, `/health`, và mount router `/api/v1`. | Không chứa business logic hay truy vấn DB trực tiếp. |
| **Router (API)** | `app/api/v1/` | Định nghĩa endpoint, HTTP verb, status code, inject dependencies (`get_db`, `get_current_user`), validate input qua `schemas`, gọi `services` và trả response chuẩn. | **Không** viết logic nghiệp vụ phức tạp hoặc câu lệnh ORM/SQL trực tiếp trong Router. |
| **Service** | `app/services/` | Chứa toàn bộ quy tắc nghiệp vụ, điều phối transaction (`commit`/`rollback`), kiểm tra quyền ở mức tài nguyên, raise domain exception rõ ràng. | Không phụ thuộc vào đối tượng HTTP của FastAPI (`Request`/`Response`); nhận dữ liệu đã chuẩn hóa và `Session`. |
| **Schema (DTO)** | `app/schemas/` | Định nghĩa Pydantic models cho Request (`*Create`, `*Update`, `*Filter`) và Response (`*Response`), kiểm tra kiểu dữ liệu và format. | Tách biệt hoàn toàn với ORM Model; tuyệt đối không trả trực tiếp trường nhạy cảm (như `hashed_password`). |
| **Model & DB** | `app/models/`, `app/db/` | Định nghĩa bảng SQLAlchemy, khóa ngoại, index, ràng buộc toàn vẹn (`models`); quản lý engine, connection pool, `SessionLocal`, `Base` (`db`). | Mọi model mới **phải** được import tại `app/db/base.py` để Alembic phát hiện khi autogenerate. |
| **Core** | `app/core/` | Quản lý cấu hình môi trường (`config.py`) với cơ chế fail-fast khi thiếu biến bắt buộc; xử lý mật khẩu & JWT (`security.py`). | Không hardcode secret hoặc thông số kết nối. |

### 3.3. Trách nhiệm các tầng ở Frontend (`Pages → Components → Services → Types`)

| Tầng | Thư mục | Trách nhiệm chính | Ràng buộc bắt buộc |
| :--- | :--- | :--- | :--- |
| **Pages** | `src/pages/` | Đại diện cho từng màn hình/route; điều phối layout, hooks, state cấp trang và kết nối với `services`. | Giữ gọn gàng; tách khối giao diện lặp lại xuống `components/`. |
| **Layouts** | `src/layouts/` | Khung giao diện bao ngoài dùng chung giữa nhiều trang (Sidebar, Header, Auth wrapper). | Không chứa logic nghiệp vụ đặc thù của một trang con. |
| **Components** | `src/components/` | Các thành phần UI tái sử dụng (button, modal, table, form fields, feature widgets). | Nhận dữ liệu qua `props`, phát sự kiện qua callbacks; tránh gọi HTTP trực tiếp trong component thuần UI. |
| **Hooks** | `src/hooks/` | Đóng gói logic React tái sử dụng (auth state, pagination, query/mutation wrappers, debounce). | Gọi API thông qua `src/services/`, không gọi `fetch`/`axios` thô. |
| **Services** | `src/services/` | Lớp giao tiếp duy nhất với Backend API; cấu hình base URL (`VITE_API_BASE_URL`), gắn JWT header, chuẩn hóa parse response/error. | **Cấm** gọi API trực tiếp bên ngoài `src/services/` và **cấm** gọi trực tiếp Supabase. |
| **Types** | `src/types/` | Khai báo TypeScript types/interfaces cho API response, request payload, domain models và shared UI types. | Khớp chính xác với contract từ Backend `app/schemas/`; tránh dùng `any`. |

---

## 4. Quy ước API (API Conventions)

### 4.1. Prefix & Versioning
- Mọi endpoint nghiệp vụ **bắt buộc** bắt đầu bằng prefix **`/api/v1/`** (ví dụ: `/api/v1/auth/login`, `/api/v1/users/me`, `/api/v1/equipment`).
- Endpoint kiểm tra tình trạng hệ thống duy nhất nằm ngoài prefix là `GET /health` (dùng cho Render health check).
- Đường dẫn tài nguyên dùng danh từ số nhiều, viết thường theo chuẩn `kebab-case` (ví dụ: `/api/v1/lab-projects`, `/api/v1/equipment-bookings`).
- Sử dụng đúng HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) và HTTP status codes chuẩn (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `500`).
- Các khóa JSON trong payload Request/Response thống nhất dùng **`snake_case`** xuyên suốt Backend và Frontend API types để tránh chuyển đổi ngầm gây sai lệch.

### 4.2. Format JSON Response Thống nhất

#### Response thành công (đối tượng đơn lẻ hoặc thao tác)
```json
{
  "success": true,
  "data": {
    "id": "uuid-or-id",
    "name": "Example Resource"
  },
  "message": "OK"
}
```

#### Response thành công (danh sách có phân trang)
```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "page_size": 20,
    "total": 0,
    "total_pages": 0
  },
  "message": "OK"
}
```

### 4.3. Format Báo lỗi Thống nhất

Backend bắt buộc đăng ký global exception handlers trong `app/main.py` (cho domain exceptions, `HTTPException`, `RequestValidationError`, và lỗi không mong muốn `Exception`) để mọi phản hồi lỗi tuân theo cùng cấu trúc:

```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Không tìm thấy tài nguyên yêu cầu.",
    "details": null
  }
}
```

- **`code`:** Mã lỗi viết hoa dạng `SNAKE_CASE` để Frontend xử lý theo logic (ví dụ: `AUTH_INVALID_CREDENTIALS`, `AUTH_TOKEN_EXPIRED`, `FORBIDDEN`, `VALIDATION_ERROR`, `RESOURCE_NOT_FOUND`, `CONFLICT`, `INTERNAL_SERVER_ERROR`).
- **`message`:** Thông điệp ngắn gọn, an toàn để hiển thị hoặc log phía client.
- **`details`:** `null` hoặc mảng chi tiết cho lỗi validation (`422`), ví dụ:
  ```json
  [
    { "field": "email", "message": "Định dạng email không hợp lệ." }
  ]
  ```
- **Bảo mật lỗi `500`:** Không bao giờ trả stack trace, câu lệnh SQL, tên bảng nội bộ hay chuỗi kết nối DB ra response ở môi trường production.

### 4.4. Quy ước CORS
- Cấu hình `CORSMiddleware` đọc danh sách origin hợp lệ từ biến môi trường `CORS_ORIGINS` (chuỗi phân tách bởi dấu phẩy).
- **Chỉ cho phép chính xác domain Frontend:**
  - Môi trường local: `http://localhost:5173` (cổng mặc định của Vite).
  - Môi trường production: `https://<ten-du-an>.vercel.app` (và custom domain chính thức nếu có).
- **Cấm** cấu hình `allow_origins=["*"]` trên production (đặc biệt khi dùng chung với `allow_credentials=True`).

---

## 5. Quy ước Kết nối Supabase PostgreSQL

### 5.1. Quản lý chuỗi kết nối
- Ứng dụng Backend kết nối PostgreSQL **duy nhất** thông qua biến môi trường `DATABASE_URL` được khai báo mẫu trong `backend/.env.example`.
- Luôn yêu cầu kết nối mã hóa TLS/SSL (`sslmode=require`).

### 5.2. Bắt buộc dùng Connection Pooler (IPv4) trên Render
- **Bối cảnh hạ tầng:** Host kết nối trực tiếp của Supabase (`db.<project-ref>.supabase.co:5432`) mặc định chỉ cung cấp địa chỉ **IPv6** (nếu không mua add-on IPv4). Trong khi đó, dịch vụ web trên **Render** kết nối outbound qua mạng **IPv4**. Sử dụng direct host trên Render sẽ gây lỗi mạng (`Network is unreachable` / connection timeout).
- **Quy ước bắt buộc khi deploy trên Render:**
  - Sử dụng **Supabase Supavisor Connection Pooler** (host dạng `aws-0-<region>.pooler.supabase.com`), hỗ trợ đầy đủ **IPv4**.
  - **Transaction Pooler (port `6543`)**: Khuyến nghị cho lưu lượng API runtime trên Render vì tối ưu hóa số lượng kết nối đồng thời.
    - Khi dùng Transaction Pooler với SQLAlchemy + driver PostgreSQL (`psycopg` v3), cần tắt server-side prepared statements (ví dụ `prepare_threshold=None`) vì mỗi transaction có thể được cấp một kết nối backend khác nhau.
  - **Session Pooler (port `5432`)**: Hỗ trợ đầy đủ tính năng mức session trên IPv4. Khuyến nghị dùng Session Pooler (qua biến `DIRECT_URL` hoặc `DATABASE_URL` port `5432`) khi chạy **Alembic migrations** từ Render hoặc môi trường chỉ có IPv4.

### 5.3. Ví dụ định dạng `DATABASE_URL` (giá trị giả định)
```text
# Runtime trên Render (Supabase IPv4 Transaction Pooler - port 6543)
DATABASE_URL=postgresql+psycopg://postgres.<project_ref>:<db_password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require

# Chạy Alembic Migration qua IPv4 (Supabase Session Pooler - port 5432)
DIRECT_URL=postgresql+psycopg://postgres.<project_ref>:<db_password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
```

### 5.4. Cấu hình SQLAlchemy Engine Pool
- Bật `pool_pre_ping=True` để tự động kiểm tra và tái tạo kết nối bị ngắt từ phía pooler/mạng.
- Thiết lập `pool_recycle=300` (giây) để tránh stale connections.
- Giới hạn kích thước pool hợp lý ở phía ứng dụng (`pool_size=5`, `max_overflow=10`) nhằm không làm cạn giới hạn kết nối của Supabase.

---

## 6. Quy ước Bảo mật & Quản lý Migration

### 6.1. Xác thực JWT & Phân quyền (Authentication & RBAC)
- **Mật khẩu:** Hash một chiều bằng thuật toán an toàn (`bcrypt` hoặc `argon2`) tại `app/core/security.py`. Không bao giờ lưu, trả về API, hoặc ghi log mật khẩu plaintext.
- **JWT Token:**
  - Ký bằng thuật toán `HS256` với `JWT_SECRET_KEY` sinh ngẫu nhiên (tối thiểu 32 bytes) đọc từ biến môi trường.
  - **Access Token** có thời gian sống ngắn (khuyến nghị 15–60 phút), gửi qua header `Authorization: Bearer <token>`.
  - **Refresh Token** (khi triển khai): có thời hạn dài hơn, ưu tiên lưu trong cookie `HttpOnly`, `Secure`, `SameSite=Lax/None` (phù hợp cross-site Vercel ↔ Render) hoặc có cơ chế lưu trạng thái thu hồi/rotation trên Database.
- **Phân quyền (RBAC):** Mọi endpoint bảo vệ phải kiểm tra xác thực qua dependency `get_current_user` và kiểm tra vai trò qua `require_roles(...)` (ví dụ: `admin`, `lab_manager`, `member`).

### 6.2. Quản lý Secrets & File `.env`
- **Tuyệt đối không commit** các file `.env`, `.env.local`, `.env.production`, khóa bí mật hay file chứa credentials lên Git (phải được liệt kê rõ trong `.gitignore`).
- Chỉ commit `backend/.env.example` và `frontend/.env.example` chứa danh sách tên biến và giá trị mẫu giả định.
- Mọi biến môi trường thực tế trên production được cấu hình trực tiếp trên Dashboard của **Render** (Backend) và **Vercel** (Frontend).
- **Cảnh báo Frontend:** Mọi biến có prefix `VITE_` đều được nhúng công khai vào bundle JavaScript phía trình duyệt. **Không bao giờ** đặt secret key, DB password hay API key nhạy cảm trong `frontend/.env*`.

### 6.3. Quản lý Database Migration qua Alembic
- **Mọi thay đổi cấu trúc cơ sở dữ liệu** (tạo/xóa bảng, thêm/sửa cột, index, constraint) **bắt buộc** thực hiện thông qua **Alembic** trong `backend/migrations/`.
- **Cấm** chạy `Base.metadata.create_all()` trong môi trường production và **cấm** sửa tay schema trực tiếp trên Supabase Dashboard/SQL Editor (gây lệch trạng thái giữa code và database).
- **Quy trình chuẩn khi thay đổi schema:**
  1. Cập nhật ORM Model trong `backend/app/models/`.
  2. Đảm bảo model đã được import vào `backend/app/db/base.py`.
  3. Tạo migration: `alembic revision --autogenerate -m "<mo_ta_ngan_gon>"`.
  4. Kiểm tra kỹ cả hai hàm `upgrade()` và `downgrade()` trong file migration vừa sinh.
  5. Áp dụng và kiểm thử migration (`alembic upgrade head`) trước khi merge.

---

## 7. Quy tắc Làm việc Bắt buộc cho AI Agent

Mọi AI Agent làm việc trên repository này **phải tuân thủ nghiêm ngặt** các nguyên tắc sau:

1. **Đọc `ARCHITECTURE.md` trước khi hành động:** Trước mỗi tác vụ thêm tính năng mới, sửa API, thiết kế schema hoặc refactor, luôn đọc lại `ARCHITECTURE.md` để đảm bảo đồng nhất với kiến trúc hệ thống.
2. **Giữ Frontend và Backend tách biệt hoàn toàn về Dependency:**
   - Dependency của Backend chỉ nằm trong `backend/` (`backend/requirements.txt`, virtual environment tách biệt).
   - Dependency của Frontend chỉ nằm trong `frontend/` (`frontend/package.json`, lockfile).
   - **Không** tạo `package.json` ở thư mục gốc để gộp chung hay import code chéo giữa `frontend/` và `backend/`. Hai bên chỉ giao tiếp qua REST API `/api/v1/`.
3. **Tuân thủ chặt ranh giới tầng (Strict Layering):**
   - Backend đi đúng luồng `Router (api/v1) → Service (services) → Model/DB (models, db)` và validate qua `schemas`.
   - Frontend đi đúng luồng `Pages → Components → Hooks/Services → Types`; không viết `fetch`/`axios` trực tiếp trong `pages/` hoặc `components/`.
4. **Giữ đúng vai trò Supabase:** Không cài đặt Supabase Client SDK ở Frontend, không chuyển xác thực hoặc business logic ra khỏi Backend FastAPI.
5. **Tuân thủ hợp đồng API & Bảo mật:**
   - Mọi endpoint mới phải nằm dưới `/api/v1/`, trả đúng JSON response/error envelope chuẩn.
   - Mọi thay đổi biến môi trường phải được cập nhật song song vào `.env.example`.
   - Mọi thay đổi bảng DB phải đi kèm Alembic migration.
6. **Đồng bộ tài liệu kiến trúc:** Khi chủ dự án phê duyệt một thay đổi mang tính kiến trúc (ví dụ: thêm Redis, background worker, object storage...), cập nhật `ARCHITECTURE.md` ngay trong cùng giai đoạn để tài liệu không bao giờ lỗi thời.
