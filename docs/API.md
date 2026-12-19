# API reference

Base URL: `http://localhost:4000` in development. All bodies are JSON unless noted. Every request
body, query and path parameter is validated with zod; unknown body fields are dropped.

## Conventions

**Dashboard API** (`/api/auth`, `/api/bots`): authenticated by the `sp_session` cookie
(`__Host-sp_session` in production), set by signup/login. Only the dashboard origin
(`CLIENT_ORIGIN`) may call it from a browser: CORS is credentialed for that origin only, and
state-changing requests with any other `Origin` get `403`.

**Widget API** (`/api/widget`): no cookies, CORS `*`. Every request carries the bot's public
`siteKey` (`sp_` + 32 characters), and the browser's `Origin` hostname must be one of the bot's
`allowedDomains` (`localhost` / `127.0.0.1` are also accepted when `NODE_ENV=development`).

**Errors** always look like:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are invalid",
    "details": [{ "path": "email", "message": "must be a valid email" }]
  }
}
```

| Status | `code`                                                          | When                                                        |
| ------ | --------------------------------------------------------------- | ----------------------------------------------------------- |
| 400    | `VALIDATION_ERROR`, `INVALID_ID`, `INVALID_JSON`, `BAD_REQUEST` | Bad input; `details` lists fields where it can              |
| 401    | `UNAUTHORIZED`                                                  | No/expired/revoked session, or wrong login                  |
| 403    | `FORBIDDEN`                                                     | Untrusted dashboard origin, or widget on a non-allowed site |
| 404    | `NOT_FOUND`                                                     | Missing — or belonging to another user (indistinguishable)  |
| 409    | `CONFLICT`                                                      | Email already registered                                    |
| 413    | `PAYLOAD_TOO_LARGE`                                             | JSON over 100 KB (16 KB widget) or file over 5 MB           |
| 429    | `RATE_LIMITED`                                                  | See rate limits below                                       |
| 502    | `UPSTREAM_ERROR`                                                | The LLM / embedding service failed                          |
| 500    | `INTERNAL_ERROR`                                                | Anything else (details are logged, never returned)          |

**Rate limits** (per IP unless noted; `RateLimit` headers per draft-7): whole API 300 / 15 min;
failed signup, login, password change or account deletion 10 / 15 min (successes don't count);
widget 60 / min; widget chat 20 / min per siteKey + IP; handoff 5 / 15 min.

**Streaming answers** (playground and widget chat) use Server-Sent Events, in this order:

| Event     | Data                                                                                                  |
| --------- | ----------------------------------------------------------------------------------------------------- |
| `sources` | `{ sources: [{ number, documentTitle, snippet, score }], conversationId? }` — `[]` when not answering |
| `token`   | `{ text }` — repeated; concatenate for the answer                                                     |
| `done`    | `{ answered, handoff, conversationId?, messageId? }` — `handoff: true` means offer a human            |
| `error`   | `{ code, message }` — the model failed mid-answer                                                     |

Failures before the first token (validation, embedding or LLM down) are ordinary JSON errors, not
SSE.

## Health

| Method | Path          | Response                                                                                       |
| ------ | ------------- | ---------------------------------------------------------------------------------------------- |
| GET    | `/api/health` | `200 { status: "ok", db: "connected", uptime, timestamp }`, or `503` with `status: "degraded"` |

## Auth and account — `/api/auth`

| Method | Path        | Auth | Body                                       | Response                                                                                                                                      |
| ------ | ----------- | ---- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/signup`   | —    | `{ name ≤80, email, password 8–72 bytes }` | `201 { user }` + session cookie; `409` if the email exists                                                                                    |
| POST   | `/login`    | —    | `{ email, password }`                      | `200 { user }` + cookie; one `401` for any wrong credential                                                                                   |
| POST   | `/logout`   | —    | —                                          | `204`; clears the cookie and revokes every session                                                                                            |
| GET    | `/me`       | ✓    | —                                          | `200 { user }`                                                                                                                                |
| PATCH  | `/me`       | ✓    | `{ name }`                                 | `200 { user }`                                                                                                                                |
| POST   | `/password` | ✓    | `{ currentPassword, newPassword }`         | `200 { user }` + a fresh cookie; all other sessions are revoked. Wrong current password → `400` with `details: [{ path: "currentPassword" }]` |
| DELETE | `/me`       | ✓    | `{ password }`                             | `204`; deletes the user, their bots and all bot data, clears the cookie. Wrong password → `400`                                               |

`user` is `{ id, name, email, createdAt, updatedAt }` — the password hash and token version are
never serialised.

## Bots — `/api/bots`

All require a session; `:botId` must belong to the caller (otherwise `404`).

