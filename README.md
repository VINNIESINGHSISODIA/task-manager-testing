# Task Manager – CSE731 Software Testing Final Project

A small web app (register → login → add/edit/complete/delete tasks) used for end-to-end testing with **Playwright**.

| Layer | Technology |
|---|---|
| Web UI | HTML + JavaScript (`public/`) |
| Application server | Node.js + Express REST API (`server.js`) |
| Database | SQLite (`data.db`, created automatically) |
| Testing | Playwright (`tests/`) |

## 1. Install
Requires **Node.js 18+**.
```bash
npm install
npx playwright install        # downloads Chromium, Firefox, WebKit
```

## 2. Run the application
```bash
npm start
```
Open http://localhost:3000

## 3. Run the tests
```bash
npm test              # Chromium only
npm run test:all      # Chromium + Firefox + WebKit (cross-browser)
npm run report        # opens the HTML test report
```
Playwright starts the server by itself, using a separate fresh database `test.db`.

## Test files
| File | What it tests |
|---|---|
| `tests/1-auth.spec.js` | Registration, login, logout, wrong password, duplicate email |
| `tests/2-tasks-workflow.spec.js` | Add / edit / complete / delete tasks + full workflow (DB updates) |
| `tests/3-bypass-testing.spec.js` | **Bypass testing**: removing HTML validation and calling the API directly |
| `tests/4-session-and-network.spec.js` | **Session-data testing**, unauthorized access, network failures |

## API
| Method | URL | Login needed |
|---|---|---|
| POST | `/api/register` | No |
| POST | `/api/login` | No (returns JWT token) |
| GET | `/api/tasks` | Yes |
| POST | `/api/tasks` | Yes |
| PUT | `/api/tasks/:id` | Yes |
| DELETE | `/api/tasks/:id` | Yes |

## Known bug
**BUG-01**: the server accepts task titles longer than 100 characters (only the browser checks this). Test TC17 finds it, so it fails on purpose.
