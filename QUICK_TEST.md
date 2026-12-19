# Quick Test Guide - SupportPilot

## 🚀 5-Minute Quick Test

### URLs

- **Dashboard:** http://localhost:5173
- **API:** http://localhost:4000
- **Demo Site:** http://localhost:5500 (after running `npm run demo`)

---

## ⚡ Fast Test Flow

### 1️⃣ Sign Up (30 seconds)

```
Email: test@example.com
Password: password123
```

### 2️⃣ Create Bot (30 seconds)

```
Bot Name: Café Support
Greeting: Hi! Ask me anything about our café.
```

→ **Copy the Site Key!**

### 3️⃣ Upload Documents (1 minute)

Upload these 3 files from `demo/knowledge/`:

- ✅ faq.md
- ✅ menu.md
- ✅ policies.txt

**Wait** until all show **"ready"** status (green checkmark)

### 4️⃣ Test Questions (2 minutes)

Go to **Playground** tab, try these:

| ✅ Should Answer         | ❌ Should Say "I Don't Know" |
| ------------------------ | ---------------------------- |
| What time do you open?   | Do you sell bicycles?        |
| Do you have vegan food?  | Do you cater weddings?       |
| Can I bring my dog?      | What's your phone number?    |
| How much is masala chai? | Do you deliver food?         |

### 5️⃣ Test Widget (1 minute)

1. Edit `demo/index.html` - paste your site key on line ~40
2. Run: `npm run demo`
3. Open: http://localhost:5500
4. Click blue chat button (bottom-right)
5. Ask: "What time do you open?"

---

## 🎯 Test Questions with Expected Answers

### Questions from FAQ

```
Q: What time do you open on Sunday?
A: Opens at 9 am (cites faq.md)

Q: Is there Wi-Fi?
A: Yes, free Wi-Fi, password on bill (cites faq.md)

Q: Can I bring my dog?
A: Dogs allowed in outdoor seating (cites faq.md)

Q: Can I work on my laptop?
A: Yes, power sockets at every table (cites faq.md)
```

### Questions from Menu

```
Q: Do you have vegan food?
A: Vegan millet bowl - ₹240 (cites menu.md)

Q: How much is a masala chai?
A: Cutting ₹40, full glass ₹70 (cites menu.md)

Q: What's on the menu?
A: Lists items with prices (cites menu.md)

Q: Do you have filter coffee?
A: Yes, ₹80 South Indian style (cites menu.md)
```

### Questions from Policies

```
Q: How much is the deposit for group bookings?
A: ₹500 deposit required (cites policies.txt)

Q: What payment methods do you accept?
A: UPI, cards, cash (cites policies.txt)

Q: Can I bring outside food?
A: No, except birthday cakes for booked groups (cites policies.txt)
```

### Questions That Should Fail

```
Q: Do you sell bicycles?
A: "I'm not sure..." + offer human contact

Q: Do you cater weddings?
A: "I don't have information..." + email form

Q: What's your phone number?
A: Should say unsure (not in documents)

Q: Do you have branches in Delhi?
A: Should say unsure
```

---

## 🔍 Check Dashboard Features

### Overview Tab

- [ ] Shows total conversations
- [ ] Shows total messages
- [ ] Shows unanswered questions count
- [ ] Shows handoff requests

### Conversations Tab

- [ ] Lists all chats
- [ ] Shows timestamps
- [ ] Click to see full transcript
- [ ] See user questions and bot answers

### Unanswered Tab

- [ ] Shows questions bot couldn't answer
- [ ] Click "Add as FAQ" button appears
- [ ] Shows how many times asked

### Handoffs Tab

- [ ] Shows human contact requests
- [ ] Displays user email
- [ ] Shows original question
- [ ] Can mark as responded/closed

### Knowledge Tab

- [ ] Lists uploaded documents
- [ ] Shows file size
- [ ] Shows chunk count
- [ ] Shows status (ready/processing/failed)
- [ ] Can delete documents

### Settings Tab

- [ ] Edit bot name
- [ ] Edit greeting message
- [ ] Edit fallback message
- [ ] Save changes button works

### Install Tab

- [ ] Shows installation code
- [ ] Shows site key
- [ ] Can add allowed domains
- [ ] Copy code button works

