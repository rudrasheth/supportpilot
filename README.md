# SupportPilot

An AI support chatbot any website can add with one line of code. It answers only from your own
documents, cites its sources, and when it isn't sure it says so and offers a human instead of
guessing.

```html
<script src="https://your-api.example.com/widget.js" data-site-key="sp_…"></script>
```

## What it does

- **Knowledge** — upload PDF, TXT or Markdown (up to 5 MB) or paste text. Each document is split
  into chunks and embedded in the background; its status goes `processing → ready | failed`.
- **Answers with sources** — a question is embedded, matched against that bot's chunks, and answered
  by the LLM only from the best matches, streamed word by word with `[1]`-style citations.
- **Knows when it doesn't know** — below the bot's confidence threshold (default 0.72) it gives a
  fixed fallback instead of calling the LLM, and logs the question as **unanswered**.
- **Closes the loop** — the Unanswered inbox lists gaps, most asked first; **Add as FAQ** turns your
  answer into a new knowledge document so the bot answers it next time.
- **Human handoff and ratings** — visitors can leave their email for a person, and rate answers 👍/👎.
- **Dashboard** — multiple bots per account; Overview charts (7 / 30 days), Playground, Conversations
  with full transcripts, Unanswered, Handoffs, Install snippet with allowed domains, Settings, and an
  Account page (name, password, delete account).
