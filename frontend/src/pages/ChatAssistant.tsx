import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  History,
  Trash2,
  X,
  Eye,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  askQuestionStream,
  fetchConversations,
  fetchMessages,
  deleteConversation,
  fetchDocuments,
  previewDocument,
} from '../services/api';
import type {
  ChatMessage,
  CitationSource,
  ConversationSummary,
  DocumentPreviewResponse,
} from '../types';

interface ChatAssistantProps {
  language: 'en' | 'ta';
  onToggleLanguage: () => void;
}

export const ChatAssistant: React.FC<ChatAssistantProps> = ({
  language,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [inputQuestion, setInputQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showDebug, setShowDebug] = useState(false);
  const [sourcePreview, setSourcePreview] = useState<DocumentPreviewResponse | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const suggestedQuestions = [
    {
      en: 'What is M20 concrete and its standard 28-day strength?',
      ta: 'M20 கான்கிரீட் என்றால் என்ன மற்றும் அதன் 28 நாள் பலம் என்ன?',
    },
    {
      en: 'OPC vs PPC cement: Which is suitable for coastal Chennai?',
      ta: 'கடலோர சென்னைக்கு OPC அல்லது PPC சிமெண்ட் எது சிறந்தது?',
    },
    {
      en: 'Precautions for concreting during monsoon in Tamil Nadu',
      ta: 'தமிழ்நாட்டில் மழைக்காலத்தில் கான்கிரீட் போடுவதற்கான முன்னெச்சரிக்கைகள்',
    },
    {
      en: 'Which authority to consult for building approval in Chennai?',
      ta: 'சென்னையில் கட்டிட அனுமதிக்கு எந்த அதிகார அமைப்பை அணுக வேண்டும்?',
    },
  ];

  const loadHistory = async () => {
    try {
      const convos = await fetchConversations();
      setConversations(convos || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSelectConversation = async (id: string) => {
    try {
      const msgs = await fetchMessages(id);
      setConversationId(id);
      setMessages(msgs);
      setShowHistory(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteConversation(id);
      if (conversationId === id) {
        setConversationId(undefined);
        setMessages([]);
      }
      loadHistory();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleViewCitationSource = async (src: CitationSource) => {
    try {
      const docsRes = await fetchDocuments(undefined, src.title);
      const doc = docsRes.documents?.find((d: any) => d.original_filename === src.title) || docsRes.documents?.[0];
      if (!doc) {
        alert(`Source document '${src.title}' preview not found.`);
        return;
      }
      const preview = await previewDocument(doc.id, src.page || undefined);
      setSourcePreview(preview);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSend = async (q?: string) => {
    const questionToSend = q || inputQuestion.trim();
    if (!questionToSend || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: questionToSend,
    };

    const assistantPlaceholderId = (Date.now() + 1).toString();
    const placeholderMsg: ChatMessage = {
      id: assistantPlaceholderId,
      role: 'assistant',
      content: '',
    };

    setMessages((prev) => [...prev, userMsg, placeholderMsg]);
    if (!q) setInputQuestion('');
    setLoading(true);

    try {
      await askQuestionStream(
        questionToSend,
        conversationId,
        language,
        selectedCategory !== 'all' ? [selectedCategory] : undefined,
        (token) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantPlaceholderId
                ? { ...m, content: m.content + token }
                : m
            )
          );
        },
        (finalEvt) => {
          setConversationId(finalEvt.conversation_id);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantPlaceholderId
                ? {
                    ...m,
                    id: finalEvt.message_id || assistantPlaceholderId,
                    content: finalEvt.answer || m.content,
                    sources: finalEvt.sources || [],
                    language: finalEvt.language,
                    is_from_knowledge_base: finalEvt.is_from_knowledge_base,
                    insufficient_evidence: finalEvt.insufficient_evidence,
                    retrieval_trace: finalEvt.retrieval_trace,
                  }
                : m
            )
          );
          loadHistory();
        }
      );
    } catch (err: any) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantPlaceholderId
            ? {
                ...m,
                content: `Error: ${err.message || 'Failed to retrieve answer from server.'}`,
                insufficient_evidence: true,
              }
            : m
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
    setConversationId(undefined);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] max-w-6xl mx-auto">
      {/* Header bar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>{language === 'ta' ? 'AI சிவில் இன்ஜினியரிங் உதவியாளர்' : 'AI Construction Assistant'}</span>
            <span className="text-xs bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 font-semibold px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-700/50">
              Source-Grounded
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Non-negotiable truth policy: All technical claims cite indexed Indian Standards or TN building regulations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition flex items-center gap-1.5 ${
              showHistory
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-700'
                : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History ({conversations.length})</span>
          </button>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="all">All Categories</option>
            <option value="BIS/IS Standards">BIS/IS Standards</option>
            <option value="National Building Code">National Building Code</option>
            <option value="TN Government Documents">TN Government Documents</option>
            <option value="TN PWD">TN PWD Manuals</option>
            <option value="Construction Materials">Materials & Mixes</option>
            <option value="Demo – Not Authoritative">Demo – Not Authoritative</option>
          </select>

          <button
            onClick={handleClear}
            className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition text-xs flex items-center gap-1"
            title="New Conversation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New</span>
          </button>
        </div>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 flex gap-4 overflow-hidden">
        {/* Conversation History Drawer */}
        {showHistory && (
          <div className="w-64 border-r border-slate-200 dark:border-slate-800 py-3 pr-3 overflow-y-auto space-y-1.5 shrink-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
              Recent Conversations
            </div>
            {conversations.length === 0 ? (
              <div className="text-xs text-slate-400 px-2">No saved conversations yet.</div>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => handleSelectConversation(c.id)}
                  className={`p-2 rounded-lg text-xs cursor-pointer flex items-center justify-between gap-2 transition ${
                    conversationId === c.id
                      ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 font-semibold'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="truncate">{c.title}</span>
                  <button
                    onClick={(e) => handleDeleteConversation(c.id, e)}
                    className="text-slate-400 hover:text-rose-600 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {messages.length === 0 ? (
            <div className="my-auto py-12 text-center max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center mx-auto mb-4 shadow-sm">
                <Sparkles className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200">
                {language === 'ta' ? 'எப்படி உதவ முடியும்?' : 'Ask BuildWise AI'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-6">
                Ask any question regarding IS codes, concrete work, building permissions, or coastal Chennai engineering.
              </p>

              <div className="space-y-2 text-left">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Suggested Prompts:
                </div>
                {suggestedQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(language === 'ta' ? q.ta : q.en)}
                    className="w-full p-2.5 text-xs text-left rounded-lg border border-slate-200 dark:border-slate-800 hover:border-orange-400 dark:hover:border-orange-500 hover:bg-orange-50/40 dark:hover:bg-slate-800/80 transition text-slate-700 dark:text-slate-300 flex items-center justify-between"
                  >
                    <span>{language === 'ta' ? q.ta : q.en}</span>
                    <span className="text-orange-500 text-xs">→</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={msg.id || idx}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-orange-600 text-white rounded-br-none'
                      : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-none'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <div className="space-y-3">
                      {msg.insufficient_evidence && (
                        <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <div>
                            <strong>Insufficient Document Evidence:</strong> The knowledge base lacks authoritative indexed documents for this query.
                          </div>
                        </div>
                      )}

                      <div className="prose dark:prose-invert prose-sm max-w-none">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {msg.content || '...'}
                        </ReactMarkdown>
                      </div>

                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2">
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Validated Citations ({msg.sources.length})
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {msg.sources.map((src, sIdx) => (
                              <div
                                key={sIdx}
                                onClick={() => handleViewCitationSource(src)}
                                className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 hover:border-orange-400 cursor-pointer text-xs flex flex-col justify-between transition"
                                title="Click to preview source page"
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-1 mb-1">
                                    <span className="font-bold text-orange-600 dark:text-orange-400">
                                      [{src.source_id}]
                                    </span>
                                    <div className="flex items-center gap-1">
                                      {src.is_demo && (
                                        <span className="text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 px-1.5 py-0.2 rounded font-semibold">
                                          Demo – Not Authoritative
                                        </span>
                                      )}
                                      {src.superseded_status === 'superseded' && (
                                        <span className="text-[10px] bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400 px-1.5 py-0.2 rounded font-semibold">
                                          Superseded
                                        </span>
                                      )}
                                      {src.superseded_status === 'unknown' && (
                                        <span className="text-[10px] bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300 px-1.5 py-0.2 rounded font-semibold">
                                          Unverified Currency
                                        </span>
                                      )}
                                      <Eye className="w-3 h-3 text-slate-400" />
                                    </div>
                                  </div>
                                  <div className="font-medium text-slate-800 dark:text-slate-200 truncate" title={src.title}>
                                    {src.title}
                                  </div>
                                  {src.page && (
                                    <div className="text-[11px] text-slate-500">
                                      Page {src.page} {src.section ? `• ${src.section}` : ''}
                                    </div>
                                  )}
                                </div>
                                <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-400 italic line-clamp-2">
                                  "{src.excerpt}"
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {showDebug && msg.retrieval_trace && (
                        <div className="mt-2 p-2.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                          <div className="font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Retrieval Debug Trace ({msg.retrieval_trace.latency_ms} ms)
                          </div>
                          <div>Query: {msg.retrieval_trace.query}</div>
                          <div>Chunks: {msg.retrieval_trace.retrieved_chunk_ids.length} | Scores: {msg.retrieval_trace.scores.join(', ')}</div>
                        </div>
                      )}
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400 p-2">
              <div className="w-2 h-2 rounded-full bg-orange-600 animate-ping" />
              <span>Streaming verified response & validating citations...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Form */}
      <div className="pt-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative flex items-center"
        >
          <input
            type="text"
            value={inputQuestion}
            onChange={(e) => setInputQuestion(e.target.value)}
            placeholder={
              language === 'ta'
                ? 'கட்டுமான விதிமுறைகள், IS குறியீடுகள் பற்றி கேட்கவும்...'
                : 'Ask a construction question grounded in IS codes & TN regulations...'
            }
            disabled={loading}
            className="w-full py-3 pl-4 pr-12 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50 shadow-sm"
          />
          <button
            type="submit"
            disabled={loading || !inputQuestion.trim()}
            className="absolute right-2 p-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white rounded-lg transition shadow-sm"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-2 text-[11px] text-slate-400 text-center flex items-center justify-center gap-2">
          <span>Consult qualified structural engineers for final designs.</span>
          <span>•</span>
          <button
            onClick={() => setShowDebug(!showDebug)}
            className="hover:underline text-slate-500 font-semibold"
          >
            {showDebug ? 'Hide retrieval details' : 'Show retrieval details'}
          </button>
        </div>
      </div>

      {/* Source Preview Modal */}
      {sourcePreview && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 max-w-2xl w-full max-h-[80vh] flex flex-col shadow-xl">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {sourcePreview.document.original_filename}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {sourcePreview.document.category} • {sourcePreview.document.issuing_authority || 'Unknown Authority'}
                </p>
              </div>
              <button onClick={() => setSourcePreview(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              {sourcePreview.chunks.map((c) => (
                <div key={c.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                  <div className="text-[10px] font-semibold text-orange-600 mb-1">
                    Page {c.page_number || 1} {c.section ? `• ${c.section}` : ''}
                  </div>
                  <div className="whitespace-pre-wrap text-slate-700 dark:text-slate-300 leading-relaxed">
                    {c.content}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
