# 🤖 SupportPilot - AI-Powered Customer Support SaaS

An intelligent chatbot platform that enables businesses to create AI assistants trained on their own documents, providing 24/7 automated customer support.

## 🌟 Features

### ✅ Fully Implemented & Working

1. **User Authentication & Management**
   - Secure signup/login with JWT
   - Session management with httpOnly cookies
   - Protected routes and authorization

2. **Bot Creation & Management**
   - Create unlimited bots
   - Unique site keys for each bot
   - Domain whitelisting for security
   - Rotate security keys
   - Delete and manage bots

3. **Knowledge Base Management**
   - Upload documents (.txt, .md, .pdf)
   - Paste text directly
   - Document chunking and processing
   - Vector embeddings (768 dimensions)
   - MongoDB Atlas Vector Search with cosine similarity
   - Delete outdated documents

4. **AI-Powered Chat (RAG)**
   - Retrieval-Augmented Generation
   - Answers questions from uploaded documents
   - Powered by Google Gemini 2.0 Flash
   - Real-time streaming responses (SSE)
   - Context-aware conversations

5. **Testing Playground**
   - Test bot responses before deployment
   - Interactive chat interface
   - Real-time answer preview
   - Debug and improve bot quality

6. **Analytics & Monitoring**
   - Conversation tracking
   - View all chat transcripts
   - Unanswered questions dashboard
   - Handoff requests management
   - Usage statistics and charts
   - Activity monitoring

7. **Embeddable Widget** *(Works locally, Vercel deployment pending)*
   - Lightweight JavaScript widget
   - Cross-origin resource sharing
   - Domain security controls
   - Easy one-line integration

---

## 🏗️ Architecture

### Tech Stack

**Frontend:**
- React 18 with Vite
- React Query for state management
- CSS Modules for styling
- React Router for navigation

**Backend:**
- Node.js + Express
- MongoDB Atlas (Database + Vector Search)
- JWT authentication
- RESTful API + Server-Sent Events (SSE)

**AI/ML:**
- Google Gemini API
  - Chat: `gemini-2.0-flash-exp`
  - Embeddings: `text-embedding-004`
  - 768-dimensional vectors

**Infrastructure:**
- Vercel (Frontend & Backend)
- MongoDB Atlas (Database with Vector Search)
- GitHub (Version Control)

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- MongoDB Atlas account
- Google Gemini API key
- npm or yarn

### Installation

1. **Clone the repository:**
```bash
git clone https://github.com/rudrasheth/supportpilot.git
cd supportpilot
```

2. **Install dependencies:**

```bash
# Install root dependencies
npm install

# Install client dependencies
cd client
npm install

# Install server dependencies
cd ../server
npm install

# Install widget dependencies
cd ../widget
npm install
```

3. **Set up environment variables:**

**Server (.env):**
```env
NODE_ENV=development
PORT=4000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_min_32_chars
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key
CHAT_MODEL=gemini-2.0-flash-exp
EMBEDDING_MODEL=text-embedding-004
EMBEDDING_DIM=768
VECTOR_STRATEGY=atlas
VECTOR_INDEX_NAME=vector_index
```

**Client (.env.local):**
```env
VITE_API_URL=http://localhost:4000
VITE_WIDGET_URL=http://localhost:4000/widget.js
```

4. **Set up MongoDB Atlas Vector Search Index:**

In MongoDB Atlas, create a Search Index named `vector_index` on the `chunks` collection with this configuration:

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

5. **Run the application:**

```bash
# Terminal 1 - Start backend
cd server
npm run dev

# Terminal 2 - Start frontend
cd client
npm run dev

# Terminal 3 - Build widget (one-time)
cd widget
npm run build
```

6. **Access the application:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:4000
- API Health: http://localhost:4000/api/health

---

## 📖 Usage Guide

### For Platform Users:

1. **Sign Up**
   - Create an account at `/signup`
   - Verify your credentials

2. **Create a Bot**
   - Navigate to "All bots"
   - Enter a name for your bot
   - Bot is created with a unique site key

3. **Upload Knowledge**
   - Go to your bot's "Knowledge" section
   - Upload documents or paste text
   - Documents are automatically processed and embedded
   - Bot learns from your content

4. **Test in Playground**
   - Open the "Playground" section
   - Ask questions to test bot responses
   - Verify accuracy before deployment

5. **Monitor Performance**
   - View conversations in "Conversations"
   - Check unanswered questions
   - Manage handoff requests
   - Track analytics

### For Website Integration:

**To embed the bot on your website:**

1. Get your site key from the Install section
2. Add your domain to allowed domains
3. Add this snippet before `</body>`:

```html
<script src="http://localhost:4000/widget.js" 
        data-site-key="your_site_key_here" 
        async>
</script>
```

---

## 🗂️ Project Structure

```
supportpilot/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── api/           # API client & resources
│   │   ├── components/    # Reusable UI components
│   │   ├── features/      # Feature-specific components
│   │   ├── hooks/         # Custom React hooks
│   │   ├── lib/           # Utilities and helpers
│   │   ├── pages/         # Route pages
│   │   └── styles/        # Global styles
│   └── package.json
│
├── server/                # Backend Express API
│   ├── src/
│   │   ├── config/       # Configuration files
│   │   ├── controllers/  # Route controllers
│   │   ├── middleware/   # Express middleware
│   │   ├── models/       # MongoDB models
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   ├── utils/        # Utility functions
│   │   └── validators/   # Request validation
│   └── package.json
│
├── widget/               # Embeddable chat widget
│   ├── src/             # Widget source code
│   ├── dist/            # Built widget files
│   └── package.json
│
├── demo/                # Demo documents and examples
│   ├── knowledge/       # Sample knowledge base files
│   └── test-documents/  # Test documents
│
└── docs/                # Documentation
```

