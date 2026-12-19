# ✅ Backend Deployed! Next Steps

## 🎉 Backend is Live!

**URL:** https://supportpilot-api-two.vercel.app

---

## ⚠️ CRITICAL: Add Environment Variables to Backend

### Go to Vercel Dashboard:

1. Visit: https://vercel.com/rudrasheth2201-8352s-projects/supportpilot-api/settings/environment-variables

2. Add these environment variables (one by one):

```
NODE_ENV=production
PORT=4000
TRUST_PROXY=1

MONGODB_URI=mongodb+srv://rudrasheth2201_db_user:qa3B8qBsEmYZgUOG@cluster0.znmvawg.mongodb.net/supportpilot?retryWrites=true&w=majority

JWT_SECRET=dev-only-7f3c9a1e5b2d8046c1e9f7a3b5d20c84e6a1f9b3d7c5e2a08b4f6d1c3e9a7b52
JWT_EXPIRES_IN=7d

CLIENT_ORIGIN=https://supportpilot.vercel.app

LLM_PROVIDER=gemini
GEMINI_API_KEY=AIzaSyAb8RN6IFimCIxR8SVCClQlGB3AG6QzRN1qbf5D-sGMwAUBd2cg
CHAT_MODEL=gemini-2.0-flash-exp
EMBEDDING_MODEL=text-embedding-004
EMBEDDING_DIM=768

VECTOR_STRATEGY=atlas
VECTOR_INDEX_NAME=chunk_vector_index
```

3. After adding all variables, click "Redeploy" in Vercel dashboard

---

## 📋 MongoDB Atlas Vector Search Index

**IMPORTANT:** You need to create the Vector Search Index in MongoDB Atlas!

### Steps:

1. Go to: https://cloud.mongodb.com
2. Select your cluster (cluster0)
3. Go to "Atlas Search" tab
4. Click "Create Search Index"
5. Choose "JSON Editor"
6. Database: `supportpilot`
7. Collection: `chunks`
8. Index Name: `chunk_vector_index`
9. Paste this JSON:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "bot"
    }
  ]
}
```

10. Click "Create Search Index"
11. Wait for index to build (~2-5 minutes)

---

## 🎨 Next: Deploy Frontend

After adding environment variables and creating the vector index, deploy the frontend:

**Ready to continue?** Say "deploy frontend" and I'll help you!

---

## ✅ Checklist

- [ ] Backend deployed ✅
- [ ] Environment variables added to Vercel backend
- [ ] Backend redeployed after adding env vars
- [ ] Vector Search Index created in MongoDB Atlas
- [ ] Ready to deploy frontend

---

**Current Status:** Backend deployed, waiting for env vars and vector index setup!
