# 🚀 Deploy SupportPilot to Vercel - Quick Guide

## ✅ Step 1: Repository is Ready!

✅ Git history cleaned (Claude removed, Code-Zero kept)
✅ Pushed to GitHub: https://github.com/rudrasheth/supportpilot/tree/rud
✅ Vercel config files added

---

## 📋 Step 2: Prepare Environment Variables

Before deploying, gather these:

### 🔑 MongoDB Atlas

1. Go to: https://cloud.mongodb.com
2. Create FREE M0 cluster
3. Create database user
4. Get connection string
5. Create Vector Search Index (use `docs/atlas-vector-index.json`)

### 🤖 Google Gemini API

1. Go to: https://aistudio.google.com/apikey
2. Create API key (FREE tier available)

### 🔐 JWT Secret

Generate secure random string:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 🚀 Step 3: Deploy to Vercel

### Option A: Using Vercel CLI (Recommended)

```bash
# 1. Install Vercel CLI
npm install -g vercel

# 2. Login to Vercel
vercel login

# 3. Deploy!
vercel

# Follow the prompts:
# - Set up and deploy? Y
# - Which scope? (your account)
# - Link to existing project? N
# - Project name: supportpilot
# - Directory: ./ (press Enter)
# - Override settings? N
```

### Option B: Using Vercel Dashboard

1. Go to: https://vercel.com/new
2. Import Git repository
3. Select: `rudrasheth/supportpilot`
4. Branch: `rud`
5. Click "Import"
6. Add environment variables (see below)
7. Click "Deploy"

---

## 🔐 Step 4: Add Environment Variables in Vercel

In Vercel dashboard → Settings → Environment Variables:

### Server Variables:

```
NODE_ENV=production
PORT=4000
TRUST_PROXY=1

MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/supportpilot
JWT_SECRET=<your-generated-secret>
JWT_EXPIRES_IN=7d

CLIENT_ORIGIN=https://your-app.vercel.app

LLM_PROVIDER=gemini
GEMINI_API_KEY=<your-gemini-key>
CHAT_MODEL=gemini-2.0-flash-exp
EMBEDDING_MODEL=text-embedding-004
EMBEDDING_DIM=768

VECTOR_STRATEGY=atlas
VECTOR_INDEX_NAME=chunk_vector_index
```

### Client Variables:

```
VITE_WIDGET_URL=https://your-app.vercel.app/widget.js
```

---

## 🎯 Step 5: After First Deploy

1. Get your Vercel URL (e.g., `supportpilot.vercel.app`)

2. Update these environment variables:

   ```
   CLIENT_ORIGIN=https://supportpilot.vercel.app
   VITE_WIDGET_URL=https://supportpilot.vercel.app/widget.js
   ```

3. Redeploy (or they auto-redeploy)

---

## ✅ Step 6: Test Your Deployment

1. Visit: `https://your-app.vercel.app`
2. Sign up for account
3. Create a bot
4. Upload demo documents from `demo/knowledge/`
5. Test in Playground
6. Copy widget code
7. Test on external website

---

## 🐛 Troubleshooting

### Build fails with "Module not found"

- Check all dependencies are in `package.json`
- Ensure workspaces are configured correctly

### "Cannot connect to MongoDB"

- Verify MongoDB URI is correct
- Check IP whitelist (allow all: 0.0.0.0/0)
- Verify user credentials

### "CORS error" in browser

- CLIENT_ORIGIN must exactly match your Vercel frontend URL
- Include https:// protocol

### Widget doesn't load

- Check VITE_WIDGET_URL is set correctly
- Verify widget.js is accessible: `https://your-app.vercel.app/widget.js`
- Add domain to bot's allowed domains

---

## 💰 Cost

**FREE tier includes:**

- Vercel: Unlimited hobby projects
- MongoDB: 512MB free cluster
- Gemini: 60 requests/minute free

**Total: $0/month** ✅

---

## 📊 Expected Build Output

```
✅ Installing dependencies...
✅ Building server...
✅ Building client...
✅ Building widget...
✅ Deployment ready!
```

**Build time:** ~2-3 minutes

---

## 🎉 Success Checklist

After deployment, verify:

- [ ] Website loads at Vercel URL
- [ ] Can sign up / log in
- [ ] Can create bot
- [ ] Can upload documents
- [ ] Documents process to "ready"
- [ ] Playground chat works
- [ ] Responses stream correctly
- [ ] Citations display
- [ ] Widget loads on external site
- [ ] Widget chat works
- [ ] Handoff requests save
- [ ] Dashboard shows analytics

---

## 🔗 Important Links

**Your Repository:**
https://github.com/rudrasheth/supportpilot/tree/rud

**Vercel Dashboard:**
https://vercel.com/dashboard

**MongoDB Atlas:**
https://cloud.mongodb.com

**Gemini API Keys:**
https://aistudio.google.com/apikey

**Deployment Docs:**
See `DEPLOY_TO_VERCEL.md` for detailed guide

---

## 🆘 Need Help?

1. Check Vercel function logs
2. Check MongoDB Atlas metrics
3. Review browser console (F12)
4. Test API endpoints directly
5. Verify all environment variables are set

---

## 🎯 Ready to Deploy!

Run this now:

```bash
npm install -g vercel
vercel login
vercel
```

**Your SupportPilot will be live in ~3 minutes!** 🚀

Good luck! 🎉