---

## 🧪 Advanced Testing

### Test Feedback System

1. In widget, ask a question
2. Hover over bot's answer
3. Click 👍 or 👎
4. Go to dashboard → Conversations
5. Should see feedback indicator

### Test Human Handoff

1. Ask: "Do you cater weddings?"
2. Bot offers human contact
3. Fill in: `customer@example.com`
4. Submit
5. Check **Handoffs** tab in dashboard
6. Should appear with status "pending"

### Test Document Processing

1. Create a new .txt file: `test.txt`
2. Write: "We are open 24/7 on weekends"
3. Upload to Knowledge tab
4. Wait for "ready" status
5. Test in Playground: "Are you open on weekends?"
6. Should now mention 24/7 (new info)

### Test Settings Update

1. Go to Settings
2. Change greeting to: "Hello! I'm your café assistant."
3. Save
4. Go to Playground
5. Start new conversation
6. Should show new greeting

---

## 📱 Widget Integration Code

Add this to any HTML page:

```html
<!DOCTYPE html>
<html>
  <head>
    <title>My Website</title>
  </head>
  <body>
    <h1>Welcome to my site</h1>

    <!-- Add before closing body tag -->
    <script src="http://localhost:4000/widget.js" data-site-key="YOUR_SITE_KEY_HERE"></script>
  </body>
</html>
```

Replace `YOUR_SITE_KEY_HERE` with your actual site key!

---

## 🐛 Troubleshooting

| Problem                         | Solution                                             |
| ------------------------------- | ---------------------------------------------------- |
| "Documents stuck in processing" | Wait 10-30 seconds, refresh page                     |
| "Bot gives wrong answers"       | Check document is "ready", not just uploaded         |
| "Widget not appearing"          | Check site key is correct, check browser console     |
| "Login doesn't work"            | Clear cookies, try again                             |
| "Can't create bot"              | Check server terminal for errors                     |
| "Answers are too simple"        | Expected with mock LLM, add Gemini key for better AI |

---

## 📊 Expected Data After Testing

After running all tests, you should have:

**Database Records:**

- 1 User account
- 1 Bot
- 3 Documents (FAQ, Menu, Policies)
- ~20-30 Chunks (from processed documents)
- 10-15 Conversations
- 20-30 Messages
- 2-3 Unanswered Questions
- 1-2 Handoff Requests
- 2-3 Feedback entries

**Check in MongoDB Compass or Atlas Dashboard**

---

## ✅ Verification Checklist

After testing, verify:

- [ ] All 3 documents show "ready" status
- [ ] Bot answers questions about café hours
- [ ] Bot answers questions about menu items
- [ ] Bot says "I don't know" for unrelated questions
- [ ] Widget appears on demo site
- [ ] Can send messages through widget
- [ ] Answers stream in real-time (not all at once)
- [ ] Conversations appear in dashboard
- [ ] Unanswered questions tracked
- [ ] Handoff requests captured
- [ ] Can rate answers
- [ ] Settings changes apply immediately

---

## 🎓 What You're Testing

**Core Features:**

1. **RAG (Retrieval Augmented Generation)** - AI only uses uploaded docs
2. **Vector Search** - Semantic matching of questions to document chunks
3. **Streaming Responses** - Real-time answer generation
4. **Multi-document Support** - Knowledge from multiple sources
5. **Fallback Handling** - Graceful "I don't know" responses
6. **Human Escalation** - Contact form when bot can't help
7. **Analytics** - Track usage and gaps in knowledge
8. **Embeddable Widget** - One-line installation

---

## 💡 Pro Tips

1. **Ask specific questions** - "What are your hours?" works better than "Tell me about you"
2. **Use exact terms from documents** - Better matching
3. **Test edge cases** - Ask about things NOT in docs
4. **Try variations** - "opening hours" vs "when are you open" vs "hours of operation"
5. **Check sources** - See which chunks were used for each answer
6. **Monitor processing time** - Should be < 2 seconds per question

---

## 🎉 Success Criteria

If all these work, the system is fully functional:

✅ Sign up → Create bot → Upload docs → Ask questions → Get answers with sources → Widget works → Track analytics

**You have a working AI support chatbot platform!** 🚀
