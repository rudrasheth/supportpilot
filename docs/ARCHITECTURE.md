# Architecture

SupportPilot is one npm workspace repo with three deployable parts and one database.

| Part      | What it is                                               | Talks to                       |
| --------- | -------------------------------------------------------- | ------------------------------ |
| `server/` | Express 4 API (Node 20, ESM), Mongoose 9, zod validation | MongoDB Atlas, Gemini          |
| `client/` | React dashboard (Vite, React Router 6, TanStack Query 5) | `/api/*` with a session cookie |
| `widget/` | Vanilla-JS widget, built to a single IIFE (`widget.js`)  | `/api/widget/*`, no cookies    |

## System overview

```mermaid
flowchart LR
  subgraph Owner["Bot owner's browser"]
    D["Dashboard<br/>(React, :5173)"]
  end
  subgraph Site["Customer website"]
    W["widget.js<br/>(Shadow DOM)"]
  end

  subgraph API["Express API (:4000)"]
    direction TB
    DA["/api/auth, /api/bots/*<br/>cookie session · CORS = dashboard only<br/>CSRF origin check"]
    WA["/api/widget/*<br/>CORS * · siteKey + allowed Origin<br/>per-visitor rate limits"]
    WS["GET /widget.js"]
    SV["Services<br/>ingestion · retrieval · chat · analytics"]
    DA --> SV
    WA --> SV
  end

  D -- "JSON + SSE (playground)" --> DA
  W -- "load script" --> WS
  W -- "JSON + SSE (chat)" --> WA
  SV -- "documents, chunks + vectors,<br/>conversations, inbox" --> DB[("MongoDB Atlas<br/>+ Vector Search")]
  SV -- "embeddings, streamed answers" --> LLM["Gemini<br/>(or mock provider)"]
```

The two API surfaces are deliberately separate. `app.js` mounts the widget API **before** the
dashboard's credentialed CORS, cookie parser and CSRF check, because the widget is called from
other people's websites by design and never uses cookies.

## Server layers

`routes → middleware (auth, ownership, validation, rate limits) → controllers → services → models`

- **Routes** only wire middleware; every input passes a zod schema in `validators/` first, and the
  validated result is on `req.validated`.
- **Ownership** is one query: `loadOwnedBot` finds `{ _id: botId, owner: user }`, so another user's
  bot and a missing bot are both a 404. Every inbox and document query is then scoped by that bot.
- **Errors** are thrown as `ApiError` and turned by one `errorHandler` into
  `{ error: { code, message, details? } }`.
- **Swappable providers**: `services/llm/provider.js` returns Gemini or a deterministic mock
  (`LLM_PROVIDER`); `services/retrieval/index.js` returns Atlas `$vectorSearch` or in-process
  cosine (`VECTOR_STRATEGY`). Tests use mock + local, so they need no network.

## Ingesting a document

```mermaid
flowchart TD
  U["POST /api/bots/:botId/documents<br/>(PDF / TXT / MD ≤ 5 MB)<br/>or POST …/documents/text"] --> C["Document created<br/>status = processing"]
  C --> R["202 returned immediately"]
  C -. "setImmediate (after the response)" .-> X["Extract text<br/>pdf-parse / UTF-8"]
  X --> K["Chunk<br/>~800 chars, 150 overlap"]
  K --> E["Embed chunks<br/>RETRIEVAL_DOCUMENT, batches of 100"]
  E --> S["Insert Chunk docs<br/>(text + embedding)"]
  S --> OK["status = ready<br/>charCount, chunkCount"]
  X & K & E & S -- "any error" --> F["delete partial chunks<br/>status = failed + message"]
  OK -- "document deleted meanwhile" --> G["remove its chunks"]
```

The dashboard polls the document list while anything is `processing`. "Add as FAQ" on an
unanswered question goes through the same path, as a pasted `Q: … A: …` document.

## Answering a question (widget)

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitor (widget)
  participant A as API /api/widget/chat
  participant L as LLM provider
  participant DB as MongoDB

  V->>A: POST { siteKey, visitorId, conversationId?, question }
  A->>DB: find bot by siteKey
  A->>A: Origin hostname in allowedDomains? (else 403)
  A->>L: embed question (RETRIEVAL_QUERY)
  A->>DB: vector search this bot's chunks (top 5)
  A->>A: top score ≥ bot.confidenceThreshold?
  alt confident
    A->>L: stream chat (system prompt + numbered sources + last 6 turns)
    L-->>A: first token (a failure here is still a plain 502)
    A-->>V: SSE sources → token… → done { answered: true, messageId }
  else not confident
    A-->>V: SSE sources [] → fallback text → done { answered: false, handoff: true }
    A->>DB: upsert UnansweredQuestion (occurrences +1, reopen)
  end
  A->>DB: save user + assistant Messages, update Conversation
  opt visitor rates or asks for a human
    V->>A: POST /feedback { messageId, rating } · POST /handoff { email, message }
  end
