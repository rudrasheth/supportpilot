# SupportPilot

An AI support chatbot any website can add with one line of code — it answers only from your own
documents, shows its sources, and says "I don't know" (and offers a human) when it isn't sure.

> Work in progress. The full README (setup, architecture, design decisions) lands in Phase 8.

## Quick start (so far)

```bash
npm install
cp server/.env.example server/.env   # then fill in MONGODB_URI and JWT_SECRET
npm run dev                          # API on http://localhost:4000
npm test
```

See [docs/CODE0_LOG.md](docs/CODE0_LOG.md) for the AI-assisted development log.
