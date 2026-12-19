# SupportPilot Testing Guide

## 🎯 Overview

SupportPilot is an AI-powered support chatbot platform that websites can embed with one line of code. The bot answers questions using only your uploaded documents.

**Current Status:** ✅ Fully functional with mock LLM provider
**Services Running:**

- Backend API: http://localhost:4000
- Frontend Dashboard: http://localhost:5173
- Demo Site: http://localhost:5500 (run with `npm run demo`)

---

## 📋 Completed Features

### ✅ 1. Authentication System

- **Sign Up** - Create new user account
- **Login** - JWT-based authentication with secure HTTP-only cookies
- **Session Management** - 7-day sessions (configurable)
- **Protected Routes** - Dashboard requires authentication

### ✅ 2. Bot Management

- **Create Bot** - Set up new chatbot instances
- **Configure Bot** - Customize bot name, greeting, fallback messages
- **Site Key Generation** - Unique key for each bot to embed on websites
- **Domain Whitelist** - Control which domains can use your bot
- **Bot Settings** - Manage bot behavior and appearance

### ✅ 3. Knowledge Base Management

- **Document Upload** - Support for PDF, TXT, MD files
- **Document Processing** - Automatic text extraction and chunking
- **Document Status Tracking** - pending → processing → ready → failed
- **Document List** - View all uploaded documents with status
- **Document Deletion** - Remove documents from knowledge base
- **Vector Embeddings** - Documents are converted to embeddings for semantic search

### ✅ 4. AI Chat System

- **Stream Responses** - Real-time streaming answers using Server-Sent Events (SSE)
- **RAG (Retrieval Augmented Generation)** - Answers only from uploaded documents
- **Source Citations** - Shows which document chunks were used
- **Confidence Detection** - Bot says "I don't know" when unsure
- **Conversation History** - Stores all conversations in database
- **Mock LLM Provider** - Works without API keys for testing
- **Google Gemini Integration** - Ready for production (requires API key)

### ✅ 5. Widget (Embeddable Chat Interface)

- **One-Line Installation** - `<script>` tag with site key
- **Floating Chat Button** - Appears on bottom-right of website
- **Chat Interface** - Modal with message history and input
- **Responsive Design** - Works on mobile and desktop
- **CORS Protection** - Only allowed domains can use the widget
- **Real-time Streaming** - Displays AI responses as they generate

### ✅ 6. Analytics & Monitoring

- **Overview Dashboard** - Key metrics at a glance
- **Conversation Tracking** - View all conversations with timestamps
- **Message History** - Full transcript of each conversation
- **Feedback System** - Users can rate answers (thumbs up/down)
- **Unanswered Questions** - Track questions bot couldn't answer
- **FAQ Generation** - Convert unanswered questions to FAQs

### ✅ 7. Human Handoff System

- **Email Collection** - When bot can't answer, offer human contact
- **Handoff Inbox** - View all requests for human help
- **Status Management** - Mark handoffs as pending/responded/closed
- **Notes** - Add internal notes to handoff requests

### ✅ 8. Playground (Testing Interface)

- **Direct Testing** - Test bot responses without embedding widget
- **Context View** - See which document chunks were retrieved
- **Quick Iteration** - Test questions immediately after uploading docs

### ✅ 9. Infrastructure

- **MongoDB Integration** - User data, bots, documents, conversations
- **Atlas Vector Search** - Semantic search over document embeddings
- **Rate Limiting** - Protect API from abuse
- **Error Handling** - Graceful error messages
- **Input Validation** - Zod schemas for all requests
- **Security Headers** - Helmet.js for security best practices
- **CORS Configuration** - Secure cross-origin requests
- **File Upload** - Multer for handling document uploads

---

## 🧪 How to Test

### Step 1: Access the Dashboard

1. Open http://localhost:5173
2. Click **Sign Up** (top-right)
3. Create account:
   - Email: `test@example.com`
   - Password: `password123` (minimum 6 characters)
4. You'll be automatically logged in

### Step 2: Create Your First Bot

1. Click **"Create Your First Bot"** button
2. Fill in details:
   - **Bot Name**: "Café Support Bot"
   - **Greeting**: "Hi! I'm here to help with questions about Chai & Code Café."
   - **Fallback Message**: "I'm not sure about that. Would you like to speak with a human?"