| Method | Path                      | Body / query                                                                                | Response                                                          |
| ------ | ------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| GET    | `/`                       | —                                                                                           | `{ bots }`, newest first                                          |
| POST   | `/`                       | `{ name ≤60, greeting? ≤280, allowedDomains? ≤20, confidenceThreshold? 0–1, accentColor? }` | `201 { bot }`                                                     |
| GET    | `/:botId`                 | —                                                                                           | `{ bot }`                                                         |
| PATCH  | `/:botId`                 | any of the create fields (at least one)                                                     | `{ bot }`                                                         |
| DELETE | `/:botId`                 | —                                                                                           | `204`; deletes documents, chunks and all activity                 |
| POST   | `/:botId/rotate-key`      | —                                                                                           | `{ bot }` with a new `siteKey`; the old one stops working at once |
| POST   | `/:botId/playground/chat` | `{ question ≤500, history?: [{ role, content }] ≤6 }`                                       | SSE (see above); nothing is saved                                 |

`bot` is `{ id, name, greeting, siteKey, allowedDomains, confidenceThreshold, accentColor, createdAt, updatedAt }`.
`accentColor` is one of `signal | moss | ochre | ink | oxblood`. `allowedDomains` entries may be
pasted URLs; they are stored as bare hostnames (`https://Shop.example.com/menu` → `shop.example.com`).

### Documents — `/api/bots/:botId/documents`

| Method | Path      | Body                                                                         | Response                                       |
| ------ | --------- | ---------------------------------------------------------------------------- | ---------------------------------------------- |
| GET    | `/`       | —                                                                            | `{ documents }`, newest first                  |
| POST   | `/`       | `multipart/form-data`: `file` (`.pdf`, `.txt`, `.md`, ≤ 5 MB), `title?` ≤120 | `202 { document }` with `status: "processing"` |
| POST   | `/text`   | `{ title ≤120, text ≤90 000 chars }`                                         | `202 { document }`                             |
| DELETE | `/:docId` | —                                                                            | `204`; removes its chunks too                  |

`document` is `{ id, title, sourceType, status: processing|ready|failed, charCount, chunkCount, error?, createdAt }`.
Poll the list until `status` leaves `processing`.

### Inbox and analytics — `/api/bots/:botId`

| Method | Path                             | Body / query                       | Response                                                                                                      |
| ------ | -------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| GET    | `/stats`                         | `?range=7d\|30d` (default `7d`)    | `{ range, since, totals, daily, topUnanswered }`                                                              |
| GET    | `/conversations`                 | `?page=1&limit=20` (limit ≤100)    | `{ conversations, page, limit, total, pages }`                                                                |
| GET    | `/conversations/:conversationId` | —                                  | `{ conversation, messages }`, each message with its `rating` (or `null`)                                      |
| GET    | `/unanswered`                    | `?status=open\|resolved`           | `{ questions }` (≤200, most recent first)                                                                     |
| PATCH  | `/unanswered/:questionId`        | `{ status }` or `{ answer ≤4000 }` | `{ question, document? }` — with `answer`, a `FAQ: <question>` document is ingested and the question resolved |
| GET    | `/handoffs`                      | `?status=new\|contacted`           | `{ handoffs }`                                                                                                |
| PATCH  | `/handoffs/:handoffId`           | `{ status: new\|contacted }`       | `{ handoff }`                                                                                                 |
| GET    | `/feedback`                      | `?rating=up\|down`                 | `{ feedback }`                                                                                                |

`totals` = `{ conversations, questions, answered, unanswered, answerRate, avgLatencyMs, ratings: { up, down, helpfulRate }, handoffs, openUnanswered }`
(rates are `null` when there is nothing to divide). `daily` has one row per UTC day, including
empty days: `{ date: "YYYY-MM-DD", conversations, answered, unanswered }`.

## Widget — `/api/widget`

| Method | Path               | Body                                                                          | Response                                                                     |
| ------ | ------------------ | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| GET    | `/config/:siteKey` | —                                                                             | `{ bot: { name, greeting, accentColor } }`                                   |
| POST   | `/chat`            | `{ siteKey, visitorId (8–64 [A-Za-z0-9_-]), conversationId?, question ≤500 }` | SSE; `sources` and `done` carry `conversationId`, `done` carries `messageId` |
| POST   | `/feedback`        | `{ siteKey, messageId, rating: up\|down, comment? ≤500 }`                     | `{ feedback: { id, rating } }`                                               |
| POST   | `/handoff`         | `{ siteKey, conversationId?, email, message ≤2000 }`                          | `201 { handoff: { id, status } }`                                            |

Unknown `siteKey` → `404`; missing or non-allowed `Origin` → `403`. A `conversationId` that doesn't
belong to this bot and visitor silently starts a new conversation.

## The script

| Method | Path         | Response                                                                                                                                       |
| ------ | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/widget.js` | The built widget (`widget/dist/widget.js`), served cross-origin. Embed with `<script src=".../widget.js" data-site-key="sp_…" async></script>` |
