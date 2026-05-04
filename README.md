# TeamFlow — Team Task Manager

A full-stack MERN application for managing team projects and tasks with role-based access control, kanban drag-and-drop, and real-time analytics.

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite, React Router, Recharts, @dnd-kit, react-hot-toast, react-icons |
| Backend | Node.js, Express, Mongoose, JWT, bcryptjs, express-validator |
| Database | MongoDB (local or Atlas) |
| Styling | Vanilla CSS with dark theme + CSS variables |

## Quick Start (Local)

### Prerequisites
- Node.js ≥ 18
- MongoDB running locally on `mongodb://localhost:27017` **or** a MongoDB Atlas URI

### 1 — Clone & configure

```bash
# The project lives at e:\management
cd e:\management
```

### 2 — Backend setup

```bash
cd backend
npm install
```

Edit `backend/.env` and set your values:

```env
MONGODB_URI=mongodb://localhost:27017/team-task-manager
JWT_SECRET=your_super_secret_key_here
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### 3 — Seed the database

```bash
cd backend
node seed.js
```

This creates:
| User | Email | Password | Role |
|------|-------|----------|------|
| Admin User | admin@test.com | admin123 | admin |
| Alice Johnson | member1@test.com | member123 | member |
| Bob Smith | member2@test.com | member123 | member |

Plus 2 projects and 8 tasks covering all statuses (todo / in-progress / done).

### 4 — Frontend setup

```bash
cd frontend
npm install
```

`frontend/.env` is already configured:

```env
VITE_API_URL=http://localhost:5000/api
```

### 5 — Run both servers

Open **two terminals**:

```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Features

- 🔐 **JWT Authentication** — Signup / Login / Logout
- 👥 **Role-Based Access** — Admin vs Member permissions throughout
- 📁 **Projects** — Create, edit, delete (admin), member management
- 📋 **Kanban Board** — Drag tasks between Todo / In Progress / Done columns
- ✅ **Tasks** — Full CRUD with priority & status, filter by project/status/priority/assignee
- 📊 **Dashboard** — Stat cards, donut chart, recent tasks & projects
- 👤 **Team Management** — Admin-only user table with role toggle and delete
- 🧑 **Profile** — Edit name/avatar, change password
- 🌑 **Dark Theme** — CSS variables, Sora + DM Sans fonts

---

## Deployment on Railway

### MongoDB Atlas

1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com)
2. In **Network Access** add `0.0.0.0/0` to allow all IPs (Railway uses dynamic IPs)
3. Copy your connection string (replace `<password>` and `<dbname>`)

### Backend service

| Setting | Value |
|---------|-------|
| Root directory | `/backend` |
| Build command | `npm install` |
| Start command | `node server.js` |

Environment variables to set in Railway:

```
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your_production_secret
PORT=5000
CLIENT_URL=https://your-frontend.up.railway.app
NODE_ENV=production
```

### Frontend service

| Setting | Value |
|---------|-------|
| Root directory | `/frontend` |
| Build command | `npm install && npm run build` |
| Start command | `npx serve -s dist -l $PORT` |

Environment variables:

```
VITE_API_URL=https://your-backend.up.railway.app/api
```

> **Important:** Set `VITE_API_URL` **before** the build runs, as Vite bakes it into the static bundle at build time.

---

## Project Structure

```
management/
├── backend/
│   ├── config/db.js           # Mongoose connection
│   ├── middleware/
│   │   ├── auth.js            # JWT verification
│   │   ├── role.js            # isAdmin guard
│   │   └── error.js           # Global error handler
│   ├── models/
│   │   ├── User.js
│   │   ├── Project.js
│   │   └── Task.js
│   ├── routes/
│   │   ├── auth.js            # signup, login, me, profile
│   │   ├── projects.js        # CRUD + member management
│   │   ├── tasks.js           # CRUD + overdue endpoint
│   │   ├── users.js           # Admin user management
│   │   └── dashboard.js       # Aggregated stats
│   ├── seed.js
│   ├── server.js
│   └── .env
└── frontend/
    ├── src/
    │   ├── api/axios.js       # Axios instance + interceptors
    │   ├── context/AuthContext.jsx
    │   ├── components/
    │   │   ├── Sidebar.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   ├── AdminRoute.jsx
    │   │   ├── Spinner.jsx
    │   │   └── Badge.jsx
    │   └── pages/
    │       ├── Login.jsx
    │       ├── Signup.jsx
    │       ├── Dashboard.jsx
    │       ├── Projects.jsx
    │       ├── ProjectDetail.jsx  # Kanban
    │       ├── Tasks.jsx
    │       ├── Team.jsx
    │       └── Profile.jsx
    └── .env
```
