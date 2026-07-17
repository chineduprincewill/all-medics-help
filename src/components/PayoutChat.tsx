import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { supabase as adminSupabase } from '../lib/adminSupabase';
import { useAuthStore } from '../store/authStore';
import { toast } from 'sonner';
import {
  X, Send, MessageSquare, Loader2, Paperclip, Download, Smile,
  Reply, Mic, MicOff, Globe,
} from 'lucide-react';
import { EMOJI_LIST, LANGUAGES, msgTime, translateText, type ChatMessage } from '../lib/chatUtils';

const PayoutChat: React.FC<{
  payoutRequestId: string;
  providerName: string;
  amountRequested: string;
  isOpen: boolean;
  onClose: () => void;
  isAdmin?: boolean;
}> = ({ payoutRequestId, providerName, amountRequested, isOpen, onClose, isAdmin = false }) => {
  const { user } = useAuthStore();
  const client = isAdmin ? adminSupabase : supabase;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  // Reply
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Speech-to-text
  const recognitionRef = useRef<any>(null);
  const [isRecording, setIsRecording] = useState(false);

  // Translation
  const [showTranslator, setShowTranslator] = useState(false);
  const [translateLang, setTranslateLang] = useState('fr');
  const [translateInput, setTranslateInput] = useState('');
  const [translateOutput, setTranslateOutput] = useState('');
  const [translating, setTranslating] = useState(false);
  const [translatedMessages, setTranslatedMessages] = useState<Record<string, string>>({});
  const [translatingMsgId, setTranslatingMsgId] = useState<string | null>(null);

  // Attachment
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  // Emoji
  const [showEmoji, setShowEmoji] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const senderRole = isAdmin ? 'admin' : 'provider';

  const loadMessages = useCallback(async () => {
    if (!payoutRequestId) return;
    setLoading(true);
    try {
      const { data, error } = await client.rpc('get_payout_chat', { p_payout_request_id: payoutRequestId });
      if (error) throw error;
      setMessages(data || []);
      await client.rpc('mark_payout_messages_read', { p_payout_request_id: payoutRequestId });
    } catch (e: any) {
      toast.error(e?.message || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  }, [payoutRequestId, client]);

  useEffect(() => {
    if (!isOpen) return;
    loadMessages();
    const ch = client
      .channel(`payout_chat:${payoutRequestId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'payout_messages', filter: `payout_request_id=eq.${payoutRequestId}` }, () => loadMessages())
      .subscribe();
    return () => { ch.unsubscribe(); };
  }, [isOpen, payoutRequestId, loadMessages, client]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const insertEmoji = (emoji: string) => {
    const ta = textareaRef.current;
    if (!ta) { setNewMessage(prev => prev + emoji); return; }
    const start = ta.selectionStart ?? newMessage.length;
    const end = ta.selectionEnd ?? newMessage.length;
    const next = newMessage.slice(0, start) + emoji + newMessage.slice(end);
    setNewMessage(next);
    setShowEmoji(false);
    setTimeout(() => { ta.focus(); ta.setSelectionRange(start + emoji.length, start + emoji.length); }, 0);
  };

  const toggleRecording = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { toast.error('Speech recognition not supported in this browser'); return; }
    if (isRecording) { recognitionRef.current?.stop(); setIsRecording(false); return; }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++)
        transcript += event.results[i][0].transcript;
      setNewMessage(prev => prev + transcript);
    };
    rec.onerror = () => setIsRecording(false);
    rec.onend = () => setIsRecording(false);
    rec.start();
    recognitionRef.current = rec;
    setIsRecording(true);
  };

  const handleTranslate = async () => {
    if (!translateInput.trim()) return;
    setTranslating(true);
    try {
      const result = await translateText(translateInput, 'en', translateLang);
      setTranslateOutput(result);
    } catch {
      setTranslateOutput('Translation failed. Check your connection.');
    } finally {
      setTranslating(false);
    }
  };

  const handleTranslateBubble = async (msg: ChatMessage) => {
    if (translatedMessages[msg.id]) {
      setTranslatedMessages(prev => { const n = { ...prev }; delete n[msg.id]; return n; });
      return;
    }
    if (!msg.message) return;
    setTranslatingMsgId(msg.id);
    try {
      const result = await translateText(msg.message, 'autodetect', translateLang);
      if (result && result !== 'Translation unavailable')
        setTranslatedMessages(prev => ({ ...prev, [msg.id]: result }));
    } catch { /* silent */ }
    finally { setTranslatingMsgId(null); }
  };

  const scrollToReply = (replyToId: string) => {
    const el = messageRefs.current[replyToId];
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.style.transition = 'box-shadow 0.2s';
    el.style.boxShadow = '0 0 0 3px #22c55e';
    setTimeout(() => { el.style.boxShadow = ''; }, 1500);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `payout-chat/${payoutRequestId}/${Date.now()}.${ext}`;
      const uploadClient = isAdmin ? adminSupabase : supabase;
      const { error: ue } = await uploadClient.storage.from('chat-media').upload(path, file);
      if (ue) throw ue;
      const { data: { publicUrl } } = uploadClient.storage.from('chat-media').getPublicUrl(path);
      let mediaType: 'image' | 'video' | 'audio' | 'document' = 'document';
      if (file.type.startsWith('image/')) mediaType = 'image';
      else if (file.type.startsWith('video/')) mediaType = 'video';
      else if (file.type.startsWith('audio/')) mediaType = 'audio';
      if (isAdmin) {
        const { error } = await adminSupabase.rpc('admin_insert_payout_message', {
          p_payout_request_id: payoutRequestId,
          p_message: newMessage.trim() || '',
          p_media_url: publicUrl,
          p_media_type: mediaType,
          p_file_name: file.name,
          p_file_size: file.size,
          p_reply_to_id: replyingTo?.id || null,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.from('payout_messages').insert({
          payout_request_id: payoutRequestId,
          sender_id: user?.id,
          sender_role: 'provider',
          message: newMessage.trim() || '',
          media_url: publicUrl,
          media_type: mediaType,
          file_name: file.name,
          file_size: file.size,
          reply_to_id: replyingTo?.id || null,
        });
        if (error) throw error;
      }
      setNewMessage('');
      setReplyingTo(null);
      loadMessages();
      toast.success('File sent');
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    setSending(true);
    try {
      if (isAdmin) {
        const { error } = await adminSupabase.rpc('admin_insert_payout_message', {
          p_payout_request_id: payoutRequestId,
          p_message: newMessage.trim(),
          p_reply_to_id: replyingTo?.id || null,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.from('payout_messages').insert({
          payout_request_id: payoutRequestId,
          sender_id: user?.id,
          sender_role: 'provider',
          message: newMessage.trim(),
          reply_to_id: replyingTo?.id || null,
        });
        if (error) throw error;
      }
      setNewMessage('');
      setReplyingTo(null);
      loadMessages();
    } catch (e: any) {
      toast.error(e?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  const bubbleColor = isAdmin ? 'bg-red-600 text-white' : 'bg-green-600 text-white';
  const bubbleOther = 'bg-white border border-gray-200 text-gray-900';
  const ringColor = isAdmin ? 'focus:ring-red-500' : 'focus:ring-green-500';
  const btnColor = isAdmin ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700';
  const accentText = isAdmin ? 'text-red-600' : 'text-green-600';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full h-[600px] flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <MessageSquare className={`h-5 w-5 ${accentText}`} />
            <div>
              <h2 className="text-base font-bold text-gray-900">Payout Chat</h2>
              <p className="text-xs text-gray-500">{providerName} · {amountRequested}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <select
              value={translateLang}
              onChange={e => setTranslateLang(e.target.value)}
              title="Bubble translate language"
              className={`text-xs text-white border rounded-lg px-1.5 py-1 focus:outline-none ${isAdmin ? 'bg-red-600 border-red-400' : 'bg-green-600 border-green-400'}`}
            >
              {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
            <button onClick={() => setShowTranslator(true)} title="Translator" className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors">
              <Globe className="h-5 w-5" />
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
              <X className="h-5 w-5 text-gray-400" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-gray-400" /></div>
          ) : messages.length === 0 ? (
            <div className="text-center py-8 text-sm text-gray-400">
              <MessageSquare className="h-10 w-10 mx-auto mb-2 text-gray-300" />
              No messages yet. Start the conversation.
            </div>
          ) : (
            messages.map(msg => {
              const isOwn = msg.sender_role === senderRole;
              const displayText = translatedMessages[msg.id] || msg.message;
              return (
                <div key={msg.id} ref={el => { messageRefs.current[msg.id] = el; }} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] ${isOwn ? bubbleColor : bubbleOther} rounded-2xl overflow-hidden`}>
                    {/* Reply quote */}
                    {msg.reply_to_id && msg.reply_to_message && (
                      <div className="px-3 pt-2.5">
                        <button onClick={() => scrollToReply(msg.reply_to_id)} className={`w-full text-left border-l-4 ${isOwn ? (isAdmin ? 'border-red-300' : 'border-green-300') : (isAdmin ? 'border-red-500' : 'border-green-500')} pl-2 rounded-r`}>
                          <p className={`text-xs font-semibold truncate ${isOwn ? 'text-white/80' : (isAdmin ? 'text-red-600' : 'text-green-600')}`}>
                            {msg.reply_to_sender_name || 'Unknown'}
                          </p>
                          <p className={`text-xs truncate ${isOwn ? 'text-white/70' : 'text-gray-500'}`}
                             style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {msg.reply_to_message}
                          </p>
                        </button>
                      </div>
                    )}

                    {/* Media */}
                    {msg.media_type === 'image' && msg.media_url && (
                      <img src={msg.media_url} alt={msg.file_name || ''} className="max-h-48 w-full object-cover cursor-pointer" onClick={() => window.open(msg.media_url!, '_blank')} />
                    )}
                    {msg.media_type && msg.media_type !== 'image' && msg.media_url && (
                      <a href={msg.media_url} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-2 p-2 text-xs ${isOwn ? (isAdmin ? 'bg-red-500' : 'bg-green-500') : 'bg-gray-100'}`}>
                        <Paperclip className="h-4 w-4 shrink-0" />
                        <span className="truncate flex-1">{msg.file_name}</span>
                        <Download className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    )}

                    {/* Message body */}
                    {(msg.message || displayText) && (
                      <div className="px-4 py-2.5">
                        {!isOwn && (
                          <p className="text-xs font-semibold text-gray-500 mb-0.5">
                            {msg.sender_role === 'admin' ? 'Admin' : msg.sender_name || 'Provider'}
                          </p>
                        )}
                        <p className="text-sm whitespace-pre-wrap break-words">{displayText}</p>
                        {translatedMessages[msg.id] && (
                          <span className={`text-xs italic flex items-center gap-0.5 mt-0.5 ${isOwn ? 'text-white/70' : 'text-gray-400'}`}>
                            <Globe className="h-2.5 w-2.5" /> {LANGUAGES.find(l => l.code === translateLang)?.label}
                          </span>
                        )}
                        <p className={`text-xs mt-1 ${isOwn ? 'text-white/70' : 'text-gray-400'}`}>{msgTime(msg.created_at)}</p>
                      </div>
                    )}

                    {/* Hover actions */}
                    {msg.message && (
                      <div className={`flex items-center gap-0.5 px-2 pb-1.5 ${isOwn ? 'justify-end' : ''}`}>
                        <button onClick={() => setReplyingTo(msg)} className="p-1 hover:bg-black/10 rounded" title="Reply">
                          <Reply className="h-3.5 w-3.5 text-gray-500" />
                        </button>
                        <button onClick={() => handleTranslateBubble(msg)} disabled={translatingMsgId === msg.id}
                          className={`p-1 hover:bg-black/10 rounded ${translatedMessages[msg.id] ? (isAdmin ? 'text-red-500' : 'text-green-500') : 'text-gray-500'}`}
                          title={translatedMessages[msg.id] ? 'Show original' : `Translate to ${LANGUAGES.find(l => l.code === translateLang)?.label}`}>
                          {translatingMsgId === msg.id
                            ? <div className="h-3.5 w-3.5 border border-gray-400 border-t-transparent rounded-full animate-spin" />
                            : <Globe className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="border-t border-gray-100 bg-white rounded-b-2xl relative">
          {/* Emoji picker */}
          {showEmoji && (
            <div className="absolute bottom-full left-0 mb-1 bg-white rounded-xl shadow-lg border border-gray-200 p-2 z-10 w-64">
              <div className="grid grid-cols-6 gap-1">
                {EMOJI_LIST.map(e => (
                  <button key={e} onClick={() => insertEmoji(e)} className="text-xl p-1 hover:bg-gray-100 rounded-lg text-center leading-none">{e}</button>
                ))}
              </div>
            </div>
          )}

          {/* Reply quote */}
          {replyingTo && (
            <div className={`flex items-center justify-between px-3 py-2 rounded-lg mx-3 mt-2 ${isAdmin ? 'bg-red-50' : 'bg-green-50'}`}>
              <div className="flex items-center gap-2 text-xs overflow-hidden">
                <Reply className={`h-3.5 w-3.5 shrink-0 ${accentText}`} />
                <span className={`font-semibold shrink-0 ${accentText}`}>Replying to {replyingTo.sender_name || replyingTo.sender_role}</span>
                <span className="text-gray-500 truncate">{replyingTo.message}</span>
              </div>
              <button onClick={() => setReplyingTo(null)} className="p-0.5 hover:bg-black/10 rounded shrink-0">
                <X className="h-3.5 w-3.5 text-gray-500" />
              </button>
            </div>
          )}

          <form onSubmit={handleSend} className="p-3 flex items-center gap-1.5">
            {/* Attach */}
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}
              className="p-2 text-gray-500 hover:bg-gray-100 rounded-full shrink-0 transition-colors">
              {uploading ? <div className="h-5 w-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" /> : <Paperclip className="h-5 w-5" />}
            </button>
            <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileUpload}
              accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt" />

            {/* Emoji */}
            <button type="button" onClick={() => setShowEmoji(p => !p)}
              className={`p-2 rounded-full shrink-0 transition-colors ${showEmoji ? 'bg-yellow-100 text-yellow-600' : 'text-gray-500 hover:bg-gray-100'}`}>
              <Smile className="h-5 w-5" />
            </button>

            {/* Mic */}
            <button type="button" onClick={toggleRecording}
              className={`p-2 rounded-full shrink-0 transition-colors ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'text-gray-500 hover:bg-gray-100'}`}>
              {isRecording ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>

            <input
              ref={textareaRef}
              type="text"
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
              onKeyDown={e => { if (e.key === 'Escape') { setShowEmoji(false); setReplyingTo(null); } }}
              placeholder="Type a message..."
              className={`flex-1 border border-gray-300 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 ${ringColor}`}
            />
            <button type="submit" disabled={sending || !newMessage.trim()}
              className={`flex items-center justify-center w-9 h-9 ${btnColor} disabled:opacity-50 text-white rounded-full transition-colors shrink-0`}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>

        {/* Translator modal */}
        {showTranslator && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={() => setShowTranslator(false)}>
            <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold flex items-center gap-2"><Globe className={`h-5 w-5 ${accentText}`} /> Translator</h3>
                <button onClick={() => setShowTranslator(false)} className="p-1 rounded-lg hover:bg-gray-100"><X className="h-5 w-5 text-gray-400" /></button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-500">Translate to</label>
                  <select value={translateLang} onChange={e => setTranslateLang(e.target.value)}
                    className={`w-full mt-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${ringColor}`}>
                    {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
                  </select>
                </div>
                <textarea value={translateInput} onChange={e => setTranslateInput(e.target.value)} rows={3} placeholder="Enter text to translate..."
                  className={`w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${ringColor} resize-none`} />
                <button onClick={handleTranslate} disabled={translating || !translateInput.trim()}
                  className={`w-full flex items-center justify-center gap-2 ${btnColor} disabled:opacity-50 text-white text-sm font-medium rounded-lg py-2 transition-colors`}>
                  {translating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />} Translate
                </button>
                {translateOutput && (
                  <>
                    <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700">{translateOutput}</div>
                    <button onClick={() => {
                      setNewMessage(prev => prev + (prev ? ' ' : '') + translateOutput);
                      setShowTranslator(false); setTranslateInput(''); setTranslateOutput('');
                    }} className={`text-xs ${accentText} hover:underline`}>+ Insert into message</button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PayoutChat;
