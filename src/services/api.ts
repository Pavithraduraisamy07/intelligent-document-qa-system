import axios from 'axios';
import { Document, DocumentDetail, ChatMessage, SystemHealth, SearchResult, SourceReference } from '../types';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getHealthStatus = async (): Promise<SystemHealth> => {
  const response = await api.get<SystemHealth>('/health');
  return response.data;
};

export const getDocuments = async (): Promise<Document[]> => {
  const response = await api.get<Document[]>('/documents');
  return response.data;
};

export const getDocumentById = async (id: string): Promise<DocumentDetail> => {
  const response = await api.get<DocumentDetail>(`/documents/${id}`);
  return response.data;
};

export const uploadDocument = async (file: File): Promise<Document> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post<Document>('/documents/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const deleteDocument = async (id: string): Promise<{ message: string }> => {
  const response = await api.delete<{ message: string }>(`/documents/${id}`);
  return response.data;
};

export const sendChatMessage = async (
  question: string,
  documentId?: string
): Promise<{ answer: string; sources: SourceReference[] }> => {
  const response = await api.post<{ answer: string; sources: SourceReference[] }>('/chat', {
    question,
    document_id: documentId || undefined,
  });
  return response.data;
};

export const searchChunks = async (
  question: string,
  documentId?: string,
  topK = 5
): Promise<SearchResult[]> => {
  const response = await api.post<SearchResult[]>('/search', {
    question,
    document_id: documentId || undefined,
    top_k: topK,
  });
  return response.data;
};
