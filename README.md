# TaskFlow

A full-stack task management app with a React (Vite) frontend and an Express + SQLite REST API. No database server or external services are needed — the database is a local file created automatically on first run.

## Features

- Create, edit, delete and reorder tasks across a **To do / In progress / Done** board
- Drag and drop cards between columns, or change status directly from the list view
- Search by title, description or category; filter by status, priority and category; sort by date, priority or title
- Dashboard inspired by a modern health-records UI: large metric cards, a lime accent, a calm blue "Up next" panel and a sidebar
- Dashboard stats: totals, in progress, completed, overdue, high-priority count and completion rate
- Due dates with overdue / due today / tomorrow indicators
- Light and dark themes, responsive layout from 320px phones to wide desktops (off-canvas sidebar + mobile bottom navigation), keyboard shortcuts (`N` new task, `/` search)
- Toast notifications, validation and friendly error states
- Sign-up and sign-in required: hashed passwords, secure session cookies, and no guest bypass

## Requirements

- Node.js **22.5+** (uses the built-in `node:sqlite` module; tested on Node 24)

## Getting started

```bash
npm install
npm run dev
```

- Frontend: http://localhost:5173 (if that port is busy, Vite uses the next free one — 5174 on this machine)
- API: http://localhost:3002 (Vite proxies `/api` requests to it)

The SQLite database is created empty at `data/taskflow.db` on the first run — the app ships with no demo tasks, so you start from a clean workspace and add your own. Delete that file to reset everything.

On first visit you'll see the sign-up page — there is no guest access, so an account is required to reach the dashboard or any task data. Passwords are hashed with scrypt and sessions are stored in SQLite as a 7-day HttpOnly cookie (`taskflow_session`). Signed-in users automatically skip the auth screens.

## Production build

```bash
npm run build
npm start
```

Open http://localhost:3002 — the same Express server serves the built `dist/` folder and the API. Set `PORT` to use a different port.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Run API (watch mode) and Vite dev server together |
| `npm run build` | Build the frontend into `dist/` |
| `npm start` | Start the API and serve the production build |
| `npm run test:api` | Smoke-test the API against a running server (`API_URL` overrides the default) |
| `npm run test:responsive` | Sign in and check the UI at six device sizes for overflow and layout issues (`APP_URL` overrides the default) |

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/auth/me` | Current session user (or `null`) |
| `POST` | `/api/auth/signup` | Create an account and start a session |
| `POST` | `/api/auth/signin` | Sign in and start a session |
| `POST` | `/api/auth/signout` | End the current session |
| `GET` | `/api/tasks` | List tasks; supports `q`, `status`, `priority`, `category`, `sort` |
| `GET` | `/api/tasks/:id` | Get one task |
| `POST` | `/api/tasks` | Create a task |
| `PUT` | `/api/tasks/:id` | Replace a task |
| `PATCH` | `/api/tasks/:id` | Partially update a task (e.g. status) |
| `DELETE` | `/api/tasks/:id` | Delete a task |
| `GET` | `/api/stats` | Dashboard counts and completion rate |
| `GET` | `/api/categories` | Distinct categories |

All `/api/tasks`, `/api/stats` and `/api/categories` endpoints require the session cookie. Anonymous requests return `401` — there is no unauthenticated read or write path.

Example task payload:

```json
{
  "title": "Review pull request",
  "description": "Check the new authentication flow",
  "status": "todo",
  "priority": "high",
  "category": "Engineering",
  "dueDate": "2026-12-01"
}
```

`status` is `todo`, `in_progress` or `done`; `priority` is `low`, `medium` or `high`; `dueDate` is `YYYY-MM-DD` or `null`. Invalid input returns a `400` with an `error` message; missing tasks return `404`.

Auth payloads for `signup` / `signin`:

```json
{ "name": "Alex Morgan", "email": "alex@example.com", "password": "at-least-8-chars" }
```

`name` is required for sign-up only. Successful auth responses return `{ "user": { "id", "name", "email" } }` and set the session cookie automatically. Duplicate emails return `409`; bad credentials return `401`.

## Project structure

```
server/
  index.js            Express app, routes, static hosting, error handling
  db.js               SQLite schema and connection (no seeded data)
  routes/tasks.js     Task CRUD, filtering, validation, stats
  routes/auth.js      Sign-up, sign-in, sessions and password hashing
src/
  App.jsx             Auth gating, state, data loading and mutations
  api.js              Fetch wrapper
  components/         Auth page, sidebar, topbar, metrics, focus panel, toolbar, board, list, modal, dialogs, icons
  styles.css          Theme variables and responsive styles
scripts/
  smoke-test.mjs      API smoke tests
  responsive-check.mjs  Layout checks across device sizes
```

## Author

Maintained by [aleksandarsilic](https://github.com/aleksandarsilic).
