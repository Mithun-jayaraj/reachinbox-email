# MailFlow — Production-Grade Email Scheduling Platform

A full-stack email scheduling and delivery platform built as a production-quality system demonstrating distributed queue architecture, idempotent job processing, Redis-backed rate limiting, Elasticsearch search, Google OAuth, and Slack integration.

---

## Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                      React Dashboard (Vite)                        │
│          Tailwind CSS · React Router · Axios · Hot Toast           │
└──────────────────────────────┬─────────────────────────────────────┘
                               │ REST API (HTTP-only cookies)
┌──────────────────────────────▼─────────────────────────────────────┐
│                   Express.js API Server                            │
│  Passport.js (Google OAuth)  ·  Helmet  ·  CORS  ·  Zod Validate  │
│  Controllers → Services → Prisma ORM → PostgreSQL                  │
└───────────────┬────────────────────────────┬───────────────────────┘
                │ enqueue delayed jobs        │ index / search
     ┌──────────▼──────────┐      ┌──────────▼──────────┐
     │       Redis          │      │    Elasticsearch    │
     │  BullMQ delayed jobs │      │   (email index)     │
     │  Rate limit counters │      └─────────────────────┘
     │  Slack alert dedup   │
     └──────────┬──────────┘
                │ worker consumes
┌───────────────▼────────────────────────────────────────────────────┐
│                  BullMQ Worker Process (independent)               │
│                                                                    │
│  Receive job → Load from DB → Idempotency check →                  │
│  Atomic status transition (scheduled→processing) →                 │
│  Redis INCR rate limit check →                                     │
│  ┌─ Limit exceeded ──────────────────────────────────────────────┐ │
│  │  DECR (release slot) → mark rate_limited → Slack alert →      │ │
│  │  Reschedule BullMQ job to next hour boundary                  │ │
│  └───────────────────────────────────────────────────────────────┘ │
│  Send via Ethereal SMTP → Mark sent → Index Elasticsearch          │
└────────────────────────────────────────────────────────────────────┘
```

---

## Features

- **BullMQ Delayed Jobs** — Every email becomes an individual BullMQ job with exact scheduled delay
- **Idempotent Processing** — Atomic DB state transition (`scheduled→processing`) prevents double sends across concurrent workers
- **Distributed Rate Limiting** — Redis INCR/DECR per sender per hour, safe across N workers and N API instances
- **Minimum Delay** — BullMQ queue-level limiter enforces global minimum gap between job starts
- **Server Restart Persistence** — Jobs live in Redis, DB is source of truth; restarts are seamless
- **Rate-Limited Job Rescheduling** — Exceeded jobs move to next hour boundary, never dropped
- **Ethereal SMTP** — Auto-created test accounts; preview URLs in dashboard
- **Elasticsearch Search** — Full-text search across recipient, subject, body, sender
- **Google OAuth** — Real OAuth 2.0 login with HTTP-only cookie JWT
- **Slack Integration** — Real Slack API rate-limit alerts, deduplicated per sender/hour
- **CSV Upload** — Client-side parsing, validation, deduplication
- **Bull Board** — Live queue visibility at `/admin/queues`

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend runtime | Node.js 20, Express.js, ES Modules |
| Database | PostgreSQL 16, Prisma ORM |
| Queue | BullMQ + Redis 7 |
| Search | Elasticsearch 8 |
| Auth | Passport.js (Google OAuth 2.0), JWT, HTTP-only cookies |
| Email | Nodemailer + Ethereal Email |
| Logging | Pino |
| Validation | Zod |
| Frontend | React 18, Vite, Tailwind CSS, React Router v6 |
| Security | Helmet, CORS, express-rate-limit |

---

## Project Structure

```
email-scheduler/
├── backend/
│   ├── src/
│   │   ├── config/          # env, logger, database, redis, elasticsearch
│   │   ├── middleware/       # auth, errorHandler, requestLogger
│   │   ├── routes/           # auth, campaigns, emails, senders, slack, health
│   │   ├── services/         # campaignService, emailService, senderService,
│   │   │                     # rateLimitService, authService
│   │   ├── queues/           # emailQueue.js, bullBoard.js
│   │   ├── workers/          # emailWorker.js, workerProcess.js
│   │   ├── integrations/
│   │   │   ├── smtp/         # emailService (Nodemailer/Ethereal)
│   │   │   ├── elasticsearch/ # esService (index + search)
│   │   │   ├── slack/        # slackService (OAuth, notifications)
│   │   │   └── google/       # passport strategy
│   │   ├── utils/            # seed.js
│   │   ├── app.js            # Express app
│   │   └── server.js         # Entry point
│   ├── prisma/schema.prisma
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/       # ui/, compose/
│   │   ├── pages/            # Login, Dashboard, Scheduled, Sent, Search, Settings
│   │   ├── layouts/          # DashboardLayout (sidebar + header)
│   │   ├── context/          # AuthContext
│   │   ├── services/         # api.js, index.js
│   │   └── App.jsx
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## Prerequisites