3. Click **Create Bot**
4. Copy the **Site Key** (you'll need this later)

### Step 3: Upload Knowledge Base Documents

1. Go to **Knowledge** tab
2. Upload these demo documents (from `demo/knowledge/`):
   - `faq.md` - Café FAQs (hours, Wi-Fi, pets, etc.)
   - `menu.md` - Menu with prices
   - `policies.txt` - House policies (payments, refunds, bookings)
3. Wait for status to change from "processing" to **"ready"** (usually 5-10 seconds)
4. All 3 documents should show ✅ **ready** status

### Step 4: Test in Playground

1. Go to **Playground** tab
2. Try these questions:

#### ✅ Questions That Should Work:

| Question                                       | Expected Answer                         |
| ---------------------------------------------- | --------------------------------------- |
| "What time do you open on Sunday?"             | "9 am" (cites FAQ)                      |
| "Do you have vegan food?"                      | "Vegan millet bowl" (cites menu)        |
| "Can I bring my dog?"                          | "Outdoor seating only" (cites FAQ)      |
| "How much is the deposit for a group booking?" | "₹500" (cites policies)                 |
| "What's on the menu?"                          | Lists items from menu                   |
| "Do you have Wi-Fi?"                           | "Yes, free Wi-Fi" with password details |

#### ❓ Questions That Should Trigger "I Don't Know":

| Question                    | Expected Behavior                               |
| --------------------------- | ----------------------------------------------- |
| "Do you sell bicycles?"     | "I'm not sure..." + offer to contact human      |
| "Do you cater weddings?"    | "I don't have that information..." + email form |
| "What's your phone number?" | Should say unsure (not in documents)            |

### Step 5: Test the Widget on Demo Site

1. Open `demo/index.html` in a text editor
2. Find this line near the bottom:
   ```html
   <script src="http://localhost:4000/widget.js" data-site-key="YOUR_SITE_KEY_HERE"></script>
   ```
3. Replace `YOUR_SITE_KEY_HERE` with the site key you copied earlier
4. Run the demo site: `npm run demo`
5. Open http://localhost:5500
6. Click the **ASK** button (blue chat bubble, bottom-right)
7. Try the same test questions from Step 4

### Step 6: Test Analytics Features

1. Go back to dashboard (http://localhost:5173)
2. Check **Overview** tab:
   - Should show conversation count
   - Should show message count
   - Should show unanswered questions
3. Go to **Conversations** tab:
   - Should list all conversations from widget/playground
   - Click a conversation to see full transcript
4. Try **Feedback**:
   - In widget, hover over a bot message
   - Click thumbs up 👍 or thumbs down 👎
   - Should appear in conversation view

### Step 7: Test Unanswered Questions

1. Ask a question the bot can't answer (e.g., "Do you sell bicycles?")
2. Go to **Unanswered** tab in dashboard
3. Should see the question listed
4. Click **Add as FAQ** (feature to handle this)

### Step 8: Test Human Handoff

1. In widget, ask "Do you cater weddings?"
2. Bot should offer to connect with human
3. Fill in email form and submit
4. Go to **Handoffs** tab in dashboard
5. Should see the request with:
   - User's question
   - Email provided
   - Original conversation context
6. Try marking it as "responded" or "closed"

### Step 9: Test Settings & Configuration

1. Go to **Settings** tab
2. Try changing:
   - Bot name
   - Greeting message
   - Fallback message
3. Click **Save Changes**
4. Test in playground to verify changes applied
5. Go to **Install** tab:
   - See installation code snippet
   - Add/remove allowed domains
   - Test domain validation

---

## 📊 Database Check (Optional)

If you have MongoDB Compass or Atlas access:

**Collections to check:**

- `users` - Should have your test account
- `bots` - Should have your created bot
- `documents` - Should have 3 uploaded documents
- `chunks` - Should have ~20-30 chunks (from processed documents)
- `conversations` - Should have records for each chat
- `messages` - Should have all Q&A pairs
- `unansweredquestions` - Questions bot couldn't answer
- `handoffs` - Human handoff requests
- `feedback` - Thumbs up/down ratings

---

## 🎬 Demo Scenario (Full End-to-End)

**Scenario:** You run Chai & Code Café and want an AI chatbot on your website.

1. **Setup** (5 min):
   - Sign up for account
   - Create "Café Support Bot"
   - Upload FAQ, menu, and policies documents
   - Wait for processing to complete

2. **Test** (5 min):
   - Use playground to verify bot answers correctly
   - Ask about opening hours → Should answer from FAQ
   - Ask about vegan options → Should answer from menu
   - Ask about something random → Should say "I don't know"

3. **Deploy** (2 min):
   - Copy site key
   - Add widget script to website
   - Test on actual site

4. **Monitor** (ongoing):
   - Check conversations daily
   - Review unanswered questions → add more docs
   - Respond to handoff requests
   - Track analytics

---

## 🐛 Known Limitations (Mock Mode)

Since the app is running with `LLM_PROVIDER=mock`:

- Answers are deterministic/simplified (not real AI)
- Embeddings use placeholder values
- Vector search may not be as accurate
- No actual Gemini API calls

**To enable real AI:**

1. Get API key from https://aistudio.google.com/apikey
2. Update `server/.env`:
   ```
   LLM_PROVIDER=gemini
   GEMINI_API_KEY=your_actual_key_here
   ```
3. Restart server: Stop current process, run `npm run dev` again

---

## 📁 Test Data Files

**Location:** `demo/knowledge/`

**Files provided:**

1. **faq.md** (945 bytes)
   - Opening hours
   - Location, Wi-Fi, parking
   - Pet policy, bookings
   - Code & Chai Thursday event

2. **menu.md** (947 bytes)
   - Chai & coffee options with prices
   - Food menu (breakfast, rolls, bowls)
   - Dietary notes

3. **policies.txt** (627 bytes)
   - Payment methods
   - Refund policy
   - Booking deposits (₹500)
   - House rules

**Use these for initial testing!**

---

## ✅ Feature Checklist

Use this to verify everything works:

- [ ] Sign up new account
- [ ] Log in with credentials
- [ ] Create a bot
- [ ] Upload PDF document
- [ ] Upload TXT document
- [ ] Upload MD document
- [ ] See document status change to "ready"
- [ ] Ask question in playground
- [ ] See sources cited in answer
- [ ] Ask unanswerable question → get "I don't know"
- [ ] Embed widget on demo site
- [ ] Send message through widget
- [ ] See streaming response in real-time
- [ ] Rate an answer (thumbs up/down)
- [ ] View conversation in dashboard
- [ ] See unanswered question appear in dashboard
- [ ] Submit handoff request with email
- [ ] See handoff in inbox
- [ ] Update bot settings
- [ ] Check installation code
- [ ] Verify analytics numbers
- [ ] Delete a document
- [ ] Log out

---

## 🚀 What's Next?

Based on the architecture, these features appear to be foundation for:

- Multi-bot support per account ✅
- File processing pipeline ✅
- Real-time chat streaming ✅
- Analytics & reporting ✅
- Widget embedding ✅
- Human escalation ✅

**Production-ready checklist:**

- [ ] Add real Gemini API key
- [ ] Update JWT_SECRET to secure random value
- [ ] Configure production MongoDB
- [ ] Set up Atlas Vector Search index
- [ ] Configure production CLIENT_ORIGIN
- [ ] Add monitoring/logging
- [ ] Deploy to hosting platform

---

## 💡 Tips

1. **Documents take time to process** - Wait for "ready" status before testing
2. **Be specific with questions** - Better matches in knowledge base
3. **Check sources** - See which document chunks were used
4. **Use mock mode for development** - No API costs while building
5. **Clear browser cookies** - If login issues occur
6. **Check server logs** - Terminal shows all API requests
7. **Restart after .env changes** - Environment variables only load on startup

---

## 📞 Support

If something doesn't work:

1. Check server terminal for errors
2. Check browser console (F12) for client errors
3. Verify MongoDB is connected (server startup log)
4. Ensure documents show "ready" status
5. Try with mock LLM first before switching to Gemini

**Server logs location:** Terminal running `npm run dev` (server)
**Client logs location:** Browser DevTools Console (F12)

---

Happy Testing! 🎉
