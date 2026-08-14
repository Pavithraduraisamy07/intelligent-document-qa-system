import React, { useState, useRef, useEffect } from 'react';
import { Send, Trash2, Bot, Sparkles, Filter } from 'lucide-react';
import { ChatMessage as ChatMessageType, Document } from '../types';
import { ChatMessage } from './ChatMessage';
import { LoadingSpinner } from './LoadingSpinner';

interface ChatWindowProps {
  messages: ChatMessageType[];
  onSendMessage: (question: string, documentId?: string) => Promise<void>;
  onClearChat: () => void;
  isLoading: boolean;
  documents: Document[];
  selectedDocumentId: string;
  setSelectedDocumentId: (id: string) => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  messages,
  onSendMessage,
  onClearChat,
  isLoading,
  documents,
  selectedDocumentId,
  setSelectedDocumentId,
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const questionText = input.trim();
    setInput('');
    await onSendMessage(questionText, selectedDocumentId || undefined);
  };

  const selectedDoc = documents.find((d) => d.id === selectedDocumentId);

  return (
    <div className="flex flex-col h-full bg-slate-50 border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
      {/* Chat Header */}
      <div className="px-5 py-3.5 bg-white border-b border-slate-200/80 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">RAG Chat Assistant</h2>
            <p className="text-xs text-slate-500">
              {selectedDoc
                ? `Scoped to: ${selectedDoc.filename}`
                : 'Searching all uploaded documents'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Document Scope Filter Selector */}
          <div className="flex items-center gap-1.5 bg-slate-100/80 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={selectedDocumentId}
              onChange={(e) => setSelectedDocumentId(e.target.value)}
              className="bg-transparent text-slate-800 font-medium focus:outline-hidden cursor-pointer"
            >
              <option value="">All Documents ({documents.length})</option>
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.filename}
                </option>
              ))}
            </select>
          </div>

          {messages.length > 0 && (
            <button
              onClick={onClearChat}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              title="Clear Chat"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400 max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-500">
              <Sparkles className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 mb-1">
                Ask Questions About Your Documents
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                The RAG pipeline retrieves relevant document chunks and uses Groq LLM to generate precise, grounded answers with citations.
              </p>
            </div>
            <div className="w-full space-y-2 pt-2">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Example Questions:</p>
              {[
                'What is the main objective of this document?',
                'Summarize the key findings and conclusions.',
                'What are the critical requirements mentioned?',
              ].map((sample, i) => (
                <button
                  key={i}
                  onClick={() => setInput(sample)}
                  className="w-full text-left text-xs bg-white border border-slate-200 p-2.5 rounded-xl text-slate-700 hover:bg-indigo-50/50 hover:border-indigo-200 transition-all font-medium truncate"
                >
                  "{sample}"
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
        )}

        {isLoading && (
          <div className="flex items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 w-fit">
            <LoadingSpinner size="sm" label="Searching FAISS vector database & generating answer via Groq LLM..." />
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-4 bg-white border-t border-slate-200/80 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            documents.length === 0
              ? 'Please upload a document first to ask questions...'
              : 'Ask a question about your document...'
          }
          disabled={isLoading || documents.length === 0}
          className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-hidden focus:border-indigo-500 focus:bg-white text-slate-900 placeholder-slate-400 font-medium transition-all"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim() || documents.length === 0}
          className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white font-semibold rounded-xl text-sm flex items-center gap-2 shadow-xs transition-all cursor-pointer disabled:cursor-not-allowed"
        >
          <span>Send</span>
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
