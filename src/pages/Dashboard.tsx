import React from 'react';
import { FileText, Layers, MessageSquare, CheckCircle, ArrowRight, Zap, ShieldCheck } from 'lucide-react';
import { DocumentUpload } from '../components/DocumentUpload';
import { DocumentList } from '../components/DocumentList';
import { Document, SystemHealth } from '../types';

interface DashboardProps {
  documents: Document[];
  health: SystemHealth | null;
  questionsCount: number;
  onUploadSuccess: (doc: Document) => void;
  onDeleteDocument: (id: string) => void;
  onNavigateToChat: (docId?: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  documents,
  health,
  questionsCount,
  onUploadSuccess,
  onDeleteDocument,
  onNavigateToChat,
}) => {
  const totalChunks = documents.reduce((acc, d) => acc + d.total_chunks, 0);

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>RAG-Powered AI Document Intelligence</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Intelligent Document QA
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Upload your documents and ask intelligent questions using Retrieval-Augmented Generation (RAG). Fast vector search with FAISS and grounded answers via Groq LLM.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigateToChat()}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
            >
              <span>Ask Questions Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Decorative ambient lighting */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-indigo-600/10 blur-3xl rounded-full -mr-10 pointer-events-none" />
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-lg">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Documents</p>
            <h3 className="text-xl font-extrabold text-slate-900">{documents.length}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Chunks</p>
            <h3 className="text-xl font-extrabold text-slate-900">{totalChunks}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center font-bold text-lg">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Questions Asked</p>
            <h3 className="text-xl font-extrabold text-slate-900">{questionsCount}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-lg">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">System Status</p>
            <h3 className="text-sm font-extrabold text-emerald-600">
              {health?.status === 'ok' ? 'Online & Ready' : 'Operational'}
            </h3>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Document Upload Area */}
        <div className="lg:col-span-1">
          <DocumentUpload onUploadSuccess={onUploadSuccess} />
        </div>

        {/* Uploaded Documents List */}
        <div className="lg:col-span-2">
          <DocumentList
            documents={documents}
            onDeleteDocument={onDeleteDocument}
            onAskQuestionAboutDoc={(docId) => onNavigateToChat(docId)}
          />
        </div>
      </div>
    </div>
  );
};
