import React from 'react';
import { LayoutDashboard, FileText, MessageSquareText, Search, Sparkles } from 'lucide-react';

interface SidebarProps {
  activeTab: 'dashboard' | 'documents' | 'chat';
  setActiveTab: (tab: 'dashboard' | 'documents' | 'chat') => void;
  documentCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, documentCount }) => {
  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'documents',
      label: 'Documents',
      icon: FileText,
      badge: documentCount > 0 ? documentCount : null,
    },
    {
      id: 'chat',
      label: 'Ask Questions',
      icon: MessageSquareText,
      badge: 'RAG',
    },
  ] as const;

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 min-h-[calc(100vh-4rem)] border-r border-slate-800">
      <div className="p-4 border-b border-slate-800/80">
        <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-700/50 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-200">RAG Pipeline</p>
            <p className="text-[11px] text-slate-400">FAISS + Embeddings</p>
          </div>
        </div>
      </div>

      <nav className="p-3 space-y-1 flex-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge !== null && (
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-indigo-500/30 text-white'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80">
        <div className="rounded-xl bg-slate-800/40 p-3.5 border border-slate-800 text-xs text-slate-400 space-y-2">
          <div className="flex items-center justify-between text-slate-300 font-semibold">
            <span>RAG Workflow</span>
            <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/50">Active</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Upload PDF/DOCX/TXT → Embeddings → Similarity Retrieval → Groq LLM
          </p>
        </div>
      </div>
    </aside>
  );
};
