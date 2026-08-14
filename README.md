# Intelligent Document Question Answering System Based on RAG

A professional AI-powered web application for uploading documents (PDF, DOCX, TXT) and asking questions with accurate, grounded answers powered by Retrieval-Augmented Generation (RAG), FAISS vector store, and Groq LLM.

![RAG System Architecture](https://img.shields.io/badge/Architecture-RAG%20%7C%20FAISS%20%7C%20Groq%20LLM-blue)
![Python](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python%203.11+-green)
![React](https://img.shields.io/badge/Frontend-React%20%7C%20TypeScript%20%7C%20Tailwind-61dafb)

---

## 🚀 Features

- **Multi-Format Document Ingestion**: Upload PDF, DOCX, and TXT files with page preservation.
- **Smart Chunking & Embeddings**: Clean text extraction, overlapping sliding window chunking, and vector embedding generation.
- **Vector Search with FAISS**: Instant L2 cosine similarity search over local vector stores.
- **Grounded LLM Generation via Groq**: Fast response generation using Groq LLM models (`llama-3.3-70b-versatile`) with strict context grounding to prevent hallucinations.
- **Source Citation & Page References**: Every answer displays source document metadata and exact page numbers used to derive the answer.
- **Document Management**: View document statistics, chunk counts, semantic search tab, and deletion controls.
- **Modern Responsive Dashboard**: Clean UI with dark/light visual cues, stats cards, drag-and-drop upload, and interactive chat interface.

---

## 🛠️ Tech Stack

### Frontend
- **React 19 + TypeScript + Vite**
- **Tailwind CSS** for responsive styling
- **Lucide Icons & Motion** for smooth UI feedback
- **Axios** for REST API communication

### Backend
- **Python 3.11+ / FastAPI / Uvicorn**
- **PyPDF2 / python-docx** for document processing
- **sentence-transformers (`all-MiniLM-L6-v2`)** or TF-IDF vectorizer for local embeddings
- **FAISS** for local vector similarity search
- **Groq Python SDK** (`groq`) for high-speed inference
- **SQLite** for structured document & chunk metadata storage

---

## 📂 Project Structure

```
intelligent-document-rag/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── DocumentUpload.tsx
│   │   │   ├── DocumentList.tsx
│   │   │   ├── ChatWindow.tsx
│   │   │   ├── ChatMessage.tsx
│   │   │   ├── SourceReference.tsx
│   │   │   └── LoadingSpinner.tsx
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Documents.tsx
│   │   │   └── Chat.tsx
│   │   ├── services/
│   │   │   └── api.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── documents.py
│   │   │   ├── chat.py
│   │   │   └── health.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── database.py
│   │   ├── models/
│   │   │   └── document.py
│   │   ├── schemas/
│   │   │   ├── document.py
│   │   │   └── chat.py
│   │   ├── services/
│   │   │   ├── document_processor.py
│   │   │   ├── chunker.py
│   │   │   ├── embeddings.py
│   │   │   ├── vector_store.py
│   │   │   ├── rag_service.py
│   │   │   └── groq_service.py
│   │   └── utils/
│   │       └── file_utils.py
│   ├── uploads/
│   ├── vector_store/
│   ├── requirements.txt
│   └── .env.example
│
├── README.md
└── .gitignore
```

---

## ⚡ Quick Start & Running the Application

### 1. Environment Setup

Copy `.env.example` to `.env` in the root or `backend/` directory:

```bash
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=llama-3.3-70b-versatile
DATABASE_URL=sqlite:///./rag.db
CHUNK_SIZE=800
CHUNK_OVERLAP=100
TOP_K=5
```

Obtain a free Groq API Key at [console.groq.com](https://console.groq.com/keys).

---

### 2. Backend Setup (Windows PowerShell / Linux)

```powershell
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment
# On Windows PowerShell:
.\.venv\Scripts\activate
# On Linux/macOS:
# source .venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Start FastAPI server
uvicorn app.main:app --reload --port 8000
```

The API will be live at `http://localhost:8000`. API Documentation is available at `http://localhost:8000/docs`.

---

### 3. Frontend Setup

```powershell
# Open a new terminal in project root or frontend
cd frontend

# Install node dependencies
npm install

# Start Vite development server
npm run dev
```

Open `http://localhost:3000` in your web browser.

---

## 🔄 How the RAG Pipeline Works

1. **Upload & Extraction**: When a PDF/DOCX/TXT file is uploaded, page text and page boundaries are extracted.
2. **Text Cleaning & Chunking**: Sentences are cleaned and split into overlapping chunks (default 800 chars with 100 char overlap) preserving page numbers.
3. **Vector Embeddings & FAISS**: Chunks are converted to dense vector embeddings and indexed into a FAISS L2 similarity index alongside SQLite metadata.
4. **Similarity Query**: User questions are embedded and matched against FAISS index to pull top $K$ ($K=5$) relevant chunks.
5. **Grounded Generation**: The retrieved chunk text is formatted into a strict system prompt and sent to Groq (`llama-3.3-70b-versatile`).
6. **Sources Display**: The response includes structured citation references with exact document names and page numbers.

---

## 🛡️ API Endpoints

- `POST /api/documents/upload` - Upload PDF, DOCX, or TXT document
- `GET /api/documents` - Get list of uploaded documents
- `GET /api/documents/{document_id}` - Get single document details & chunks
- `DELETE /api/documents/{document_id}` - Delete document and purge vector index
- `POST /api/chat` - Query RAG system with user question
- `POST /api/search` - Execute direct semantic similarity search over document chunks
- `GET /api/health` - Check API and vector store health status

---

## 📄 License
Apache License 2.0