- Node.js 20+
- Docker Desktop (or native PostgreSQL 16, Redis 7, Elasticsearch 8)
- Google OAuth app (for real login)
- Slack app (optional, for rate-limit alerts)

---

## Quick Start

### 1. Start Infrastructure (Docker)

```bash
docker compose up -d
```

Starts: PostgreSQL on `:5432`, Redis on `:6379`, Elasticsearch on `:9200`.

To also start Kibana:
```bash
docker compose --profile kibana up -d
```

### 2. Backend Setup

```bash
cd backend

# Copy environment file and fill in credentials
cp .env.example .env

# Install dependencies
npm install

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate
# (Enter migration name when prompted, e.g. "init")

# Seed demo data (optional)
npm run seed

# Start API server
npm run dev

# In a separate terminal — start the BullMQ worker
npm run worker
```

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:5173

---

## Environment Variables

### Backend (`backend/.env`)

```env
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://emailscheduler:emailscheduler_secret@localhost:5432/emailscheduler
REDIS_URL=redis://localhost:6379
ELASTICSEARCH_URL=http://localhost:9200

# Google OAuth — create at https://console.developers.google.com/
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3001/api/auth/google/callback

# Slack OAuth — create at https://api.slack.com/apps
SLACK_CLIENT_ID=your_slack_client_id
SLACK_CLIENT_SECRET=your_slack_client_secret
SLACK_REDIRECT_URI=http://localhost:3001/api/slack/callback

SESSION_SECRET=change_this_32_char_random_string
JWT_SECRET=change_this_jwt_secret
JWT_EXPIRES_IN=7d

# SMTP — leave empty for auto-created Ethereal accounts
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=

WORKER_CONCURRENCY=5
MIN_EMAIL_DELAY_MS=2000
MAX_EMAILS_PER_HOUR=200
FRONTEND_URL=http://localhost:5173
ADMIN_SECRET=your_admin_secret_for_bull_board
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:3001
```

---

## Google OAuth Setup

