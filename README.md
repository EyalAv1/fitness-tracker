# Fitness App — Local Setup (Backend + Frontend)

This project has two apps:

- **Backend**: NestJS + Prisma (runs on `http://localhost:3000`)
- **Frontend**: React + Vite (runs on `http://localhost:5173`)

## Prerequisites

- Node.js 18+
- npm
- PostgreSQL database (or Neon) for Prisma

## 1) Configure environment

Create a `.env` file in the project root:

```env
DATABASE_URL="your_database_connection_string"
JWT_SECRET="fitness-secret"
JWT_EXPIRY="1d"
```

> `JWT_SECRET` and `JWT_EXPIRY` are optional (defaults exist), but recommended to set explicitly.

---

## 2) Install dependencies

### Backend dependencies

From the project root:

```bash
npm install
```

### Frontend dependencies

From the frontend folder:

```bash
cd frontend
npm install
```

---

## 3) Run database migrations

From the project root:

```bash
npm run db:migrate
```

---

## 4) Start the backend

From the project root:

```bash
npm start
```

Backend URL: `http://localhost:3000`

---

## 5) Start the frontend

Open a **second terminal**, then:

```bash
cd frontend
npm run dev
```

Frontend URL: `http://localhost:5173`

---

## 6) (Optional) Frontend API base URL

Frontend defaults to `http://localhost:3000`.

If needed, create `frontend/.env`:

```env
VITE_API_BASE_URL="http://localhost:3000"
```

---

## Quick start (two terminals)

### Terminal 1 (backend)

```bash
cd /Users/eyalavni/Documents/fitness-backend
npm install
npm run db:migrate
npm start
```

### Terminal 2 (frontend)

```bash
cd /Users/eyalavni/Documents/fitness-backend/frontend
npm install
npm run dev
```
