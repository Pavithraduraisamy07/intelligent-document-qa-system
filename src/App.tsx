import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Documents } from './pages/Documents';
import { Chat } from './pages/Chat';
import { Document, ChatMessage, SystemHealth } from './types';
import { getDocuments, deleteDocument, sendChatMessage, getHealthStatus } from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'documents' | 'chat'>('dashboard');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [questionsCount, setQuestionsCount] = useState(0);

  // Load health & documents on mount
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const healthRes = await getHealthStatus();
      setHealth(healthRes);

      const docsRes = await getDocuments();
      setDocuments(docsRes);
    } catch (err) {
      console.error('Error fetching initial data:', err);
    }
  };

  const handleUploadSuccess = (newDoc: Document) => {
    setDocuments((prev) => [newDoc, ...prev]);
    if (health) {
      setHealth({ ...health, total_documents: health.total_documents + 1 });
    }
  };

  const handleDeleteDocument = async (id: string) => {
    try {
      await deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      if (selectedDocumentId === id) {
        setSelectedDocumentId('');
      }
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  };

  const handleSendMessage = async (question: string, docId?: string) => {
    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      sender: 'user',
      text: question,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoadingChat(true);
    setQuestionsCount((prev) => prev + 1);

    try {
      const response = await sendChatMessage(question, docId || selectedDocumentId || undefined);
      const aiMsg: ChatMessage = {
        id: `msg_${Date.now() + 1}`,
        sender: 'ai',
        text: response.answer,
        sources: response.sources,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `msg_${Date.now() + 1}`,
        sender: 'ai',
        text: err.response?.data?.detail || err.message || 'Error generating RAG response. Please try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoadingChat(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  const handleNavigateToChat = (docId?: string) => {
    if (docId) {
      setSelectedDocumentId(docId);
    }
    setActiveTab('chat');
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-900 antialiased">
      <Navbar health={health} />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          documentCount={documents.length}
        />

        <main className="flex-1 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <Dashboard
              documents={documents}
              health={health}
              questionsCount={questionsCount}
              onUploadSuccess={handleUploadSuccess}
              onDeleteDocument={handleDeleteDocument}
              onNavigateToChat={handleNavigateToChat}
            />
          )}

          {activeTab === 'documents' && (
            <Documents
              documents={documents}
              onUploadSuccess={handleUploadSuccess}
              onDeleteDocument={handleDeleteDocument}
              onAskQuestionAboutDoc={handleNavigateToChat}
            />
          )}

          {activeTab === 'chat' && (
            <Chat
              documents={documents}
              selectedDocumentId={selectedDocumentId}
              setSelectedDocumentId={setSelectedDocumentId}
              messages={messages}
              onSendMessage={handleSendMessage}
              onClearChat={handleClearChat}
              isLoading={isLoadingChat}
              onNavigateToUpload={() => setActiveTab('documents')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
