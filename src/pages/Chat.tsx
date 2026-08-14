import React from 'react';
import { FileText, CheckCircle2, MessageSquare, PlusCircle } from 'lucide-react';
import { ChatWindow } from '../components/ChatWindow';
import { Document, ChatMessage } from '../types';

interface ChatPageProps {
  documents: Document[];
  selectedDocumentId: string;
  setSelectedDocumentId: (id: string) => void;
  messages: ChatMessage[];
  onSendMessage: (question: string, documentId?: string) => Promise<void>;
  onClearChat: () => void;
  isLoading: boolean;
  onNavigateToUpload: () => void;
}

export const Chat: React.FC<ChatPageProps> = ({
  documents,
  selectedDocumentId,
  setSelectedDocumentId,
  messages,
  onSendMessage,
  onClearChat,
  isLoading,
  onNavigateToUpload,
}) => {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto h-[calc(100vh-4rem)] flex flex-col space-y-4">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">RAG Question Answering</h1>
          <p className="text-xs text-slate-500">Ask questions grounded in uploaded document context</p>
        </div>
      </div>

      {/* Main Split Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-0">
        {/* Left Side: Document Scope Selector */}
        <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col space-y-4 overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Select Document Context</h3>
            <button
              onClick={onNavigateToUpload}
              className="text-indigo-600 hover:text-indigo-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Upload</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {/* All Documents Option */}
            <div
              onClick={() => setSelectedDocumentId('')}
              className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                selectedDocumentId === ''
                  ? 'bg-indigo-600 text-white font-bold border-indigo-600 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>All Documents ({documents.length})</span>
              </div>
              {selectedDocumentId === '' && <CheckCircle2 className="w-4 h-4 text-white" />}
            </div>

            {/* Individual Documents */}
            {documents.map((doc) => {
              const isSelected = selectedDocumentId === doc.id;
              return (
                <div
                  key={doc.id}
                  onClick={() => setSelectedDocumentId(doc.id)}
                  className={`p-3 rounded-xl border text-xs cursor-pointer transition-all space-y-1 ${
                    isSelected
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-950 font-bold'
                      : 'bg-slate-50/50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 truncate">
                    <div className="flex items-center gap-2 truncate">
                      <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span className="truncate">{doc.filename}</span>
                    </div>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">
                    {doc.total_chunks} chunks • {doc.file_type}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Interactive Chat Window */}
        <div className="lg:col-span-3 h-full min-h-0">
          <ChatWindow
            messages={messages}
            onSendMessage={onSendMessage}
            onClearChat={onClearChat}
            isLoading={isLoading}
            documents={documents}
            selectedDocumentId={selectedDocumentId}
            setSelectedDocumentId={setSelectedDocumentId}
          />
        </div>
      </div>
    </div>
  );
};
