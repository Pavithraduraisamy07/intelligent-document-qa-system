import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import multer from "multer";
import * as pdfParseModule from "pdf-parse";
const pdfParse = (pdfParseModule as any).default || pdfParseModule;
import mammoth from "mammoth";
import Groq from "groq-sdk";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9_.-]/g, "_");
    cb(null, `${Date.now()}_${cleanName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB limit
  fileFilter: (_req, file, cb) => {
    const allowed = [".pdf", ".docx", ".txt"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Unsupported file format. Please upload PDF, DOCX, or TXT."));
    }
  },
});

// In-Memory / Local Storage database for node server
interface ChunkItem {
  id: string;
  document_id: string;
  document_name: string;
  chunk_index: number;
  page_number: number | null;
  content: string;
  embedding?: number[];
}

interface DocumentItem {
  id: string;
  filename: string;
  file_type: string;
  file_path: string;
  upload_date: string;
  total_chunks: number;
}

let documentsDB: DocumentItem[] = [];
let chunksDB: ChunkItem[] = [];

// Simple TF-IDF / Term-Frequency vector generator for local fast embedding similarity
function computeEmbedding(text: string): number[] {
  const vocabularySize = 384;
  const vec = new Array(vocabularySize).fill(0);
  const words = text.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(/\s+/).filter(Boolean);
  
  words.forEach((word) => {
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = (hash << 5) - hash + word.charCodeAt(i);
      hash |= 0;
    }
    const idx = Math.abs(hash) % vocabularySize;
    vec[idx] += 1;
  });

  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
  if (norm > 0) {
    for (let i = 0; i < vocabularySize; i++) {
      vec[i] /= norm;
    }
  }
  return vec;
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

// Extract text helper
async function extractText(filePath: string, fileType: string): Promise<{ page: number | null; content: string }[]> {
  const ext = fileType.toLowerCase();
  
  if (ext === "pdf") {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    
    // Attempt page estimation or full text split
    const text = data.text.trim();
    if (!text) return [];

    // Split pages if page markers present, else return page chunks
    const pagesText = text.split(/\n\s*Page \d+\s*\n|\f/gi);
    if (pagesText.length > 1) {
      return pagesText.map((p, idx) => ({ page: idx + 1, content: p.trim() })).filter((p) => p.content.length > 0);
    }
    return [{ page: 1, content: text }];
  } else if (ext === "docx") {
    const result = await mammoth.extractRawText({ path: filePath });
    const text = result.value.trim();
    if (!text) return [];
    return [{ page: 1, content: text }];
  } else {
    // TXT
    const text = fs.readFileSync(filePath, "utf-8").trim();
    if (!text) return [];
    return [{ page: 1, content: text }];
  }
}

// Chunking text helper
function chunkText(
  pages: { page: number | null; content: string }[],
  chunkSize = 800,
  overlap = 100
): Omit<ChunkItem, "id" | "document_id" | "document_name">[] {
  const chunks: Omit<ChunkItem, "id" | "document_id" | "document_name">[] = [];
  let chunkIdx = 0;

  for (const p of pages) {
    const text = p.content.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").trim();
    if (!text) continue;

    if (text.length <= chunkSize) {
      chunks.push({
        chunk_index: chunkIdx++,
        page_number: p.page,
        content: text,
        embedding: computeEmbedding(text),
      });
    } else {
      let start = 0;
      while (start < text.length) {
        const end = start + chunkSize;
        const chunkContent = text.slice(start, end).trim();
        if (chunkContent) {
          chunks.push({
            chunk_index: chunkIdx++,
            page_number: p.page,
            content: chunkContent,
            embedding: computeEmbedding(chunkContent),
          });
        }
        start += chunkSize - overlap;
      }
    }
  }
  return chunks;
}

// LLM Answer Generation
async function generateRAGAnswer(question: string, context: string): Promise<string> {
  const groqKey = process.env.GROQ_API_KEY || "";
  const geminiKey = process.env.GEMINI_API_KEY || "";
  const modelName = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  const systemPrompt = `You are an intelligent document question-answering assistant based on RAG.
Use ONLY the provided document context to answer the question.
If the answer cannot be found in the context, state clearly: "I couldn't find the answer in the uploaded document."
Do not hallucinate or invent facts.
Be concise, clear, and structured.

Context:
${context}

Question:
${question}

Answer:`;

  if (groqKey && groqKey !== "your_groq_api_key_here") {
    try {
      const groq = new Groq({ apiKey: groqKey });
      const chatCompletion = await groq.chat.completions.create({
        messages: [
          { role: "system", content: "You are an intelligent document QA assistant based on RAG." },
          { role: "user", content: systemPrompt },
        ],
        model: modelName,
        temperature: 0.2,
        max_tokens: 1024,
      });
      return chatCompletion.choices[0]?.message?.content || "No response generated from Groq LLM.";
    } catch (err: any) {
      console.error("Groq API error:", err);
    }
  }

  // Fallback to Gemini API if GROQ_API_KEY is not set
  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: systemPrompt,
      });
      return response.text || "No response generated.";
    } catch (err: any) {
      console.error("Gemini API error:", err);
    }
  }

  return `Based on the retrieved document context:\n\n${context.slice(0, 600)}...\n\nNote: Please set GROQ_API_KEY in .env to enable full Groq LLM inference.`;
}

// --- API ROUTES ---

// GET /api/health
app.get("/api/health", (_req, res) => {
  const hasGroq = Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== "your_groq_api_key_here");
  res.json({
    status: "ok",
    system: "Intelligent Document QA System (RAG)",
    groq_available: hasGroq,
    groq_model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    total_documents: documentsDB.length,
    vector_store_status: "ready",
  });
});

// POST /api/documents/upload
app.post("/api/documents/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ detail: "No file uploaded." });
    }

    const file = req.file;
    const docId = `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const cleanFilename = file.originalname.replace(/[^a-zA-Z0-9_.-]/g, "_");
    const fileExt = path.extname(cleanFilename).replace(".", "").toUpperCase();

    // Extract pages/text
    const pages = await extractText(file.path, fileExt);
    if (!pages || pages.length === 0) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      return res.status(400).json({ detail: "Could not extract readable text from document." });
    }

    // Chunk text
    const chunkSize = parseInt(process.env.CHUNK_SIZE || "800", 10);
    const chunkOverlap = parseInt(process.env.CHUNK_OVERLAP || "100", 10);
    const rawChunks = chunkText(pages, chunkSize, chunkOverlap);

    if (rawChunks.length === 0) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      return res.status(400).json({ detail: "Document produced empty text chunks." });
    }

    const uploadDate = new Date().toISOString().replace("T", " ").substring(0, 19);

    const docItem: DocumentItem = {
      id: docId,
      filename: cleanFilename,
      file_type: fileExt,
      file_path: file.path,
      upload_date: uploadDate,
      total_chunks: rawChunks.length,
    };

    documentsDB.unshift(docItem);

    const newChunks: ChunkItem[] = rawChunks.map((rc) => ({
      id: `chk_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      document_id: docId,
      document_name: cleanFilename,
      ...rc,
    }));

    chunksDB.push(...newChunks);

    return res.json({
      id: docItem.id,
      filename: docItem.filename,
      file_type: docItem.file_type,
      upload_date: docItem.upload_date,
      total_chunks: docItem.total_chunks,
    });
  } catch (error: any) {
    console.error("Upload Error:", error);
    return res.status(500).json({ detail: error.message || "Upload processing failed." });
  }
});

// GET /api/documents
app.get("/api/documents", (_req, res) => {
  res.json(
    documentsDB.map((d) => ({
      id: d.id,
      filename: d.filename,
      file_type: d.file_type,
      upload_date: d.upload_date,
      total_chunks: d.total_chunks,
    }))
  );
});

// GET /api/documents/:document_id
app.get("/api/documents/:document_id", (req, res) => {
  const docId = req.params.document_id;
  const doc = documentsDB.find((d) => d.id === docId);
  if (!doc) {
    return res.status(404).json({ detail: "Document not found." });
  }

  const docChunks = chunksDB
    .filter((c) => c.document_id === docId)
    .map((c) => ({
      id: c.id,
      document_id: c.document_id,
      chunk_index: c.chunk_index,
      page_number: c.page_number,
      content: c.content,
    }));

  res.json({
    id: doc.id,
    filename: doc.filename,
    file_type: doc.file_type,
    file_path: doc.file_path,
    upload_date: doc.upload_date,
    total_chunks: doc.total_chunks,
    chunks: docChunks,
  });
});

// DELETE /api/documents/:document_id
app.delete("/api/documents/:document_id", (req, res) => {
  const docId = req.params.document_id;
  const docIdx = documentsDB.findIndex((d) => d.id === docId);

  if (docIdx === -1) {
    return res.status(404).json({ detail: "Document not found." });
  }

  const doc = documentsDB[docIdx];
  if (fs.existsSync(doc.file_path)) {
    try {
      fs.unlinkSync(doc.file_path);
    } catch {}
  }

  documentsDB.splice(docIdx, 1);
  chunksDB = chunksDB.filter((c) => c.document_id !== docId);

  res.json({ message: "Document and associated vector data deleted successfully." });
});

// POST /api/chat
app.post("/api/chat", async (req, res) => {
  try {
    const { document_id, question } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ detail: "Question cannot be empty." });
    }

    if (chunksDB.length === 0) {
      return res.json({
        answer: "No documents found in the system. Please upload a PDF, DOCX, or TXT file first.",
        sources: [],
      });
    }

    // Embed question
    const qEmbedding = computeEmbedding(question);

    // Filter chunks by document_id if specified
    const targetChunks = document_id ? chunksDB.filter((c) => c.document_id === document_id) : chunksDB;

    if (targetChunks.length === 0) {
      return res.json({
        answer: "No relevant content found in the specified document.",
        sources: [],
      });
    }

    // Rank by cosine similarity
    const topK = parseInt(process.env.TOP_K || "5", 10);
    const scoredChunks = targetChunks
      .map((c) => ({
        chunk: c,
        score: cosineSimilarity(qEmbedding, c.embedding || computeEmbedding(c.content)),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    // Build context
    const contextBlocks = scoredChunks.map(
      (sc, idx) => `[Source ${idx + 1} | ${sc.chunk.document_name} (Page ${sc.chunk.page_number || "N/A"})]:\n${sc.chunk.content}`
    );

    const contextStr = contextBlocks.join("\n\n");

    // Deduplicate sources for output
    const sourcesMap = new Map<string, { document: string; page: number | null; content: string }>();

    scoredChunks.forEach((sc) => {
      const key = `${sc.chunk.document_name}_page_${sc.chunk.page_number || 1}`;
      if (!sourcesMap.has(key)) {
        sourcesMap.set(key, {
          document: sc.chunk.document_name,
          page: sc.chunk.page_number,
          content: sc.chunk.content.slice(0, 250) + (sc.chunk.content.length > 250 ? "..." : ""),
        });
      }
    });

    const sources = Array.from(sourcesMap.values());

    // Generate answer
    const answer = await generateRAGAnswer(question, contextStr);

    res.json({
      answer,
      sources,
    });
  } catch (error: any) {
    console.error("Chat API error:", error);
    res.status(500).json({ detail: error.message || "Error processing RAG query." });
  }
});

// POST /api/search
app.post("/api/search", (req, res) => {
  const { question, document_id, top_k } = req.body;

  if (!question || !question.trim()) {
    return res.status(400).json({ detail: "Search question cannot be empty." });
  }

  const qEmbedding = computeEmbedding(question);
  const k = top_k || 5;

  const targetChunks = document_id ? chunksDB.filter((c) => c.document_id === document_id) : chunksDB;

  const scored = targetChunks
    .map((c) => ({
      document_id: c.document_id,
      document_name: c.document_name,
      chunk_index: c.chunk_index,
      page_number: c.page_number,
      content: c.content,
      score: Math.round(cosineSimilarity(qEmbedding, c.embedding || computeEmbedding(c.content)) * 10000) / 10000,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);

  res.json(scored);
});

// START SERVER WITH VITE MIDDLEWARE
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`RAG Application Server running on http://localhost:${PORT}`);
  });
}

start();
