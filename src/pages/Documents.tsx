import React, { useState } from 'react';
import { FileText, Search, Trash2, Eye, Layers, MessageSquareText, FileCode2 } from 'lucide-react';
import { Document, DocumentDetail, SearchResult } from '../types';
import { getDocumentById, searchChunks } from '../services/api';
import { DocumentUpload } from '../components/DocumentUpload';
import { LoadingSpinner } from '../components/LoadingSpinner';

interface DocumentsPageProps {
  documents: Document[];
  onUploadSuccess: (doc: Document) => void;
  onDeleteDocument: (id: string) => void;
  onAskQuestionAboutDoc: (docId: string) => void;
}

export const Documents: React.FC<DocumentsPageProps> = ({
  documents,
  onUploadSuccess,
  onDeleteDocument,
  onAskQuestionAboutDoc,
}) => {
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [docDetail, setDocDetail] = useState<DocumentDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // Semantic Search Testing state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleInspectDoc = async (id: string) => {
    setSelectedDocId(id);
    setIsLoadingDetail(true);
    try {
      const detail = await getDocumentById(id);
      setDocDetail(detail);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleSearchChunks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await searchChunks(searchQuery, selectedDocId || undefined);
      setSearchResults(results);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Document Management</h1>
          <p className="text-xs text-slate-500">
            View, inspect, and test vector similarity search across all document chunks
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Upload & Document Selector */}
        <div className="space-y-6 lg:col-span-1">
          <DocumentUpload onUploadSuccess={onUploadSuccess} />

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Document Index ({documents.length})</h3>
            <div className="space-y-2">
              {documents.map((doc) => {
                const isSelected = selectedDocId === doc.id;
                return (
                  <div
                    key={doc.id}
                    onClick={() => handleInspectDoc(doc.id)}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-indigo-50/80 border-indigo-300 font-bold text-indigo-950'
                        : 'bg-slate-50/50 border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span className="truncate">{doc.filename}</span>
                    </div>
                    <span className="text-[10px] bg-white px-2 py-0.5 rounded border border-slate-200 font-semibold shrink-0">
                      {doc.total_chunks} chunks
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Chunk Viewer & Semantic Search */}
        <div className="lg:col-span-2 space-y-6">
          {/* Semantic Search Tool */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Semantic Search Tester</h3>
                <p className="text-xs text-slate-500">Query FAISS vector store directly to test chunk retrieval</p>
              </div>
              <span className="text-xs font-semibold px-2 py-1 bg-violet-50 text-violet-700 rounded-lg border border-violet-100">
                FAISS L2 Similarity
              </span>
            </div>

            <form onSubmit={handleSearchChunks} className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter query to find top-K matching chunks..."
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-indigo-500 text-slate-900"
              />
              <button
                type="submit"
                disabled={isSearching || !searchQuery.trim()}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
            </form>

            {isSearching && <LoadingSpinner label="Searching FAISS vector index..." size="sm" />}

            {searchResults.length > 0 && (
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Top Matching Chunks:</h4>
                <div className="space-y-2">
                  {searchResults.map((res, i) => (
                    <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                      <div className="flex items-center justify-between text-slate-600 font-semibold">
                        <span>{res.document_name} (Page {res.page_number || 'N/A'})</span>
                        <span className="text-[10px] text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">
                          Score: {res.score}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-slate-800 leading-relaxed bg-white p-2 rounded border border-slate-100">
                        {res.content}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Inspected Document Detail / Chunk Inspector */}
          {selectedDocId && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              {isLoadingDetail ? (
                <LoadingSpinner label="Loading document chunks..." />
              ) : docDetail ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{docDetail.filename}</h3>
                      <p className="text-xs text-slate-500">
                        Uploaded on {docDetail.upload_date} • {docDetail.total_chunks} total chunks
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onAskQuestionAboutDoc(docDetail.id)}
                        className="px-3 py-1.5 bg-indigo-600 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        <MessageSquareText className="w-3.5 h-3.5" />
                        <span>Query in Chat</span>
                      </button>
                      <button
                        onClick={() => {
                          onDeleteDocument(docDetail.id);
                          setSelectedDocId(null);
                        }}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-700">Chunk Inspector ({docDetail.chunks.length}):</h4>
                    <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
                      {docDetail.chunks.map((chk) => (
                        <div key={chk.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                          <div className="flex items-center justify-between text-slate-500 font-bold text-[11px]">
                            <span>Chunk #{chk.chunk_index + 1}</span>
                            <span>Page {chk.page_number || 'N/A'}</span>
                          </div>
                          <p className="font-mono text-[11px] text-slate-800 leading-relaxed bg-white p-2 rounded border border-slate-100">
                            {chk.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400">Select a document to inspect chunks.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