---

## 🔐 Security Features

- **JWT Authentication** with httpOnly cookies
- **CORS Protection** with whitelisted origins
- **Rate Limiting** on all API endpoints
- **Domain Whitelisting** for widget embedding
- **Input Validation** using Zod schemas
- **SQL Injection Protection** via MongoDB
- **XSS Prevention** with sanitized inputs
- **CSRF Protection** with origin validation

---

## 📊 Key Technologies

| Category | Technology |
|----------|-----------|
| Frontend | React, Vite, React Query |
| Backend | Node.js, Express |
| Database | MongoDB Atlas |
| Vector Search | MongoDB Atlas Vector Search |
| AI/LLM | Google Gemini API |
| Authentication | JWT, httpOnly Cookies |
| Deployment | Vercel |
| Version Control | Git, GitHub |

---

## 🎯 Core Features Deep Dive

### 1. Document Processing Pipeline

```
Upload → Chunking → Embedding → Vector DB → Search → Response
```

- Documents split into semantic chunks
- Each chunk embedded using Gemini embeddings
- Stored with 768-dimensional vectors
- Retrieved using cosine similarity search

### 2. RAG (Retrieval-Augmented Generation)

```
User Question → Vector Search → Relevant Chunks → LLM Context → AI Answer
```

- Semantic search finds relevant document chunks
- Chunks provided as context to LLM
- Gemini generates accurate, context-aware responses
- Streaming responses for real-time feel

### 3. Multi-tenancy

- Each user has isolated bots
- Bots have unique site keys
- Domain-based access control
- Secure data separation

---

## 🧪 Testing

### Available Test Documents

Located in `demo/` folder:

**Knowledge Base Examples:**
- `product-catalog.txt` - Product information
- `returns-policy.txt` - Return/refund policies
- `shipping-info.txt` - Shipping details

**Additional Tests:**
- `tech-startup-faq.md` - SaaS FAQ
- `ecommerce-policies.txt` - E-commerce policies
- `restaurant-menu.md` - Restaurant menu

### Sample Questions to Test:

```
"What is your return policy?"
"Do you ship internationally?"
"What are your pricing plans?"
"What appetizers do you have?"
```

---

## 🚀 Deployment

### Deployed URLs (Production)

- **Frontend:** https://supportpilot-coral.vercel.app
- **Backend:** https://supportpilot-api-two.vercel.app
- **Demo Widget:** https://demo-widget-tau.vercel.app

### Vercel Deployment

The project is configured for Vercel deployment:

**Frontend:** Automatically deploys from `client/` folder  
**Backend:** Automatically deploys from `server/` folder  
**Widget:** Built and served by backend

Environment variables must be set in Vercel dashboard.

---

## 📝 API Documentation

### Authentication Endpoints

```
POST /api/auth/signup      - Create new account
POST /api/auth/login       - Login user
POST /api/auth/logout      - Logout user
GET  /api/auth/me          - Get current user
PATCH /api/auth/me         - Update profile
```

### Bot Management

```
GET    /api/bots           - List all user's bots
POST   /api/bots           - Create new bot
GET    /api/bots/:id       - Get bot details
PATCH  /api/bots/:id       - Update bot
DELETE /api/bots/:id       - Delete bot
POST   /api/bots/:id/rotate-key - Rotate site key
```

### Documents

```
GET    /api/bots/:id/documents        - List documents
POST   /api/bots/:id/documents        - Upload document
POST   /api/bots/:id/documents/text   - Paste text
DELETE /api/bots/:id/documents/:docId - Delete document
```

### Playground

```
POST /api/bots/:id/playground/chat - Test bot (SSE stream)
```

### Widget API (Public)

```
GET  /widget.js                       - Widget script
GET  /api/widget/config/:siteKey      - Get bot config
POST /api/widget/chat                 - Chat with bot
POST /api/widget/feedback             - Submit feedback
POST /api/widget/handoff              - Request human
```

---

## 🐛 Known Limitations

1. **Widget Deployment:** Widget works locally, needs Vercel serverless configuration refinement
2. **File Size:** Document upload limited to reasonable sizes
3. **Language:** Currently optimized for English
4. **Streaming:** Some browsers may have SSE compatibility issues

---

## 🔮 Future Enhancements

- Widget customization (colors, position, avatar)
- Team collaboration features
- Email notifications
- Advanced analytics dashboard
- Multi-language support
- WhatsApp/SMS integration
- Live chat takeover
- A/B testing capabilities

---

## 👥 Contributing

This is a hackathon/portfolio project. For improvements or bug reports, please open an issue.

---

## 📄 License

MIT License - See LICENSE file for details

---

## 👨‍💻 Author

**Rudra Sheth**
- GitHub: [@rudrasheth](https://github.com/rudrasheth)
- Email: rudrasheth2201@gmail.com

---

## 🙏 Acknowledgments

- Google Gemini API for AI capabilities
- MongoDB Atlas for vector search
- Vercel for hosting
- React community for excellent tools

---

## 📸 Screenshots

### Dashboard
![Dashboard](./docs/screenshots/dashboard.png)

### Bot Management
![Bots](./docs/screenshots/bots.png)

### Knowledge Base
![Knowledge](./docs/screenshots/knowledge.png)

### Playground
![Playground](./docs/screenshots/playground.png)

### Analytics
![Analytics](./docs/screenshots/analytics.png)

---

**Built with ❤️ for making customer support intelligent and accessible**