- **Widget** — vanilla JS, ~17 KB, rendered in a Shadow DOM so the host page's CSS can't break it
  (and it can't break the host page). It only works on the domains you allow.

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Bot owner"]
    D["Dashboard<br/>React · Vite"]
  end
  subgraph Site["Any customer website"]
    W["widget.js<br/>Shadow DOM"]
  end

  subgraph API["Express API · Node 20"]
    direction TB
    DA["Dashboard API<br/>/api/auth · /api/bots<br/>cookie session · CSRF check"]
    WA["Widget API<br/>/api/widget<br/>site key + allowed domains"]
    subgraph Services
      direction LR
      ING["Ingestion<br/>extract → chunk → embed"]
      RET["Retrieval<br/>vector search"]
      CHAT["Answering<br/>threshold → LLM → SSE"]
      INBOX["Inbox · Analytics"]
    end
    DA --> ING & CHAT & INBOX
    WA --> CHAT
    CHAT --> RET
  end

  DB[("MongoDB Atlas<br/>documents · chunks + vectors<br/>conversations · inbox")]
  LLM["Gemini<br/>embeddings + chat<br/>(or mock provider)"]

  D -- "JSON / SSE" --> DA
  W -- "JSON / SSE" --> WA
  ING --> DB
  RET --> DB
  INBOX --> DB
  ING -- embed --> LLM
  CHAT -- "embed + stream" --> LLM
```

How a visitor's question is answered:

```mermaid
flowchart LR
  Q["Visitor asks<br/>in the widget"] --> O{"Site allowed<br/>for this bot?"}
  O -- no --> X["403"]
  O -- yes --> E["Embed the question"]
  E --> S["Find the 5 closest<br/>chunks of this bot"]
  S --> T{"Best score ≥<br/>confidence threshold?"}
  T -- yes --> G["LLM answers from those<br/>chunks only, streamed<br/>with [1] citations"]
  T -- no --> F["Fallback: 'not sure'<br/>+ offer a human"]
  F --> U["Logged in Unanswered"]
  U -- "Add as FAQ" --> K["New knowledge document"]
  G --> R["Visitor rates 👍 / 👎"]
```

More diagrams (document processing, the full request sequence, the data model) and the security
model are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Quick start

Requirements: Node 20+ (see `.nvmrc`) and a MongoDB Atlas cluster (the free M0 tier is enough).

```bash
npm install
cp server/.env.example server/.env    # fill in MONGODB_URI and JWT_SECRET
npm run dev                           # API on http://localhost:4000
npm run dev:client                    # dashboard on http://localhost:5173
```

No Gemini key yet? Set `LLM_PROVIDER=mock` and `VECTOR_STRATEGY=local`: answers come from a
deterministic fake model and in-process vector search, so everything runs offline. For real
answers, get a free key at <https://aistudio.google.com/apikey>, set `LLM_PROVIDER=gemini`, and
create the Atlas Vector Search index from [`docs/atlas-vector-index.json`](docs/atlas-vector-index.json)
(collection `chunks`, index name `chunk_vector_index`).

### Try the widget on a demo site

1. Sign up at <http://localhost:5173>, create a bot, and upload the three files in `demo/knowledge/`.
2. Copy the bot's site key from **Install** and put it in `demo/index.html`'s `<script>` tag.
3. `npm run build --workspace widget` (the API serves `widget/dist/widget.js` at `/widget.js`).
4. `npm run demo` and open <http://localhost:5500> — the Chai & Code Café site with the widget.
   `localhost` is always allowed while `NODE_ENV=development`.

## Configuration

Server (`server/.env`, validated at startup — the server refuses to start and lists every problem):

| Variable            | Default                 | Purpose                                                        |
| ------------------- | ----------------------- | -------------------------------------------------------------- |
| `NODE_ENV`          | `production`            | `development` for local work; production hides stack traces    |
| `PORT`              | `4000`                  | API port                                                       |
| `TRUST_PROXY`       | `0`                     | Reverse-proxy hops to trust for client IPs (1 on Render/Fly)   |
| `MONGODB_URI`       | —                       | **Required.** Atlas connection string                          |
| `JWT_SECRET`        | —                       | **Required.** ≥ 32 random characters; signs the session cookie |
| `JWT_EXPIRES_IN`    | `7d`                    | Session length (`m`, `h` or `d`)                               |
| `CLIENT_ORIGIN`     | `http://localhost:5173` | Dashboard origin for CORS and the CSRF origin check            |
| `LLM_PROVIDER`      | `gemini`                | `gemini` or `mock`                                             |
| `GEMINI_API_KEY`    | —                       | Required when `LLM_PROVIDER=gemini`                            |
| `CHAT_MODEL`        | `gemini-2.5-flash`      | Answering model                                                |
| `EMBEDDING_MODEL`   | `gemini-embedding-001`  | Embedding model                                                |
| `EMBEDDING_DIM`     | `768`                   | Must match `numDimensions` in the Atlas index                  |
| `VECTOR_STRATEGY`   | `atlas`                 | `atlas` (`$vectorSearch`) or `local` (in-process cosine)       |
| `VECTOR_INDEX_NAME` | `chunk_vector_index`    | Atlas Vector Search index name                                 |

Dashboard (`client/.env.local`, optional): `VITE_WIDGET_URL` (URL shown in the install snippet) and
`VITE_DEMO_SITE_KEY` (runs the live widget on the landing page).

## Scripts

| Command                     | What it does                                        |
| --------------------------- | --------------------------------------------------- |
| `npm run dev`               | API with auto-reload                                |
| `npm run dev:client`        | Dashboard (Vite, proxies `/api` to `:4000`)         |
| `npm run demo`              | Demo café site on `:5500`                           |
| `npm test`                  | Server (Jest), dashboard (Vitest) and widget suites |
| `npm run build`             | Builds the dashboard and the widget                 |
| `npm run lint`              | ESLint                                              |
| `npm run format` / `:check` | Prettier write / check                              |

## Project layout

```
server/   Express API, MongoDB models, ingestion, retrieval, LLM providers   (Jest + Supertest)
client/   React dashboard — Vite, React Router, TanStack Query, CSS Modules  (Vitest + RTL)
widget/   Embeddable chat widget — vanilla JS, built to one IIFE file        (Vitest)
demo/     Static café site and sample knowledge files
docs/     Architecture, API, testing, Atlas index definition
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — how the pieces fit, with diagrams
- [API reference](docs/API.md) — every endpoint, request and response
- [Testing](docs/TESTING.md) — automated suites and a manual checklist
- [AI development log](docs/CODE0_LOG.md)

## Known limitations and next steps

- No bot switcher in the sidebar; switch bots from **All bots**.
- Documents can't be previewed, renamed or replaced — delete and upload again.
- No search or export for conversations; handoffs are answered by email outside the app.
- Widget position, size and button text are fixed; only the accent colour is configurable.
- Analytics days are bucketed in UTC.
