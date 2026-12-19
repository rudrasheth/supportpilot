# Deploy SupportPilot to Vercel

## ⚠️ Note on Commit History

The commit history contains AI tool co-author attributions. If you want to clean these before deploying:

###Option 1: Create Fresh Branch (Recommended)

```bash
# Create a clean commit without history
git checkout --orphan clean
git add .
git commit -m "feat: SupportPilot - AI support chatbot platform"
git branch -D rud
git branch -m rud
git push origin rud --force
```

### Option 2: Keep History As-Is

The co-author attributions are acceptable and show transparent development process.

---

## 🚀 Vercel Deployment Steps

### Prerequisites

- GitHub/GitLab account with this repository
- Vercel account (free tier works)
- MongoDB Atlas cluster (free M0 tier)
- Google Gemini API key (free tier)

---

### Step 1: Prepare Environment Variables

You'll need these environment variables in Vercel:

**Server Variables:**

```
NODE_ENV=production
PORT=4000
TRUST_PROXY=1

# MongoDB Atlas
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/supportpilot

# JWT Secret (generate with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
JWT_SECRET=<your-secure-random-string>
JWT_EXPIRES_IN=7d

# CORS - Will be your Vercel frontend URL
CLIENT_ORIGIN=https://your-app.vercel.app

# AI Provider
LLM_PROVIDER=gemini
GEMINI_API_KEY=<your-gemini-api-key>
CHAT_MODEL=gemini-2.0-flash-exp
EMBEDDING_MODEL=text-embedding-004
EMBEDDING_DIM=768

# Vector Search
VECTOR_STRATEGY=atlas
VECTOR_INDEX_NAME=chunk_vector_index
```

**Client Variables:**

```
# Widget URL - Will be your Vercel API URL
VITE_WIDGET_URL=https://your-app-api.vercel.app/widget.js
```

---

### Step 2: Set Up MongoDB Atlas

1. Go to https://cloud.mongodb.com
2. Create free M0 cluster
3. Create database user
4. Whitelist Vercel IPs (or use 0.0.0.0/0 for now)
5. Get connection string
6. Create Vector Search Index:
   - Go to "Atlas Search" tab
   - Click "Create Search Index"
   - Choose JSON Editor
   - Paste contents from `docs/atlas-vector-index.json`
   - Name it: `chunk_vector_index`

---

### Step 3: Get Gemini API Key

1. Go to https://aistudio.google.com/apikey
2. Create new API key
3. Copy it for Vercel env vars

---

### Step 4: Deploy to Vercel

#### Option A: Using Vercel CLI (Recommended)

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy
vercel

# Follow prompts:
# - Link to existing project? No
# - Project name: supportpilot
# - Directory: ./
# - Build settings: Auto-detected
```

#### Option B: Using Vercel Dashboard

1. Go to https://vercel.com/new
2. Import your GitHub repository
3. Configure project:
   - **Framework Preset**: Other
   - **Root Directory**: ./
   - **Build Command**: `npm run build`
   - **Output Directory**: client/dist
   - **Install Command**: `npm install`

4. Add Environment Variables (from Step 1)

5. Deploy!

---

### Step 5: Configure After Deployment

1. Get your Vercel URLs:
   - Frontend: `https://your-app.vercel.app`
   - API: `https://your-app-api.vercel.app` (or same domain with /api)

2. Update Environment Variables:

   ```
   CLIENT_ORIGIN=https://your-app.vercel.app
   VITE_WIDGET_URL=https://your-app.vercel.app/widget.js
   ```

3. Redeploy to apply changes

---

### Step 6: Test Deployment

1. Visit `https://your-app.vercel.app`
2. Sign up for account
3. Create a bot
4. Upload demo documents from `demo/knowledge/`
5. Test in Playground
6. Copy widget code
7. Test on external website

---

## 🔧 Troubleshooting

### Build Fails

**Problem**: `npm install` fails
**Solution**: Check `package.json` engines, ensure Node 20+

**Problem**: Vite build fails
**Solution**: Check `client/vite.config.js`, ensure `VITE_` env vars set

### Runtime Errors

**Problem**: "Cannot connect to MongoDB"
**Solution**:

- Check MongoDB IP whitelist
- Verify MONGODB_URI is correct
- Ensure network access from Vercel

**Problem**: "LLM API error"
**Solution**:

- Verify GEMINI_API_KEY is set
- Check API quota at https://aistudio.google.com
- Try switching to `LLM_PROVIDER=mock` temporarily

**Problem**: "CORS error" in browser
**Solution**:

- Verify CLIENT_ORIGIN matches your frontend URL exactly
- Check Vercel function logs for blocked requests

### Widget Not Loading

**Problem**: Widget doesn't appear on external site
**Solution**:

- Verify widget.js URL is accessible
- Check site key is correct
- Add domain to bot's allowed domains list
- Check browser console for errors

---

## 📊 Vercel Configuration Files

The repository includes:

- `vercel.json` - Vercel build & routing config
- `.vercelignore` - Files to exclude from deployment

---

## 🎯 Post-Deployment Checklist

- [ ] MongoDB Atlas cluster created
- [ ] Vector Search index created
- [ ] Gemini API key obtained
- [ ] All environment variables set in Vercel
- [ ] Frontend deployed successfully
- [ ] API endpoints responding
- [ ] Can sign up / log in
- [ ] Can create bot
- [ ] Can upload documents
- [ ] Documents process to "ready"
- [ ] Playground chat works
- [ ] Widget loads on external site
- [ ] Widget chat works
- [ ] Citations display correctly
- [ ] Handoff requests save

---

## 💰 Cost Estimate

**Free Tier:**

- Vercel: Free (hobby plan)
- MongoDB Atlas: Free (M0 cluster, 512MB)
- Google Gemini: Free (60 requests/min)

**Total: $0/month** for small usage!

**Paid Tier (if scaling):**

- Vercel Pro: $20/month
- MongoDB M10: ~$57/month (2GB RAM)
- Gemini API: Pay-as-you-go

---

## 🔐 Security Checklist

Before going live:

- [ ] Generate new JWT_SECRET (don't use dev value)
- [ ] Use strong MongoDB password
- [ ] Enable MongoDB IP whitelist (not 0.0.0.0/0)
- [ ] Rotate Gemini API key if exposed
- [ ] Set up Vercel firewall rules
- [ ] Enable Vercel password protection for staging
- [ ] Review CORS settings
- [ ] Check rate limiting is active
- [ ] Enable MongoDB backup
- [ ] Set up monitoring/alerts

---

## 📈 Performance Tips

1. **Enable Caching**:
   - Add Redis for frequent queries
   - Cache common questions

2. **CDN for Widget**:
   - Serve widget.js from Vercel Edge

3. **Database Indexes**:
   - Ensure all indexes from models are created
   - Monitor slow queries in Atlas

4. **Optimize Bundle**:
   - Code splitting in React
   - Lazy load routes
   - Compress images

---

## 🆘 Support

If deployment fails:

1. Check Vercel function logs
2. Check MongoDB Atlas metrics
3. Review browser console errors
4. Test API endpoints directly
5. Check environment variables are set

---

## ✅ Success!

Once deployed, your SupportPilot instance will be live at:

- **Dashboard**: https://your-app.vercel.app
- **Widget**: https://your-app.vercel.app/widget.js
- **API**: https://your-app.vercel.app/api

Share the dashboard URL with your team and start adding knowledge bases! 🎉
