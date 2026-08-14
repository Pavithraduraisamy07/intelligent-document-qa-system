import React from 'react';
import { Cpu, ShieldCheck, Zap, Database } from 'lucide-react';
import { SystemHealth } from '../types';

interface NavbarProps {
  health: SystemHealth | null;
}

export const Navbar: React.FC<NavbarProps> = ({ health }) => {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-indigo-100">
          <Cpu className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-base font-bold text-slate-900 tracking-tight leading-tight">
            Intelligent Document QA <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100">RAG</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium">FAISS Vector Search + Groq LLM</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* System Status Indicators */}
        <div className="hidden sm:flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
            <Zap className={`w-3.5 h-3.5 ${health?.groq_available ? 'text-amber-500' : 'text-slate-400'}`} />
            <span className="font-medium">Groq:</span>
            <span className="text-slate-900 font-semibold">{health?.groq_available ? health.groq_model : 'Fallback Active'}</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
            <Database className="w-3.5 h-3.5 text-indigo-500" />
            <span className="font-medium">Vector Store:</span>
            <span className="text-emerald-600 font-semibold">FAISS Ready</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="text-xs font-semibold text-slate-700 hidden md:inline">Online</span>
        </div>
      </div>
    </header>
  );
};
