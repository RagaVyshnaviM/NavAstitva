import React, { useEffect, useState, useRef } from 'react';
import api from '../../services/api';
import {
  MessageSquare, Send, Mic, Languages, AlertTriangle, CheckCheck,
  User, CheckCircle2, ShieldCheck, Sparkles, Volume2
} from 'lucide-react';

interface ConversationItem {
  other_user_id: string;
  other_user_name: string;
  last_message: string;
  last_message_at: string;
  unread_count: number;
}

interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  message_text: string;
  original_text: string;
  original_language: string;
  translated_text: string;
  target_language: string;
  translation_confidence: number;
  is_read: boolean;
  is_mine: boolean;
  created_at: string;
}

export const EmployerChat: React.FC = () => {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedUser, setSelectedUser] = useState<ConversationItem | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingConv, setLoadingConv] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchConversations = async () => {
    try {
      setLoadingConv(true);
      const res = await api.get('/employer/conversations');
      setConversations(res.data);
      if (res.data.length > 0 && !selectedUser) {
        setSelectedUser(res.data[0]);
      }
    } catch (err) {
      console.error('Failed to load conversations', err);
    } finally {
      setLoadingConv(false);
    }
  };

  const fetchMessages = async (userId: string) => {
    try {
      setLoadingMsgs(true);
      const res = await api.get(`/employer/messages/${userId}`);
      setMessages(res.data);
    } catch (err) {
      console.error('Failed to load chat history', err);
    } finally {
      setLoadingMsgs(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (!selectedUser) return;
    fetchMessages(selectedUser.other_user_id);

    const interval = setInterval(() => {
      api.get('/employer/conversations').then(res => {
        if (Array.isArray(res.data)) setConversations(res.data);
      }).catch(() => {});

      api.get(`/employer/messages/${selectedUser.other_user_id}`).then(res => {
        if (Array.isArray(res.data)) setMessages(res.data);
      }).catch(() => {});
    }, 3000);

    return () => clearInterval(interval);
  }, [selectedUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedUser) return;
    setSending(true);

    try {
      const res = await api.post('/employer/message/send', {
        receiver_id: selectedUser.other_user_id,
        message_text: inputText.trim()
      });

      setInputText('');
      await fetchMessages(selectedUser.other_user_id);
      await fetchConversations();
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setSending(false);
    }
  };

  const playVoiceSimulation = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    } else {
      alert(`Voice playback: "${text}"`);
    }
  };

  const languageLabels: Record<string, string> = {
    'te': 'Telugu',
    'hi': 'Hindi',
    'ta': 'Tamil',
    'kn': 'Kannada',
    'en': 'English'
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      
      {/* Header */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-2">
              <Languages className="w-3.5 h-3.5" />
              Multilingual Direct Chat
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Connect & Craftsman Messaging
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Database-backed conversations with automatic translation and trade technical term preservation.
            </p>
          </div>

          <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-2xl">
            Supports: Telugu (తెలుగు), Hindi (हिंदी), Tamil, Kannada & English
          </div>
        </div>
      </div>

      {/* Chat Container */}
      <div className="bg-white border border-slate-200/80 rounded-3xl shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[550px]">
        
        {/* Left: Conversations List */}
        <div className="border-r border-slate-100 flex flex-col">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Recent Conversations
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loadingConv ? (
              <div className="p-6 text-center text-xs text-slate-400">Loading chats...</div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p>No active conversations.</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Shortlist a candidate from your matches to initiate contact.
                </p>
              </div>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.other_user_id}
                  onClick={() => setSelectedUser(conv)}
                  className={`w-full text-left p-4 transition flex items-center gap-3 cursor-pointer ${
                    selectedUser?.other_user_id === conv.other_user_id
                      ? 'bg-indigo-50/80 border-l-4 border-indigo-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-800 font-black flex items-center justify-center text-sm shrink-0">
                    {conv.other_user_name[0]}
                  </div>
                  <div className="overflow-hidden flex-1">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {conv.other_user_name}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(conv.last_message_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">{conv.last_message}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right: Message Window */}
        <div className="md:col-span-2 flex flex-col bg-slate-50/30">
          
          {selectedUser ? (
            <>
              {/* Chat Header */}
              <div className="p-4 bg-white border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white font-bold flex items-center justify-center text-sm">
                    {selectedUser.other_user_name[0]}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">{selectedUser.other_user_name}</h3>
                    <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Online • Multilingual Audio / Text
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
                    Auto-Translating
                  </span>
                </div>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
                {loadingMsgs ? (
                  <div className="py-12 text-center text-xs text-slate-400">Loading messages...</div>
                ) : messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    Send a message to begin conversation with {selectedUser.other_user_name}.
                  </div>
                ) : (
                  messages.map((m) => {
                    const isLowConfidence = m.translation_confidence < 0.8;
                    const srcLangName = languageLabels[m.original_language] || m.original_language;
                    const tgtLangName = languageLabels[m.target_language] || m.target_language;

                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${m.is_mine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-md rounded-3xl p-4 shadow-xs space-y-2 ${
                            m.is_mine
                              ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-br-none'
                              : 'bg-white border border-slate-200/80 text-slate-900 rounded-bl-none'
                          }`}
                        >
                          {/* Original Text (NEVER HIDDEN) */}
                          <div>
                            <div className="flex items-center justify-between text-[10px] font-semibold opacity-75 mb-0.5">
                              <span>Original — {srcLangName}</span>
                              <button
                                type="button"
                                onClick={() => playVoiceSimulation(m.original_text)}
                                className="hover:opacity-100 p-0.5"
                                title="Listen to message"
                              >
                                <Volume2 className="w-3 h-3 inline" />
                              </button>
                            </div>
                            <p className="text-xs font-semibold leading-relaxed">{m.original_text}</p>
                          </div>

                          {/* Translated text (if different) */}
                          {m.translated_text && m.translated_text !== m.original_text && (
                            <div className={`pt-2 border-t text-xs ${m.is_mine ? 'border-white/20' : 'border-slate-100'}`}>
                              <div className="flex items-center justify-between text-[10px] font-semibold opacity-75 mb-0.5">
                                <span>Translation — {tgtLangName}</span>
                                <span>{Math.round(m.translation_confidence * 100)}% Confidence</span>
                              </div>
                              <p className="italic text-xs font-medium leading-relaxed">{m.translated_text}</p>
                            </div>
                          )}

                          {/* Low confidence advisory banner */}
                          {isLowConfidence && (
                            <div className={`p-2 rounded-xl text-[10px] flex items-center gap-1.5 ${
                              m.is_mine ? 'bg-amber-400/20 text-amber-200' : 'bg-amber-50 text-amber-800'
                            }`}>
                              <AlertTriangle className="w-3 h-3 shrink-0 text-amber-500" />
                              <span>Translation may be inaccurate. Manual verification recommended.</span>
                            </div>
                          )}
                        </div>

                        <span className="text-[10px] text-slate-400 mt-1 px-1">
                          {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Form */}
              <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-100 flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type message (e.g. 'Can you start tomorrow? We need MCB circuit breaker installation')..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />

                <button
                  type="button"
                  onClick={() => setInputText('Can you start tomorrow morning? Payment is deposited in escrow.')}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold hidden sm:inline-block cursor-pointer transition"
                  title="Template negotiation text"
                >
                  Quick Template
                </button>

                <button
                  type="submit"
                  disabled={sending}
                  className="p-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition shadow-md shadow-indigo-600/20 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
              <MessageSquare className="w-12 h-12 text-slate-200 mb-2" />
              <p className="text-xs font-bold text-slate-600">Select a Conversation</p>
              <p className="text-[11px] text-slate-400 mt-1">Or visit your matches and click "Shortlist" to message a candidate.</p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
export default EmployerChat;
