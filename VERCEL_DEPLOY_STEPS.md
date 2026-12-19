# Deploy SupportPilot to Vercel - Step by Step

## 🎯 Deployment Strategy

SupportPilot needs TWO separate Vercel deployments:

1. **Frontend** (client) - React dashboard
2. **Backend** (server) - Express API

---

## 📋 Before You Start

### Get These Ready:

1. **MongoDB Atlas** (FREE)
   - Go to: https://cloud.mongodb.com
   - Create M0 (free) cluster
   - Create database user
   - Get connection string
   - Create Vector Search Index (copy from `docs/atlas-vector-index.json`)

2. **Google Gemini API Key** (FREE)
   - Go to: https://aistudio.google.com/apikey
   - Create API key

3. **JWT Secret** (Generate now)
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   Copy the output!

---

## 🚀 STEP 1: Deploy Backend (API) First

### 1.1 Navigate to server folder:

```bash
cd server
```

### 1.2 Deploy to Vercel:

```bash
vercel
```

### 1.3 Answer the prompts:

```
? Set up and deploy? Y
? Which scope? (select your account)
? Link to existing project? N
? What's your project's name? supportpilot-api
? In which directory is your code located? ./
? Want to override the settings? N
```

### 1.4 Add Environment Variables:

After deployment, go to Vercel dashboard:

- Project: supportpilot-api
- Settings → Environment Variables
- Add these:

```
NODE_ENV=production
PORT=4000
TRUST_PROXY=1

MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/supportpilot
JWT_SECRET=<your-generated-secret-from-above>
JWT_EXPIRES_IN=7d

CLIENT_ORIGIN=https://your-frontend.vercel.app
(We'll update this after frontend deployment)

LLM_PROVIDER=gemini
GEMINI_API_KEY=<your-gemini-api-key>
CHAT_MODEL=gemini-2.0-flash-exp
EMBEDDING_MODEL=text-embedding-004
EMBEDDING_DIM=768

VECTOR_STRATEGY=atlas
VECTOR_INDEX_NAME=chunk_vector_index
```

### 1.5 Redeploy to apply environment variables:

```bash
vercel --prod
```

### 1.6 Note your API URL:

```
Example: https://supportpilot-api.vercel.app
```

---

## 🎨 STEP 2: Deploy Frontend (Dashboard)

### 2.1 Go back to root directory:

```bash
cd ..
```

### 2.2 Update client/vite.config.js:

Change the proxy to your deployed API URL:

```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'https://supportpilot-api.vercel.app' },
  },
  // ... rest
});
```

Actually, DON'T change vite.config.js. Instead, we'll use environment variables.

### 2.3 Deploy frontend:

```bash
vercel
```

### 2.4 Answer the prompts:

```
? Set up and deploy? Y
? Which scope? (select your account)
? Link to existing project? N
? What's your project's name? supportpilot
? In which directory is your code located? ./
? Want to override the settings? N
```

### 2.5 Add Frontend Environment Variables:

Vercel dashboard:

- Project: supportpilot
- Settings → Environment Variables
- Add:

```
VITE_API_URL=https://supportpilot-api.vercel.app
VITE_WIDGET_URL=https://supportpilot-api.vercel.app/widget.js
```

### 2.6 Note your Frontend URL:

```
Example: https://supportpilot.vercel.app
```

---

## 🔄 STEP 3: Update Backend Environment

Go back to backend project settings and UPDATE:

```
CLIENT_ORIGIN=https://supportpilot.vercel.app
(Use your actual frontend URL from Step 2.6)
```

Then redeploy backend:

```bash
cd server
vercel --prod
```

---

## ✅ STEP 4: Test Your Deployment

1. Visit frontend: `https://supportpilot.vercel.app`
2. Sign up for account
3. Create a bot
4. Upload demo docs from `demo/knowledge/`
5. Test in Playground
6. Check if API calls work

---

## 🐛 Troubleshooting

### "CORS Error"

- Make sure CLIENT_ORIGIN in backend matches your frontend URL EXACTLY
- Include https:// protocol
- No trailing slash

### "Cannot connect to database"

- Check MongoDB IP whitelist (allow 0.0.0.0/0 for Vercel)
- Verify MONGODB_URI is correct
- Check user credentials

### "API calls fail"

- Verify backend is deployed and running
- Check VITE_API_URL in frontend matches backend URL
- Look at Vercel function logs

### "Build fails"

- Check all dependencies in package.json
- Try: `npm install --legacy-peer-deps`
- Check Node version (should be 20+)

---

## 📊 Expected Result

After successful deployment:

✅ Frontend: `https://supportpilot.vercel.app`
✅ Backend API: `https://supportpilot-api.vercel.app/api/health`
✅ Widget: `https://supportpilot-api.vercel.app/widget.js`

---

## 💰 Cost

**FREE tier:**

- Vercel: 2 projects (frontend + backend) ✅
- MongoDB: M0 cluster ✅
- Gemini: 60 req/min ✅

**Total: $0/month** 🎉

---

## 🎯 Quick Commands Summary

```bash
# Deploy Backend
cd server
vercel
# Add environment variables in dashboard
vercel --prod

# Deploy Frontend
cd ..
vercel
# Add environment variables in dashboard
vercel --prod

# Update backend CLIENT_ORIGIN
# Redeploy backend
cd server
vercel --prod
```

---

Ready to start? Let's deploy! 🚀
