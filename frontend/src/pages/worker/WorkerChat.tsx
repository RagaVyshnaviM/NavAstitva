import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Send,
  User,
  Building2,
  RefreshCw,
  Globe,
  Sparkles,
  Volume2,
  CheckCheck,
  Search
} from 'lucide-react';
import api from '../../services/api';
import { AudioButton } from '../../components/voice/AudioButton';

import { useLocation } from 'react-router-dom';

interface Conversation {
  other_user_id: string;
  other_user_name: string;
  trade?: string;
  last_message: string;
  last_message_at?: string;
  unread_count: number;
  has_chat_history?: boolean;
}

interface MessageItem {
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

export const WorkerChat: React.FC = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const targetUserId = searchParams.get('user_id') || searchParams.get('contact');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activePartnerId, setActivePartnerId] = useState<string | null>(targetUserId);
  const [activePartnerName, setActivePartnerName] = useState<string>('');
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const res = await api.get('/employer/conversations');
      if (Array.isArray(res.data)) {
        setConversations(res.data);
        if (targetUserId) {
          const match = res.data.find(c => c.other_user_id === targetUserId);
          if (match) {
            setActivePartnerId(match.other_user_id);
            setActivePartnerName(match.other_user_name);
          }
        } else if (!activePartnerId && res.data.length > 0) {
          setActivePartnerId(res.data[0].other_user_id);
          setActivePartnerName(res.data[0].other_user_name);
        }
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (partnerId: string) => {
    try {
      const res = await api.get(`/employer/messages/${partnerId}`);
      if (Array.isArray(res.data)) {
        setMessages(res.data);
        setTimeout(scrollToBottom, 100);
      }
    } catch (err) {
      console.error('Error fetching messages:', err);
    }
  };

  // Initial load
  useEffect(() => {
    fetchConversations();
  }, []);

  // Poll conversations & active message thread every 3 seconds for real-time chat
  useEffect(() => {
    if (!activePartnerId) return;

    fetchMessages(activePartnerId);

    const interval = setInterval(() => {
      fetchConversations();
      fetchMessages(activePartnerId);
    }, 3000);

    return () => clearInterval(interval);
  }, [activePartnerId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activePartnerId || sending) return;

    const messageToSend = inputText.trim();
    setInputText('');
    setSending(true);

    try {
      const res = await api.post('/employer/message/send', {
        receiver_id: activePartnerId,
        message_text: messageToSend
      });

      if (res.data && res.data.success) {
        fetchMessages(activePartnerId);
        fetchConversations();
      }
    } catch (err: any) {
      alert(`Failed to send message: ${err.response?.data?.detail || err.message}`);
    } finally {
      setSending(false);
    }
  };

  const filteredConversations = conversations.filter((c) =>
    c.other_user_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest-700 mb-1">
            <Sparkles className="w-4 h-4 text-forest-700" /> Real-Time Multilingual Communication Desk
          </div>
          <h1 className="text-2xl font-black text-slate-900">Employer Messages & Chat</h1>
          <p className="text-xs text-slate-500 mt-1">
            Direct real-time messaging with co-ops, contractors, and hiring managers with automatic translation.
          </p>
        </div>
      </div>

      {/* Main Messaging Interface */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xl grid grid-cols-1 md:grid-cols-3 min-h-[550px]">
        {/* Left Conversations Sidebar */}
        <div className="border-r border-slate-200/80 flex flex-col bg-slate-50/50">
          <div className="p-4 border-b border-slate-200/80">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search employer..."
                className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-forest-600"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-forest-700" />
                Loading conversations...
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No active conversations yet. Messages sent by employers will appear here automatically.
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isActive = conv.other_user_id === activePartnerId;
                return (
                  <button
                    key={conv.other_user_id}
                    onClick={() => {
                      setActivePartnerId(conv.other_user_id);
                      setActivePartnerName(conv.other_user_name);
                    }}
                    className={`w-full text-left p-3.5 transition flex items-start gap-3 ${
                      isActive ? 'bg-forest-50/70 border-l-4 border-forest-700' : 'hover:bg-slate-100/60'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-2xl bg-forest-900 text-white flex items-center justify-center font-extrabold text-sm shrink-0 shadow-xs">
                      {conv.other_user_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-900 text-xs truncate">
                          {conv.other_user_name}
                        </span>
                        {conv.unread_count > 0 && (
                          <span className="bg-emerald-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                      {conv.trade && (
                        <span className="text-[10px] text-forest-800 font-semibold block">
                          {conv.trade}
                        </span>
                      )}
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {conv.last_message}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Active Message Thread */}
        <div className="md:col-span-2 flex flex-col bg-white">
          {activePartnerId ? (
            <>
              {/* Chat Thread Header */}
              <div className="p-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/80">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-forest-800 text-white flex items-center justify-center font-bold text-sm">
                    {activePartnerName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">{activePartnerName}</h3>
                    <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      Real-Time Active Thread
                    </span>
                  </div>
                </div>

                <span className="text-[10px] bg-slate-200/70 text-slate-700 px-2.5 py-1 rounded-full font-mono font-semibold flex items-center gap-1">
                  <Globe className="w-3 h-3 text-forest-700" /> Auto-Translated
                </span>
              </div>

              {/* Chat Messages List */}
              <div className="flex-1 p-4 overflow-y-auto space-y-4 max-h-[420px]">
                {messages.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 text-xs">
                    Start real-time conversation with {activePartnerName}...
                  </div>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex flex-col ${m.is_mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-md p-3.5 rounded-2xl text-xs space-y-1.5 shadow-xs ${
                          m.is_mine
                            ? 'bg-forest-900 text-white rounded-br-none'
                            : 'bg-slate-100 text-slate-900 rounded-bl-none border border-slate-200/80'
                        }`}
                      >
                        <p className="leading-relaxed font-medium">{m.original_text}</p>

                        {/* Translation preview if available */}
                        {m.translated_text && m.translated_text !== m.original_text && (
                          <div className={`pt-1.5 border-t text-[11px] font-sans ${
                            m.is_mine ? 'border-forest-700/60 text-emerald-200' : 'border-slate-200 text-forest-900 font-semibold'
                          }`}>
                            <span className="text-[9px] uppercase tracking-wider block opacity-70">Translation ({m.target_language}):</span>
                            {m.translated_text}
                          </div>
                        )}

                        <div className={`flex items-center justify-between gap-2 text-[9px] pt-1 ${
                          m.is_mine ? 'text-emerald-200' : 'text-slate-400'
                        }`}>
                          <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          <AudioButton textToRead={m.original_text} label="" />
                        </div>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input Form */}
              <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-200/80 flex items-center gap-2 bg-slate-50/50">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type real-time message to employer..."
                  className="flex-1 bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-forest-600 shadow-xs"
                />
                <button
                  type="submit"
                  disabled={sending || !inputText.trim()}
                  className="px-4 py-2.5 bg-forest-800 hover:bg-forest-900 text-white rounded-2xl font-bold text-xs transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-center text-slate-400 text-xs">
              Select an employer contact on the left to start messaging.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
