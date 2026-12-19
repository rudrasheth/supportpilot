# Demo site: Chai & Code Café

A small, believable café website with the SupportPilot widget embedded, for trying the product end
to end and for the demo video.

## Run it

1. **Start the API** (from the repo root): fill in `server/.env`, then `npm run build` (builds the
   widget) and `npm run dev`.
2. **Create the bot**: open the dashboard (`npm run dev:client` → http://localhost:5173), sign up,
   create a bot, and upload the three files in [`knowledge/`](knowledge/). Wait until each shows
   **ready**.
3. **Paste the site key**: copy it from the bot's **Install** tab into `data-site-key` near the
   bottom of [`index.html`](index.html). (localhost is always allowed while `NODE_ENV=development`;
   for a real domain, add it under Install → Allowed domains.)
4. **Serve the site**: `npm run demo`, then open http://localhost:5500 and press **ASK**.

## Questions that make a good demo

| Ask                                          | What should happen                                             |
| -------------------------------------------- | -------------------------------------------------------------- |
| What time do you open on Sunday?             | Answers "9 am" with a footnote to the FAQ                      |
| Do you have vegan food?                      | Names the millet bowl, cites the menu                          |
| Can I bring my dog?                          | Outdoor seating only, cites the FAQ                            |
| How much is the deposit for a group booking? | ₹500, cites the policies                                       |
| Do you sell bicycles?                        | "I'm not sure…" + the email form; appears under **Unanswered** |
| Do you cater weddings?                       | Same fallback; leave an email → appears under **Handoffs**     |

Then rate an answer, and open the dashboard to see the conversation, the unanswered question
(try **Add as FAQ**) and the handoff request.
