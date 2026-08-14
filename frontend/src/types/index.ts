export interface Document {
  id: string;
  filename: string;
  file_type: string;
  upload_date: string;
  total_chunks: number;
}

export interface Chunk {
  id: string;
  document_id: string;
  chunk_index: number;
  page_number: number | null;
  content: string;
}

export interface DocumentDetail extends Document {
  file_path: string;
  chunks: Chunk[];
}

export interface SourceReference {
  document: string;
  page: number | null;
  content: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  sources?: SourceReference[];
  timestamp: string;
  isError?: boolean;
}

export interface SystemHealth {
  status: string;
  system: string;
  groq_available: boolean;
  groq_model: string;
  total_documents: number;
  vector_store_status: string;
}

export interface SearchResult {
  document_id: string;
  document_name: string;
  chunk_index: number;
  page_number: number | null;
  content: string;
  score: number;
}
