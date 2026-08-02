import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Paperclip, FileText, Trash2, RefreshCw, AlertCircle, 
  X, Menu, Bot, User, BookOpen, Sparkles
} from 'lucide-react';

export default function RAGChatUI() {
  // Chat State
  const [messages, setMessages] = useState([
    {
      id: '1',
      sender: 'bot',
      text: 'Hello! I am connected to your vector store (ChromaDB) and Gemini LLM. Ask me anything about your loaded documents.',
      sources: [],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
  ]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // File Upload Context State
  const [files, setFiles] = useState([
    { id: 'f1', name: 'soc.pdf', size: 'Active', status: 'indexed', selected: true }
  ]);
  const [uploading, setUploading] = useState(false);

  // UI Control State
  const [errorMessage, setErrorMessage] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  // Auto-scroll on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating]);

  // Handle Query Submission to Python Backend
  const handleSend = async (retryMessage = null) => {
    const query = retryMessage || input.trim();
    if (!query || isGenerating) return;

    setErrorMessage(null);
    if (!retryMessage) setInput('');

    // Append User Message
    const userMsg = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setIsGenerating(true);

    const botMsgId = `bot-${Date.now()}`;
    
    // Add temporary bot loading message
    setMessages(prev => [
      ...prev,
      {
        id: botMsgId,
        sender: 'bot',
        text: '',
        sources: [],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isStreaming: true
      }
    ]);

    try {
      // Connect to FastAPI Python Backend
      const response = await fetch('http://127.0.0.1:8000/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to retrieve response from Python RAG backend.');
      }

      const data = await response.json();

      // Update bot message with Gemini's response and citations
      setMessages(prev => prev.map(msg => 
        msg.id === botMsgId 
          ? { 
              ...msg, 
              text: data.answer, 
              sources: data.sources || [], 
              isStreaming: false 
            } 
          : msg
      ));

    } catch (err) {
      setErrorMessage(err.message || 'Error connecting to RAG backend service.');
      // Remove temporary empty bot message on failure
      setMessages(prev => prev.filter(m => m.id !== botMsgId));
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleFile = (id) => {
    setFiles(files.map(f => f.id === id ? { ...f, selected: !f.selected } : f));
  };

  const handleUpload = async (event) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    setUploading(true);
    setErrorMessage(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch('http://127.0.0.1:8000/api/ingest', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to ingest the selected file.');
      }

      const newFileEntry = {
        id: `f-${Date.now()}`,
        name: selectedFile.name,
        size: `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`,
        status: 'indexed',
        selected: true,
      };

      setFiles(prev => [newFileEntry, ...prev.filter(file => file.name !== selectedFile.name)]);
      setMessages(prev => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          sender: 'bot',
          text: `Added ${selectedFile.name} to the knowledge base. You can ask questions about it now.`,
          sources: [],
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      ]);
    } catch (err) {
      setErrorMessage(err.message || 'Could not upload the selected file.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  return (
    <div className="flex h-dvh min-h-dvh w-screen min-w-0 bg-slate-950 text-slate-100 antialiased overflow-hidden">
      
      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/80 z-40 md:hidden backdrop-blur-md transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-50 w-[86vw] max-w-[20rem] sm:w-72 md:w-72 lg:w-80 xl:w-88 bg-slate-900/95 border-r border-slate-800/80 
        transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 
        transition-transform duration-300 ease-out flex flex-col h-full shrink-0 shadow-2xl md:shadow-none
      `}>
        <div className="h-16 px-3 sm:px-4 lg:px-5 border-b border-slate-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-indigo-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-semibold text-sm text-slate-100 tracking-wide">ChromaDB Store</h1>
              <p className="text-[11px] text-slate-400">Collection: rag_documents</p>
            </div>
          </div>
          <button 
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-3 sm:px-4 lg:px-5 py-3 flex items-center justify-between text-[10px] sm:text-[11px] font-bold text-slate-400 tracking-wider uppercase shrink-0">
          <span>Active Collection</span>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="rounded-lg border border-slate-700 bg-slate-950/50 px-2.5 py-1.5 text-[10px] sm:text-[11px] font-semibold text-slate-300 hover:border-indigo-500 hover:text-indigo-300 disabled:opacity-50"
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md"
          className="hidden"
          onChange={handleUpload}
        />

        <div className="flex-1 overflow-y-auto px-3 sm:px-4 space-y-2">
          {files.map((file) => (
            <div 
              key={file.id} 
              onClick={() => toggleFile(file.id)}
              className={`
                group flex items-center justify-between p-3 rounded-xl border cursor-pointer
                transition-all duration-150 select-none
                ${file.selected 
                  ? 'bg-indigo-950/30 border-indigo-500/30 text-slate-100 shadow-sm' 
                  : 'bg-slate-950/20 border-slate-800/60 text-slate-400 hover:border-slate-700'}
              `}
            >
              <div className="flex items-center gap-3 overflow-hidden pr-2">
                <div className={`p-2 rounded-lg shrink-0 ${file.selected ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-800/50 text-slate-500'}`}>
                  <FileText className="w-4 h-4" />
                </div>
                <div className="truncate">
                  <p className="font-medium text-xs truncate leading-snug">{file.name}</p>
                  <p className="text-[10px] text-slate-500">{file.status}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 sm:p-4 border-t border-slate-800/80 text-[11px] sm:text-xs text-slate-500 flex items-center justify-between bg-slate-950/30 shrink-0">
          <span className="flex items-center gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Gemini + ChromaDB
          </span>
          <span className="font-mono text-[10px]">v1.0</span>
        </div>
      </aside>

      {/* MAIN CHAT WORKSPACE */}
      <main className="flex-1 flex flex-col h-full bg-slate-950 relative overflow-hidden">
        
        {/* Header Bar */}
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-xl flex items-center justify-between px-3 sm:px-4 md:px-6 lg:px-8 z-10 shrink-0">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="md:hidden text-slate-400 hover:text-slate-100 p-2 rounded-lg hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-linear-to-tr from-indigo-600 to-indigo-500 rounded-xl text-white shadow-md shadow-indigo-500/20">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-semibold text-sm sm:text-[0.95rem] text-slate-100 tracking-wide">RAG Assistant</h2>
                <p className="text-[10px] sm:text-[11px] text-slate-400">Powered by gemini-3.6-flash & Sentence-Transformers</p>
              </div>
            </div>
          </div>
        </header>

        {/* ERROR NOTIFICATION BANNER */}
        {errorMessage && (
          <div className="bg-red-500/10 border-b border-red-500/20 px-6 py-3 flex items-center justify-between text-red-400 text-xs shrink-0">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{errorMessage}</span>
            </div>
            <button 
              onClick={() => setErrorMessage(null)} 
              className="text-red-400 hover:text-red-200 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* MESSAGES CONTAINER */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 md:py-8 space-y-4 sm:space-y-6 max-w-5xl w-full mx-auto">
          {messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex items-start gap-3.5 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`
                w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 text-[11px] sm:text-xs font-semibold shadow-sm
                ${msg.sender === 'user' 
                  ? 'bg-linear-to-tr from-indigo-600 to-indigo-500 text-white' 
                  : 'bg-slate-900 text-indigo-400 border border-slate-800'}
              `}>
                {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div className="max-w-[88%] sm:max-w-[80%] md:max-w-[75%] space-y-1.5">
                <div className={`
                  p-3 sm:p-4 md:p-5 rounded-2xl text-sm sm:text-[0.95rem] leading-relaxed shadow-sm whitespace-pre-wrap
                  ${msg.sender === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-sm' 
                    : 'bg-slate-900/90 text-slate-100 border border-slate-800/80 rounded-tl-sm'}
                `}>
                  {msg.text || (msg.isStreaming && (
                    <span className="inline-flex items-center gap-1.5 py-1">
                      <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" />
                      <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                    </span>
                  ))}
                </div>

                {/* Citations / Context Sources */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 px-1">
                    <span className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Retrieved Context:</span>
                    {msg.sources.map((src, i) => (
                      <span 
                        key={i} 
                        className="text-[11px] bg-indigo-950/50 text-indigo-300 border border-indigo-800/40 px-2.5 py-1 rounded-lg flex items-center gap-1.5 font-medium"
                      >
                        <FileText className="w-3 h-3 text-indigo-400" />
                        <span>{src}</span>
                      </span>
                    ))}
                  </div>
                )}

                <p className={`text-[10px] text-slate-500 px-1 ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}>
                  {msg.timestamp}
                </p>
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* INPUT AREA */}
        <div className="p-3 sm:p-4 md:p-6 bg-slate-900/40 border-t border-slate-800/80 backdrop-blur-lg shrink-0">
          <div className="max-w-4xl mx-auto space-y-2">
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSend(); }}
              className="relative flex items-center"
            >
              <input 
                type="text" 
                value={input} 
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask any question about your ingested documents..." 
                disabled={isGenerating}
                className="
                  w-full bg-slate-950 text-slate-100 placeholder-slate-500 text-sm sm:text-[0.95rem] rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4 pr-14
                  border border-slate-800 focus:outline-none focus:border-indigo-500/80 focus:ring-2 focus:ring-indigo-500/20
                  disabled:opacity-50 transition-all shadow-inner
                "
              />
              <button 
                type="submit" 
                disabled={!input.trim() || isGenerating}
                className="
                  absolute right-3 p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white
                  disabled:opacity-30 disabled:hover:bg-indigo-600 transition-all shadow-md shadow-indigo-600/20
                "
              >
                {isGenerating ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          </div>
        </div>

      </main>
    </div>
  );
}