1. Go to [Google Cloud Console](https://console.developers.google.com/)
2. Create a project → **APIs & Services → Credentials → Create OAuth 2.0 Client**
3. Application type: **Web application**
4. Authorized redirect URI: `http://localhost:3001/api/auth/google/callback`
5. Copy `Client ID` and `Client Secret` → paste into `backend/.env`

---

## Slack OAuth Setup

1. Go to [api.slack.com/apps](https://api.slack.com/apps) → Create New App → **From scratch**
2. **OAuth & Permissions** → Add scopes: `chat:write`, `chat:write.public`, `channels:read`
3. Add Redirect URL: `http://localhost:3001/api/slack/callback`
4. Copy `Client ID` and `Client Secret` → paste into `backend/.env`
5. Install app to your workspace

---

## Commands

| Command | Description |
|---|---|
| `npm run dev` | Start API server with file watching |
| `npm run worker` | Start BullMQ email worker |
| `npm run seed` | Seed demo data (senders, campaigns) |
| `npm run prisma:migrate` | Run DB migrations |
| `npm run prisma:studio` | Open Prisma Studio |
| `npm test` | Run tests |
| `RUN_INTEGRATION_TESTS=true npm test` | Run integration tests (needs infra) |

---

## API Documentation

All responses follow:
```json
{ "success": true, "data": {}, "message": "..." }
{ "success": false, "error": { "code": "ERROR_CODE", "message": "..." } }
```

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | No | Service health check |
| GET | `/api/auth/me` | ✓ | Current user |
| GET | `/api/auth/google` | No | Google OAuth redirect |
| GET | `/api/auth/google/callback` | No | OAuth callback |
| POST | `/api/auth/logout` | ✓ | Logout |
| POST | `/api/campaigns` | ✓ | Create campaign + schedule emails |
| GET | `/api/campaigns` | ✓ | List campaigns |
| GET | `/api/campaigns/:id` | ✓ | Get campaign detail |
| GET | `/api/emails` | ✓ | List emails (paginated, filterable) |
| GET | `/api/emails/search` | ✓ | Elasticsearch search |
| GET | `/api/emails/stats` | ✓ | Aggregated stats |
| GET | `/api/senders` | ✓ | List senders |
| POST | `/api/senders` | ✓ | Create sender |
| GET | `/api/slack/connect` | ✓ | Get Slack OAuth URL |
| GET | `/api/slack/callback` | No | Slack OAuth callback |
| GET | `/api/slack/status` | ✓ | Slack connection status |
| POST | `/api/slack/disconnect` | ✓ | Remove Slack connection |
| GET | `/admin/queues` | Admin | Bull Board (needs X-Admin-Secret header) |

---

## Queue Architecture

### BullMQ Delayed Jobs

When a campaign is created:
```
POST /api/campaigns  →  campaignService.createCampaign()
  └── Create EmailCampaign record
  └── Bulk create Email records (one per recipient)
  └── For each email:
      └── emailQueue.add('send-email', { emailId }, { delay: ms })
      └── Store bullJobId on Email record
      └── Index in Elasticsearch (status: scheduled)
```

Delay calculation:
```
Recipient 1  →  delay = max(0, startTime - now)
Recipient 2  →  delay = max(0, startTime - now) + delayBetweenEmails
Recipient 3  →  delay = max(0, startTime - now) + 2 × delayBetweenEmails
...
```

BullMQ stores delayed jobs in a Redis sorted set keyed by execution timestamp. Jobs survive server restarts — Redis is persistent (append-only file enabled).

---

## Idempotency

**The same email is guaranteed to be sent at most once.**

The worker uses an atomic PostgreSQL `updateMany` as a mutex:

```sql
UPDATE emails
SET status = 'processing', attempts = attempts + 1
WHERE id = $emailId
  AND status IN ('scheduled', 'rate_limited')
```

If `count = 0` (another worker already transitioned the row), the current worker aborts without sending. This relies on PostgreSQL row-level locking, not in-memory state, making it safe across N concurrent workers.

Additional guard: before the transition, if `status = 'sent'` the worker returns early immediately.

---

## Rate Limiting

Redis-backed, per-sender, per-hour, safe across N workers and N API instances.

**Redis key format:** `email-rate:{senderId}:{YYYY-MM-DD-HH}` (UTC)

**Algorithm:**
```
count = INCR key
IF count = 1 → EXPIRE key 7200   # 2h TTL

IF count > hourlyLimit:
    DECR key                      # release reserved slot
    mark email as rate_limited
    send Slack alert (once per sender/hour via Redis NX)
    reschedule BullMQ job to next hour boundary
ELSE:
    send email
```

All operations are atomic — `INCR` is a single Redis command, preventing race conditions under concurrent workers.

---

## Minimum Delay Between Sends

Configured via `MIN_EMAIL_DELAY_MS=2000` (default: 2 seconds).

**Implementation:** BullMQ queue-level `limiter`:
```js
new Worker(QUEUE_NAME, processor, {
  limiter: { max: 1, duration: MIN_EMAIL_DELAY_MS }
})
```

BullMQ's limiter uses a Redis-backed token bucket, enforcing the minimum gap globally across all worker instances — unlike a simple `await sleep()` which would only throttle within a single process.

---

## Persistence / Restart Behavior

| Storage | What's persisted |
|---|---|
| Redis (AOF) | BullMQ delayed jobs, active jobs, failed jobs |
| PostgreSQL | Every email record with status, sentAt, messageId, bullJobId |

**On restart:**
1. Redis reconnects — BullMQ restores all delayed/waiting jobs automatically
2. Worker starts and picks up jobs as they become eligible
3. Already-`sent` emails are skipped (idempotency check)
4. `processing` emails (orphaned during crash) are caught by BullMQ's stall detection and retried

**Demo scenario:**
```bash
# Schedule email for 2 minutes from now
# Kill both API and worker
# Wait
# Restart both
# Email sends — DB shows 'sent', ES indexed
```

---

## Concurrency

`WORKER_CONCURRENCY=5` means BullMQ runs up to 5 job processor functions simultaneously within one worker process.

Multiple worker processes can run in parallel (e.g., 3 × `npm run worker`). All share Redis (queue state, rate limits) and PostgreSQL (email state). The atomic DB transition ensures no duplicate sends even with N workers × C concurrency.

---

## Load Handling (1000-Email Scenario)

```
1000 emails enqueued with:
  startTime: now
  delayBetweenEmails: 2s
  hourlyLimit: 100

Result:
  Emails 1–100:   delivered in first hour
  Emails 101–200: rescheduled to hour+1
  Emails 201–300: rescheduled to hour+2
  ...
  
BullMQ handles the delayed queue.
5 concurrent workers consume at most 1 job / 2s globally (MIN_EMAIL_DELAY_MS).
Redis INCR is the arbiter — no in-memory coordination needed.
```

**Trade-offs:**
- Recipient ordering is best-effort: BullMQ processes delayed jobs by timestamp. Under high concurrency, two jobs due at the same millisecond may process in any order.
- Rate-limited jobs use `Date.now()` when rescheduled — slight drift from original order is possible and documented.

---

## Elasticsearch

**Index:** `emails`

**Indexed on:** schedule, send, failure (eventual consistency — ES failures don't fail the email send)

**Search supports:**
- Full-text: recipient, subject, body, sender (fuzzy matching)
- Filters: status, sender email, date range (scheduledAt)

**Search endpoint:**
```
GET /api/emails/search?q=hello&status=sent&from=2024-01-01&to=2024-12-31&page=1&limit=20
```

---

## Slack Integration

1. User clicks **Connect Slack** → API returns Slack authorization URL
2. User authorizes → Slack redirects to `/api/slack/callback`
3. `accessToken` is stored in `slack_connections` table (never exposed to frontend)
4. When a sender's hourly limit is hit, the worker calls `chat.postMessage`
5. Redis key `slack-alert:{senderId}:{YYYY-MM-DD-HH}` with `SET NX` ensures at most one alert per sender per hour

If Slack is not connected or the API call fails, the worker continues normally — Slack is non-critical path.

---

## Security

- **HTTP-only cookies** for JWT — not accessible from JavaScript
- **Helmet** — sets security headers
- **CORS** — restricted to `FRONTEND_URL`
- **express-rate-limit** — 200 req/15min global on `/api`
- **Zod validation** — every request body validated server-side
- **Ownership checks** — sender must belong to authenticated user
- **Secrets** — never committed to Git; `.env` is gitignored
- **Credential redaction** — Pino logger redacts passwords, tokens, secrets
- **SMTP credentials** — never exposed in API responses

---

## Testing

```bash
# Unit tests (no infrastructure)
npm test

# Integration tests (requires Docker infrastructure)
RUN_INTEGRATION_TESTS=true npm test
```

**Critical tests:**
- `idempotency.test.js` — same job processed twice → only 1 send
- `campaigns.test.js` — validation, auth, dedup, ownership checks
- `rateLimitService.test.js` — hour boundary calculations

---

## Demo Instructions (5-Minute Demo)

1. **Start infrastructure:** `docker compose up -d`
2. **Start API:** `cd backend && npm run dev`
3. **Start Worker:** `cd backend && npm run worker` (new terminal)
4. **Start Frontend:** `cd frontend && npm run dev`
5. **Login** at http://localhost:5173 with Google OAuth
6. **Settings** → Add a Sender (auto-gets Ethereal account)
7. **Compose** → Upload a CSV → Set start time 1 min from now → Schedule
8. **Bull Board** at http://localhost:3001/admin/queues → watch delayed job become active
9. **Scheduled tab** → watch status change: `scheduled → processing → sent`
10. **Sent tab** → click **View Email** → opens Ethereal preview
11. **Search** → type a keyword → Elasticsearch results appear
12. **Restart demo** → stop worker → wait → restart → job completes
13. **Slack** → Connect → trigger rate limit → receive Slack message

---

## Assumptions & Trade-offs

| Decision | Rationale |
|---|---|
| BullMQ job ID = emailId | Prevents duplicate BullMQ jobs for same email on retry |
| ES failure doesn't fail email | Email delivery is more critical than search index consistency |
| Slack alert to #general | Simplest default; production would let user pick channel |
| No email cancellation API | Out of scope; would need BullMQ job removal |
| Rate limit counter uses UTC hour | Consistent across timezones and server locations |
| `processing` emails not retried on startup | Worker stall detection handles these automatically |
