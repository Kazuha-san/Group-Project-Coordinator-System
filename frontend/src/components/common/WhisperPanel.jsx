import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../contexts/AppContext';
import { commsApi } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';

export default function WhisperPanel({ isOpen, onClose, projectId }) {
  const { user, members, refreshUnreadWhispers } = useApp();
  const { showToast } = useToast();
  
  const [conversations, setConversations] = useState([]);
  const [activePartnerId, setActivePartnerId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [sending, setSending] = useState(false);
  
  const messagesEndRef = useRef(null);

  const fetchConversations = async () => {
    if (!projectId || !isOpen) return;
    try {
      setLoadingList(true);
      const data = await commsApi.getConversations(projectId);
      setConversations(data || []);
      // Add team members who we haven't whispered with yet to the bottom of the list
      // So you can start a new whisper
    } catch (err) {
      console.error('Failed to fetch whisper conversations:', err);
    } finally {
      setLoadingList(false);
    }
  };

  const fetchMessages = async (partnerId) => {
    if (!projectId || !partnerId) return;
    try {
      setLoadingChat(true);
      const data = await commsApi.getConversation(projectId, partnerId);
      setMessages(data || []);
      refreshUnreadWhispers(projectId); // mark as read
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      console.error('Failed to fetch whisper messages:', err);
    } finally {
      setLoadingChat(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchConversations();
    }
  }, [isOpen, projectId]);

  useEffect(() => {
    if (activePartnerId) {
      fetchMessages(activePartnerId);
    }
  }, [activePartnerId, projectId]);

  // Refresh current open chat periodically or just rely on the realtime toast to prompt user
  // We'll rely on the user reopening or clicking to refresh for simplicity if not using deep realtime hooks here
  // But we can also set an interval for the active chat
  useEffect(() => {
    if (!activePartnerId || !isOpen) return;
    const interval = setInterval(() => {
      fetchMessages(activePartnerId);
      fetchConversations();
    }, 10000); // 10s poll for the active chat as fallback
    return () => clearInterval(interval);
  }, [activePartnerId, isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activePartnerId) return;
    
    try {
      setSending(true);
      await commsApi.sendWhisper(projectId, {
        receiver_id: activePartnerId,
        message: newMessage
      });
      setNewMessage('');
      await fetchMessages(activePartnerId);
      await fetchConversations();
    } catch (err) {
      console.error('Failed to send whisper:', err);
      showToast('Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  // Combine active conversations with all members so we can start new chats
  const allPartners = [...conversations];
  const conversationPartnerIds = new Set(conversations.map(c => c.partner?.id));
  
  members.forEach(m => {
    if (m.id !== user?.id && !conversationPartnerIds.has(m.id)) {
      allPartners.push({
        partner: m,
        last_message: 'Start a conversation...',
        last_message_at: null,
        unread_count: 0
      });
    }
  });

  const activePartner = allPartners.find(p => p.partner?.id === activePartnerId)?.partner;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/20 backdrop-blur-sm transition-opacity">
      <div className="bg-white w-full max-w-4xl h-full shadow-2xl flex flex-col sm:flex-row transform transition-transform">
        
        {/* Left Column - List */}
        <div className={`w-full sm:w-1/3 border-r border-gray-100 flex flex-col h-full bg-gray-50 ${activePartnerId ? 'hidden sm:flex' : 'flex'}`}>
          <div className="p-4 border-b border-gray-200 bg-white flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center">
              <span className="material-symbols-outlined mr-2 text-[#3525cd]">forum</span>
              Whispers
            </h2>
            <button onClick={onClose} className="sm:hidden text-gray-500 hover:text-gray-800">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto">
            {loadingList && conversations.length === 0 ? (
              <div className="p-8 text-center text-gray-400">Loading...</div>
            ) : allPartners.length === 0 ? (
              <div className="p-8 text-center text-gray-400">No team members found.</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {allPartners.map((conv, idx) => (
                  <button
                    key={conv.partner?.id || idx}
                    onClick={() => setActivePartnerId(conv.partner?.id)}
                    className={`w-full text-left p-4 hover:bg-[#eaedff]/50 transition-colors flex items-start gap-3 ${activePartnerId === conv.partner?.id ? 'bg-[#eaedff] border-l-4 border-[#3525cd]' : 'border-l-4 border-transparent'}`}
                  >
                    <div className="relative">
                      {conv.partner?.avatar_url ? (
                        <img src={conv.partner.avatar_url} alt="" className="w-10 h-10 rounded-full object-cover bg-gray-200" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#d5e3fc] text-[#3525cd] flex items-center justify-center font-bold text-sm">
                          {conv.partner?.name?.substring(0, 2).toUpperCase() || '??'}
                        </div>
                      )}
                      {conv.unread_count > 0 && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-[#ba1a1a] text-white text-xs font-bold rounded-full flex items-center justify-center border-2 border-white">
                          {conv.unread_count}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-1">
                        <h3 className="text-sm font-semibold text-gray-900 truncate">
                          {conv.partner?.name || conv.partner?.email || 'Unknown'}
                        </h3>
                        {conv.last_message_at && (
                          <span className="text-xs text-gray-400 ml-2 whitespace-nowrap">
                            {new Date(conv.last_message_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>
                      <p className={`text-xs truncate ${conv.unread_count > 0 ? 'font-semibold text-gray-800' : 'text-gray-500'}`}>
                        {conv.last_message}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Chat */}
        <div className={`w-full sm:w-2/3 flex flex-col h-full bg-white ${!activePartnerId ? 'hidden sm:flex' : 'flex'}`}>
          {!activePartnerId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 relative">
               <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-800">
                <span className="material-symbols-outlined">close</span>
              </button>
              <span className="material-symbols-outlined text-6xl mb-4 opacity-20">chat_bubble</span>
              <p>Select a conversation to start whispering</p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-white shadow-sm z-10">
                <div className="flex items-center gap-3">
                  <button onClick={() => setActivePartnerId(null)} className="sm:hidden text-gray-500 mr-1">
                    <span className="material-symbols-outlined">arrow_back</span>
                  </button>
                  {activePartner?.avatar_url ? (
                    <img src={activePartner.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover bg-gray-200" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[#d5e3fc] text-[#3525cd] flex items-center justify-center font-bold text-xs">
                      {activePartner?.name?.substring(0, 2).toUpperCase() || '??'}
                    </div>
                  )}
                  <div>
                    <h3 className="font-semibold text-gray-800 text-sm">
                      Whisper to {activePartner?.name || 'Unknown'}
                    </h3>
                  </div>
                </div>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                {loadingChat && messages.length === 0 ? (
                  <div className="text-center text-gray-400 py-8">Loading messages...</div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-gray-400 py-12 flex flex-col items-center">
                    <span className="material-symbols-outlined text-4xl mb-2 opacity-30">waving_hand</span>
                    <p>Say hello to {activePartner?.name?.split(' ')[0] || 'them'}!</p>
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isMe = msg.sender_id === user?.id;
                    return (
                      <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        {!isMe && (
                          <div className="w-6 h-6 rounded-full bg-[#d5e3fc] text-[#3525cd] flex-shrink-0 flex items-center justify-center font-bold text-[10px] mr-2 mt-auto">
                            {activePartner?.name?.substring(0, 2).toUpperCase() || '??'}
                          </div>
                        )}
                        <div className={`max-w-[75%] rounded-2xl px-4 py-2 ${isMe ? 'bg-[#3525cd] text-white rounded-br-sm' : 'bg-white border border-gray-100 text-gray-800 rounded-bl-sm shadow-sm'}`}>
                          <p className="text-sm whitespace-pre-wrap break-words">{msg.message}</p>
                          <div className={`text-[10px] mt-1 text-right ${isMe ? 'text-indigo-200' : 'text-gray-400'}`}>
                            {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <div className="p-4 bg-white border-t border-gray-100">
                <form onSubmit={handleSend} className="flex gap-2 relative">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a whisper..."
                    className="flex-1 bg-gray-50 border border-gray-200 rounded-full pl-5 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-[#3525cd] text-sm"
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim() || sending}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-[#3525cd] text-white rounded-full disabled:opacity-50 hover:bg-[#2a1b9e] transition-colors"
                  >
                    <span className="material-symbols-outlined text-sm">send</span>
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
        
      </div>
    </div>
  );
}
