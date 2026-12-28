# MY NOTEBOOK – Your Personal Knowledge Space

A full-stack personal productivity and knowledge-management platform for organizing **Academics** (semesters, subjects, lecture PDFs, assignments, study notes) and **Placement** preparation (DSA, core CS, programming languages, resumes, certificates, projects).

## Tech Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS, Framer Motion, Lucide React, Axios, React Router, TipTap Rich-Text Editor
- **Backend:** Python 3.12+, FastAPI, Pydantic, SQLAlchemy ORM, Alembic, PyJWT, Bcrypt, Python-Multipart
- **Database:** MySQL 8.0
- **File Storage:** Persistent local disk storage (`backend/uploads/`) behind an abstract `StorageBackend` interface ready for future cloud storage (S3/GCS)

---

## Project Structure

```text
My_Notebook/
├── backend/
│   ├── alembic/               # Database migrations
│   ├── app/
│   │   ├── main.py            # FastAPI entrypoint & CORS
│   │   ├── config.py          # Pydantic settings
│   │   ├── database.py        # SQLAlchemy engine & session
│   │   ├── models/            # User, Folder, Document, Note, Favourite, TrashItem, PasswordResetToken
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   ├── routers/           # REST endpoints (/api/auth, /folders, /documents, /notes, /search, /favourites, /trash, /dashboard)
│   │   ├── services/          # Business logic & storage backend
│   │   └── utils/             # Bcrypt/JWT security, CSRF dependency, file validators
│   ├── tests/                 # Integration tests (pytest)
│   ├── uploads/               # Persistent user file storage
│   ├── alembic.ini
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/        # Preview modal, Upload dropzone, Global search, Folder picker, Confirm dialog
│   │   ├── contexts/          # AuthContext, ThemeContext, ToastContext
│   │   ├── layouts/           # Collapsible Sidebar + Top Navigation AppLayout
│   │   ├── pages/             # Landing, Auth, Dashboard, Academics/Placement Workspace, Notes Editor, Starred, Recent, Trash, Settings
│   │   ├── services/          # Axios client + CSRF + refresh interceptor
│   │   ├── types/
│   │   └── utils/
│   ├── package.json
│   └── vite.config.ts
├── docker-compose.yml         # Local MySQL 8.0 container (port 3307)
├── .env.example
└── README.md
```

---

## Prerequisites

- **Python 3.12+**
- **Node.js 18+ & npm**
- **Docker Desktop** (or a local **MySQL 8.0** server)

---

## Quick Start with Docker Compose (Recommended)

Run the entire stack (**MySQL 8.0**, **FastAPI Backend**, and **React + Nginx Frontend**) with one command:

```powershell
docker compose up --build
```

*(Run `docker compose up --build -d` for detached background mode.)*

Check running containers and port mappings:

```powershell
docker compose ps
```

Stop containers (preserves MySQL data and uploaded files):

```powershell
docker compose down
```

- **Frontend App:** `http://localhost:5174`
- **Backend API:** `http://localhost:8001`
- **Backend Health Check:** `http://localhost:8001/api/health`
- **Backend API Docs (Swagger UI):** `http://localhost:8001/docs`

*(Ports `5174` and `8001` are mapped to avoid conflicts with services on `5173` and `8000`.)*

---

## Local Setup & Execution Commands (Without Docker for App Servers)

### 1. Start MySQL 8.0

Using the included `docker-compose.yml` (runs MySQL 8.0 on port `3307` with persistent volume `mysql_data`):

```powershell
docker compose up -d
```

*(Alternatively, point `DATABASE_URL` in `backend/.env` to your own MySQL 8.0 server.)*

### 2. Configure Backend Environment

Copy `.env.example` to `backend/.env` and set strong random values for `JWT_SECRET_KEY` and `JWT_REFRESH_SECRET_KEY`:

```powershell
Copy-Item .env.example backend\.env
```

### 3. Install Backend Dependencies & Run Migrations

```powershell
python -m venv backend\.venv
.\backend\.venv\Scripts\pip.exe install -r backend\requirements.txt
cd backend
.\.venv\Scripts\alembic.exe upgrade head
```

### 4. Start the FastAPI Backend

```powershell
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8001 --reload
```

- API Swagger Docs: `http://127.0.0.1:8001/docs`
- Health Check: `http://127.0.0.1:8001/api/health`

### 5. Install & Start the React Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5174` (or `http://localhost:5174`) in your browser.

---

## Running Backend Tests

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

---

## Key Security & Architecture Highlights

- **HttpOnly Cookie Auth + CSRF Protection:** JWT access and refresh tokens are stored in `HttpOnly` cookies, paired with a `csrf_token` double-submit header (`X-CSRF-Token`) on state-changing requests.
- **Strict Ownership Enforcement:** Every folder, document, note, favourite, search, and trash query filters by `current_user.id` in the backend.
- **File Validation & Safe Serving:** Validates allowed extensions, MIME types, magic headers (PDF, PNG, JPEG, WEBP, ZIP/Office), file size limits, and prevents path traversal when resolving `storage_path`.
- **Password Reset Notice:** Reset tokens are SHA-256 hashed, time-limited, and invalidated on use. Because no external SMTP/email provider is configured in local mode, the forgot-password endpoint explicitly reports `email_delivery_configured: false` and surfaces the reset token for local testing.
