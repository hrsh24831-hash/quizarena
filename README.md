# QuizArena

A real-time, AI-assisted classroom quiz platform built with the MERN stack and Socket.io.

- **Live Demo:** `https://your-deployed-client-url.vercel.app` *(placeholder)*
- **Demo Teacher Account:** `teacher@example.com` / `password123` *(placeholder)*
- **Demo Student Account:** `student@example.com` / `password123` *(placeholder)*

---

## Features

### For Teachers
- Create, edit, and delete multiple-choice quizzes with per-question time limits (5–120s).
- Launch live quiz sessions with a unique 6-character room code (`crypto`-generated).
- Control question progression in real time and view live answer progress (`Answered X of Y`).
- Access paginated **Session History** and detailed **Session Reports** (summary metrics, ranked leaderboard, per-question accuracy bars, average response time, option distribution, and hardest-question highlight).

### For Students
- Join live sessions using a 6-character room code.
- Answer questions on a mobile-friendly interface with large tap targets and live countdowns.
- Receive instant per-question feedback, top-5 standings, and final rank.
- Review past scores, ranks, and accuracy on the **My Results** page.

### Real-Time
- Authenticated Socket.io rooms (`join-room`, `leave-room`) with live lobby updates.
- Automatic early question completion when all joined players have answered.
- Reconnection state sync (`sync-state`) so refreshing mid-quiz restores active questions and lock state.

### AI
- Generate 1–10 multiple-choice questions by topic and difficulty (`easy`, `medium`, `hard`) directly inside the quiz editor.
- Server-side prompt hardening, JSON validation, 30-second timeout, single retry on invalid output, and per-teacher rate limiting.

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Socket.io Client
- **Backend:** Node.js, Express 5, Socket.io, Mongoose, Helmet, Express Rate Limit
- **Database:** MongoDB
- **Auth & Security:** JWT (`jsonwebtoken`), `bcryptjs`, role-based access control (`teacher` / `student`)
- **AI Providers:** Google Gemini or xAI Grok (via built-in `fetch`)

---

## Architecture Overview

1. **Client (React + Vite):** Handles routing, auth state, REST API calls, and a single authenticated Socket.io connection when logged in.
2. **REST API (Express):** Manages authentication (`/api/auth`), quiz CRUD (`/api/quizzes`), AI generation (`/api/ai`), session creation/joining (`/api/sessions`), and reports/history (`/api/results`).
3. **Socket.io Server:** Authenticates every socket via JWT handshake middleware, manages room membership, and drives the live quiz lifecycle (`start-quiz`, `next-question`, `submit-answer`, `question-ended`, `quiz-ended`, `sync-state`).
4. **MongoDB (Mongoose):** Stores `User`, `Quiz` (with embedded `questions`), and `Session` (with embedded `players` and `answers`).
5. **AI Service:** Isolated in `server/services/aiService.js`; swaps between Gemini and Grok via `AI_PROVIDER` without exposing keys to the client.
6. **Server-Authoritative Rule:** The server is the single source of truth for question timers, grace periods, answer validation, correctness checks, and speed-based scoring.

---

## Folder Structure

```text
quizarena/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/     # Navbar, ProtectedRoute
│   │   ├── context/        # AuthContext, SocketContext
│   │   ├── pages/          # Home, Login, Register, Dashboards, QuizForm, Lobbies, Live, History, Report, Results, NotFound
│   │   └── utils/          # apiRequest helper
│   ├── .env.example
│   └── vercel.json
├── server/
│   ├── config/             # MongoDB connection
│   ├── controllers/        # auth, quiz, ai, session, result controllers
│   ├── middleware/         # authMiddleware, errorMiddleware
│   ├── models/             # User, Quiz, Session
│   ├── routes/             # auth, quiz, ai, session, result routes
│   ├── services/           # aiService
│   ├── sockets/            # socketAuth, gameState, sessionHandlers, quizHandlers
│   ├── utils/              # generateToken, generateRoomCode
│   ├── .env.example
│   └── server.js
└── README.md
```

---

## Local Setup

### 1. Server
```bash
cd server
npm install
cp .env.example .env   # Fill in your values
npm run dev
```

### 2. Client
```bash
cd client
npm install
cp .env.example .env   # Fill in VITE_API_URL
npm run dev
```

---

## Environment Variables

### Server (`server/.env`)
| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Port the HTTP + Socket.io server listens on | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/quizarena` |
| `JWT_SECRET` | Secret key for signing JWTs | `your_long_random_secret` |
| `JWT_EXPIRES_IN` | JWT expiration duration | `7d` |
| `CLIENT_URL` | Exact frontend origin for CORS (no trailing slash) | `http://localhost:5173` |
| `NODE_ENV` | `development` or `production` | `development` |
| `AI_PROVIDER` | AI provider (`gemini`, `groq`, or `grok`) | `groq` |
| `AI_API_KEY` | Secret API key for the AI provider | `your_api_key` |
| `AI_MODEL` | Model identifier for the AI provider | `gemini-3.8-flash` |

### Client (`client/.env`)
| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend REST API base URL (no trailing slash) | `http://localhost:5000` |
| `VITE_SOCKET_URL` | Optional Socket.io URL (defaults to `VITE_API_URL`) | `http://localhost:5000` |

---

## Key Design Decisions

- **Embedded Questions in Quiz:** Storing questions inside `Quiz` avoids extra joins when loading or running a quiz.
- **Server-Authoritative Game Loop:** Timers, 1.5s network grace checks, and score calculations run on the server so clients cannot spoof scores or answers.
- **Provider-Swappable AI Service:** `aiService.js` isolates prompt construction, 30s timeouts, JSON fence stripping, per-question validation, and retry logic behind one `generateQuestions` function.
- **MongoDB Aggregation for Analytics:** Per-question accuracy, average response times, and option pick counts are computed via `$unwind` and `$group` directly in MongoDB.

---

## Known Limitations & Future Improvements

- **In-Memory Game State:** Active question timers and `answeredStudentIds` live in a server `Map`, limiting deployment to a single Node instance. Adding a Redis adapter and Redis-backed game state would enable horizontal scaling.
- **Token Storage:** JWTs are stored in `localStorage` for simplicity; migrating to `httpOnly` secure cookies would harden XSS protection.
- **Teacher Verification:** Anyone registering as a teacher can host quizzes; adding email verification or admin approval is recommended for production classrooms.
- **Quiz Snapshot per Session:** Currently `Session` references `Quiz` by ID; storing a copy of the quiz questions inside `Session` at start time would preserve full question text and `correctIndex` even if the teacher later edits or deletes the quiz.

---

## Screenshots

- *Teacher Dashboard & Quiz Builder* — `[Add screenshot here]`
- *Live Teacher Control & Leaderboard* — `[Add screenshot here]`
- *Mobile Student Quiz View* — `[Add screenshot here]`
- *Session Analytics Report* — `[Add screenshot here]`
