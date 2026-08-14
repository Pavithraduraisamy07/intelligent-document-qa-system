import React, { useState } from 'react';
import { FileText, Bookmark, ChevronDown, ChevronUp } from 'lucide-react';
import { SourceReference as SourceType } from '../types';

interface SourceReferenceProps {
  sources: SourceType[];
}

export const SourceReference: React.FC<SourceReferenceProps> = ({ sources }) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-slate-200/80">
      <div className="flex items-center gap-1.5 mb-2 text-xs font-bold text-slate-700">
        <Bookmark className="w-3.5 h-3.5 text-indigo-600" />
        <span>Sources ({sources.length}):</span>
      </div>

      <div className="space-y-1.5">
        {sources.map((src, idx) => {
          const isExpanded = expandedIndex === idx;
          return (
            <div
              key={idx}
              className="bg-slate-50 border border-slate-200/80 rounded-lg overflow-hidden text-xs transition-colors hover:border-slate-300"
            >
              <button
                onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-slate-100/60 transition-colors"
              >
                <div className="flex items-center gap-2 font-medium text-slate-800 truncate">
                  <FileText className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span className="truncate">{src.document}</span>
                  {src.page !== null && src.page !== undefined && (
                    <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold border border-indigo-100">
                      Page {src.page}
                    </span>
                  )}
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
              </button>

              {isExpanded && (
                <div className="px-3 pb-2.5 pt-1 text-slate-600 bg-white border-t border-slate-200/60 font-mono text-[11px] leading-relaxed italic">
                  "{src.content}"
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