```

Key choices:

- **The threshold decides, not the model.** Below the bot's `confidenceThreshold` (default 0.72,
  adjustable in Settings) the LLM isn't called at all, so it can't make something up, and the
  question shows up in the Unanswered inbox.
- **Scores are comparable across strategies.** In-memory cosine is mapped to `(1 + cos) / 2`, the
  same scale as Atlas's `vectorSearchScore`, so one threshold works for both.
- **Fail before streaming.** `primeStream` waits for the model's first token before SSE headers go
  out, so an LLM outage is a normal JSON 502, not a half-open stream.
- **The playground** uses the same `prepareAnswer` + `streamAnswer` code but keeps history in the
  browser and saves nothing.

## The widget

- One `<script data-site-key="sp_…">` tag. It reads its API base from its own `src`, fetches
  `/api/widget/config/:siteKey` (name, greeting, accent colour only) and renders into a
  **Shadow DOM** whose styles start from `all: initial`, so the host page and the widget can't
  restyle each other.
- All text is inserted with `textContent` (no `innerHTML`), so bot answers and document snippets
  can't inject markup.
- A random `visitorId` and the current `conversationId` live in `localStorage` (the widget still
  works without it).

## Security model

| Concern                   | How it's handled                                                                                                |
| ------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Passwords                 | bcrypt (cost 12), max 72 bytes; unknown email and wrong password take the same time and give one 401            |
| Sessions                  | JWT (HS256 pinned) in an `httpOnly`, `SameSite=Lax` cookie; `__Host-` + `Secure` in production                  |
| Revocation                | `tokenVersion` on the user is in every token; logout and password change bump it                                |
| CSRF                      | SameSite=Lax plus `requireTrustedOrigin`: state-changing dashboard requests must come from `CLIENT_ORIGIN`      |
| Someone else's bot        | Ownership checked in the query (`loadOwnedBot`) → 404                                                           |
| Embedding a bot elsewhere | Widget requests need the browser `Origin` to match the bot's allowed domains (localhost only in dev)            |
| Abuse / cost              | Rate limits: API 300/15 min; failed auth 10/15 min; widget 60/min; chat 20/min per siteKey+IP; handoff 5/15 min |
| Mass assignment           | zod schemas strip unknown fields (no setting `owner` or `siteKey` from a body)                                  |
| Headers                   | `helmet`; JSON body limit 100 KB (16 KB on the widget API)                                                      |

## Data model

```mermaid
erDiagram
  USER ||--o{ BOT : owns
  BOT ||--o{ DOCUMENT : "knows"
  DOCUMENT ||--o{ CHUNK : "split into"
  BOT ||--o{ CONVERSATION : has
  CONVERSATION ||--o{ MESSAGE : contains
  MESSAGE ||--o| FEEDBACK : "rated by"
  BOT ||--o{ UNANSWERED_QUESTION : logs
  BOT ||--o{ HANDOFF : receives
  CONVERSATION |o--o{ HANDOFF : "from"

  USER {
    string name
    string email UK
    string passwordHash
    number tokenVersion
  }
  BOT {
    ObjectId owner FK
    string name
    string greeting
    string siteKey UK
    string_array allowedDomains
    number confidenceThreshold
    string accentColor
  }
  DOCUMENT {
    ObjectId bot FK
    string title
    string sourceType
    string status
    number chunkCount
    string error
  }
  CHUNK {
    ObjectId bot FK
    ObjectId document FK
    string text
    number_array embedding
    number position
  }
  CONVERSATION {
    ObjectId bot FK
    string visitorId
    string origin
    date startedAt
    date lastMessageAt
    number messageCount
  }
  MESSAGE {
    ObjectId conversation FK
    ObjectId bot FK
    string role
    string content
    boolean answered
    number latencyMs
    array sources
  }
  FEEDBACK {
    ObjectId message FK
    ObjectId bot FK
    string rating
    string comment
  }
  UNANSWERED_QUESTION {
    ObjectId bot FK
    string question
    string normalizedQuestion
    string status
    number occurrences
    date lastAskedAt
  }
  HANDOFF {
    ObjectId bot FK
    ObjectId conversation FK
    string email
    string message
    string status
  }
```

- `Chunk.bot` is denormalised so vector search can filter by bot in one stage (see
  `docs/atlas-vector-index.json`, which declares `bot` as a filter field).
- `Message.bot` is denormalised for the analytics aggregation (`{ bot, role, createdAt }` index).
- `UnansweredQuestion` is unique on `{ bot, normalizedQuestion }`, so repeats increment one row.
- Deletes go children first (chunks → documents → messages → conversations, feedback, unanswered,
  handoffs → bot → user), so a failure part-way leaves a retryable parent, never orphans.

## Dashboard

- **Server state** lives in TanStack Query (keys in `lib/queryKeys.js`); there is no global store.
  Logging out or deleting the account clears the whole cache.
- **Routing**: `/bots/:botId/*` pages sit under `BotLayout`, which loads the bot once and hands it
  down through outlet context (`useBot()`).
- **Styling**: CSS Modules over design tokens in `styles/tokens.css` (light "Day desk" and dark
  "Night shift" themes). Recharts is lazy-loaded so only the Overview page pays for it.
- **Accessibility**: skip link, focus moves to the page on navigation, labelled fields with
  `aria-invalid` / `aria-describedby`, charts paired with a data table.
