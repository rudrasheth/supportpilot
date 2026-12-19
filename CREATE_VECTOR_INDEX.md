# Create MongoDB Atlas Vector Search Index - Step by Step

## 📋 What You Need

**Index Definition** (copy this JSON):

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

---

## 🎯 Step-by-Step Instructions

### Step 1: Go to MongoDB Atlas

1. Open: **https://cloud.mongodb.com**
2. Login with your account
3. You should see your cluster: **Cluster0**

---

### Step 2: Navigate to Atlas Search

1. Click on your **"Cluster0"** cluster name
2. Look for tabs at the top
3. Click on the **"Atlas Search"** tab
   - It's between "Collections" and "Data Federation"

---

### Step 3: Create Search Index

1. Click the green **"Create Search Index"** button
2. You'll see two options:
   - Visual Editor
   - JSON Editor
3. Choose: **"JSON Editor"** ✅
4. Click **"Next"**

---

### Step 4: Select Database and Collection

1. **Index Name:** Type `chunk_vector_index`
2. **Database:** Select `supportpilot`
3. **Collection:** Select `chunks`

**Important:** The collection `chunks` might not exist yet! That's OK - it will be created when you upload documents. You can still create the index.

---

### Step 5: Paste the Index Definition

1. You'll see a large text box with default JSON
2. **Delete ALL the existing JSON**
3. **Paste this EXACT JSON:**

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

---

### Step 6: Review and Create

1. Review the settings:
   - Index Name: `chunk_vector_index`
   - Database: `supportpilot`
   - Collection: `chunks`
   - Definition: (the JSON above)
2. Click **"Create Search Index"** button

---

### Step 7: Wait for Index to Build

1. You'll see the index status as **"Building"** or **"Initial Sync"**
2. This takes **2-5 minutes** ⏱️
3. When ready, status will change to **"Active"** ✅
4. You can refresh the page to check status

---

## ✅ Verification

After the index is created and active, you should see:

**Index Name:** `chunk_vector_index`
**Status:** Active (green checkmark)
**Type:** Search Index
**Database:** supportpilot
**Collection:** chunks

---

## 🐛 Troubleshooting

### "Collection 'chunks' doesn't exist"

**Solution:** That's OK! Create the index anyway. The collection will be created when you upload your first document.

### "Index creation failed"

**Solution:**

- Make sure you selected "JSON Editor" (not Visual Editor)
- Verify the JSON is EXACTLY as shown above
- No extra commas or brackets
- numDimensions must be exactly `768`

### "Can't find Atlas Search tab"

**Solution:**

- Make sure you're in the correct cluster (Cluster0)
- Try clicking on "Browse Collections" first, then go back
- Atlas Search might be under "Search" in the left sidebar

### Index stays in "Building" status for long time

**Solution:**

- Wait 5-10 minutes
- Refresh the page
- For free tier (M0), building can take longer
- If stuck > 15 minutes, delete and recreate

---

## 📸 Visual Guide

### Where to Find Atlas Search:

```
MongoDB Atlas Dashboard
  └─ Clusters
      └─ Cluster0 (click)
          └─ Tabs at top:
              • Overview
              • Collections
              • Atlas Search  ⬅️ Click here!
              • Data Federation
```

### Create Index Button:

```
Atlas Search Tab
  └─ [+ Create Search Index] button (green, top right)
```

### JSON Editor Option:

```
Choose Configuration Method
  ┌─────────────────────┐
  │  Visual Editor      │
  │  JSON Editor    ✅  │  ⬅️ Select this
  └─────────────────────┘
  [Next] button
```

---

## 🎯 After Creating Index

Once the index status shows **"Active"**:

1. ✅ Index is ready!
2. ✅ Your backend can now use vector search
3. ✅ Documents will be searchable after upload
4. ✅ Ready to deploy frontend!

---

## 💡 What This Index Does

This vector search index allows:

- **Semantic search** through document chunks
- **Fast retrieval** of similar content
- **Filtered search** by bot (multi-tenant support)
- **Cosine similarity** matching for embeddings

The index is specifically configured for:

- **768-dimensional embeddings** (from Gemini text-embedding-004)
- **Vector field:** `embedding` (where embeddings are stored)
- **Filter field:** `bot` (to separate different bots' data)

---

## ✅ Ready!

**After the index is Active, you're ready to:**

1. ✅ Backend will work with vector search
2. ✅ Can deploy frontend
3. ✅ Can upload and search documents

**Tell me when the index shows "Active" status!** 🚀
