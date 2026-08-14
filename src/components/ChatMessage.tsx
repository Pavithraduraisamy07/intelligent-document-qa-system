import React from 'react';
import { User, Bot, AlertCircle } from 'lucide-react';
import { ChatMessage as ChatMessageType } from '../types';
import { SourceReference } from './SourceReference';

interface ChatMessageProps {
  message: ChatMessageType;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.sender === 'user';

  return (
    <div className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}>
      <div
        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-white font-semibold text-xs shadow-xs ${
          isUser
            ? 'bg-indigo-600'
            : message.isError
            ? 'bg-rose-600'
            : 'bg-slate-900 border border-slate-800'
        }`}
      >
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-indigo-400" />}
      </div>

      <div className="flex-1 space-y-1">
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs font-bold text-slate-700">
            {isUser ? 'You' : 'Groq RAG Assistant'}
          </span>
          <span className="text-[10px] text-slate-400">{message.timestamp}</span>
        </div>

        <div
          className={`p-4 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? 'bg-indigo-600 text-white rounded-tr-xs shadow-xs font-medium'
              : message.isError
              ? 'bg-rose-50 text-rose-900 border border-rose-200 rounded-tl-xs'
              : 'bg-white text-slate-800 border border-slate-200/90 shadow-xs rounded-tl-xs'
          }`}
        >
          {message.isError && (
            <div className="flex items-center gap-2 mb-1 text-rose-700 font-semibold">
              <AlertCircle className="w-4 h-4" />
              <span>Error</span>
            </div>
          )}

          <div className="whitespace-pre-wrap">{message.text}</div>

          {!isUser && message.sources && message.sources.length > 0 && (
            <SourceReference sources={message.sources} />
          )}
        </div>
      </div>
    </div>
  );
};
