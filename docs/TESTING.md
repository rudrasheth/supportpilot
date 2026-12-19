# Testing

## Automated suites

```bash
npm test                          # all three workspaces
npm test --workspace server       # Jest + Supertest
npm test --workspace client       # Vitest + React Testing Library (jsdom)
npm test --workspace widget       # Vitest (jsdom)
```

No network or secrets are needed. The server suite starts an in-memory MongoDB
(`mongodb-memory-server`, in Jest's global setup; each test file gets its own database) and runs
with `LLM_PROVIDER=mock` and `VECTOR_STRATEGY=local`, so embeddings and answers are deterministic.
The first run downloads a MongoDB binary, which takes a minute.

| Suite  | Tests | What it covers                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| server | 162   | Env parsing; auth (signup, login, timing-safe 401, cookies, revocation, account rename / password change / delete, rate limit); bot CRUD and ownership isolation; domain normalisation; document upload/paste, extraction, chunking, failure handling; retrieval, threshold decision, prompt building; playground and widget SSE chat, origin allow-list, feedback, handoff, unanswered logging, Add as FAQ; inbox; analytics series and totals; `/widget.js` |
| client | 27    | Login form validation and errors; Account page (rename, password rules, two-step delete); Unanswered → Add as FAQ; chat message rendering with citations; document list states; SSE parser; chart figures and their table view                                                                                                                                                                                                                                |
| widget | 9     | `[n]` footnotes and HTML kept as plain text; SSE parsing across chunks; launcher open / focus / Escape; greeting; streamed answer with sources and rating buttons; handoff form; friendly errors; no cookies sent                                                                                                                                                                                                                                             |

Known noise: Jest sometimes prints "A worker process has failed to exit gracefully" after all
tests have passed. It doesn't fail the run.

Also run before pushing (CI runs the same):

```bash
npm run lint
npm run format:check
npm run build
```

## Manual checklist

Start the API (`npm run dev`), the dashboard (`npm run dev:client`) and, for the widget, the demo
site (`npm run demo`). Sample knowledge is in `demo/knowledge/` (`faq.md`, `menu.md`,
`policies.txt`).

### Account

- [ ] Sign up → you land on **All bots**. Log out, log back in.
- [ ] Wrong password on login → "Invalid email or password".
- [ ] **Account** (sidebar): change your name → it saves and persists after a reload.
- [ ] Change password with a wrong current password → error under that field, still logged in.
- [ ] Change password properly → a second browser logged in as you is signed out; the new
      password works.
- [ ] Delete account → needs your password and a second click; you land on the home page and can't
      log in again.

### Bot and knowledge

- [ ] Create a bot → you're taken to **Knowledge**.
- [ ] Upload the three demo files → each shows `processing`, then `ready` with a chunk count.
- [ ] Upload an unsupported file (e.g. `.docx`) or one over 5 MB → a clear error.
- [ ] Delete a document → it disappears.

### Answers

In **Playground**:

| Ask                                 | Expect                                   |
| ----------------------------------- | ---------------------------------------- |
| What time do you open on Sunday?    | The Sunday hours, citing `faq.md`        |
| How much is masala chai?            | Prices from `menu.md`                    |
| What payment methods do you accept? | From `policies.txt`                      |
| Do you sell bicycles?               | The "I'm not sure…" fallback, no sources |

- [ ] Answers stream in; `[1]` citations open the matching source snippet.
- [ ] With the mock provider every answer is "According to our information:" followed by the first
      matching passage and `[1]`, so judge the sources and the fallback, not the prose. Set
      `LLM_PROVIDER=gemini` for real answers.

### Inbox

- [ ] Ask the bicycle question from the widget twice → **Unanswered** shows it with ×2.
- [ ] **Add as FAQ** with an answer → "Added to knowledge" toast, a `FAQ: …` document appears in
      Knowledge, and asking again now gets that answer.
- [ ] **Mark resolved** / **Reopen** move it between tabs.
- [ ] Widget conversations appear in **Conversations** with a full transcript and ratings.
- [ ] **Overview** shows the 7- and 30-day charts and totals; the table view matches the chart.

### Widget

- [ ] **Install**: copy the snippet; paste the site key into `demo/index.html`; run
      `npm run build --workspace widget` and `npm run demo`.
- [ ] The **ASK** button opens the panel with the bot's name, greeting and accent colour.
- [ ] Ask a question → streamed answer with sources; 👍 / 👎 shows up under **Handoffs → Ratings**.
- [ ] An unanswerable question offers the email form → the request appears in **Handoffs**;
      mark it contacted.
- [ ] `Esc` and the close button close it; the conversation is still there when reopened.
- [ ] With `NODE_ENV=production` (or from a domain not in **Allowed domains**) the widget is refused.
- [ ] **Rotate key** in Install → the old snippet stops working.

### General

- [ ] Theme toggle (Day desk / Night shift) on every page.
- [ ] Narrow the window below 860 px → the sidebar becomes a menu.
- [ ] Keyboard only: the skip link, then tab through a page; focus is always visible.
