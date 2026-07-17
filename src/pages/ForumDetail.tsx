import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { ArrowLeft, Send, Paperclip, Smile, X, Reply, Trash2, Download, Search, Users, Plus, MessageSquare, Hash, Mic, MicOff, Globe, Pin, PinOff, Home, CircleUser as UserCircle, ChevronDown, Check, CreditCard as Edit2, EyeOff } from 'lucide-react';
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns';
import { moderateContent } from '../lib/contentModeration';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Forum {
  id: string; name: string; description: string;
  mission_statement: string; member_count: number; color: string; icon: string;
}
interface Topic {
  id: string; title: string; content: string; views: number;
  reaction_count: number; created_at: string;
  membership: { pseudo_name: string }; post_count?: number;
}
interface Post {
  id: string; content: string; media_url?: string; media_type?: string;
  file_name?: string; file_size?: number; reaction_count: number;
  created_at: string; edited_at?: string; deleted_at?: string;
  is_pinned?: boolean; pinned_at?: string;
  is_flagged?: boolean; flag_reason?: string; blur_cleared?: boolean;
  membership: { id: string; pseudo_name: string };
  parent_post_id?: string;
  parent_post?: { content: string; membership: { pseudo_name: string } };
}
interface Member { id: string; pseudo_name: string; is_active: boolean; }

type Screen = 'home' | 'chat' | 'search' | 'profile';

// ─── Language options ─────────────────────────────────────────────────────────

const LANGUAGES = [
  { code: 'en', label: 'English' }, { code: 'fr', label: 'French' },
  { code: 'es', label: 'Spanish' }, { code: 'ar', label: 'Arabic' },
  { code: 'ha', label: 'Hausa' }, { code: 'yo', label: 'Yoruba' },
  { code: 'ig', label: 'Igbo' }, { code: 'pt', label: 'Portuguese' },
  { code: 'de', label: 'German' }, { code: 'zh', label: 'Chinese' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function msgTime(dateString: string) {
  const d = new Date(dateString);
  if (isToday(d)) return format(d, 'HH:mm');
  if (isYesterday(d)) return `Yesterday ${format(d, 'HH:mm')}`;
  return format(d, 'MMM d, HH:mm');
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ForumDetail() {
  const { forumId } = useParams();
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatAreaRef = useRef<HTMLDivElement>(null);
  const firstUnreadRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const postRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // core state
  const [forum, setForum] = useState<Forum | null>(null);
  const [membership, setMembership] = useState<any>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  // screen state
  const [screen, setScreen] = useState<Screen>('home');

  // chat compose
  const [messageContent, setMessageContent] = useState('');
  const [replyingTo, setReplyingTo] = useState<Post | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [uploading, setUploading] = useState(false);

  // topic creation
  const [showNewTopic, setShowNewTopic] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');

  // search — two independent fields
  const [topicSearch, setTopicSearch] = useState('');
  const [chatSearch, setChatSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Post[]>([]);
  const [searching, setSearching] = useState(false);

  // message selection context menu
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [showPostMenu, setShowPostMenu] = useState(false);

  // speech to text
  const [isRecording, setIsRecording] = useState(false);

  // translator
  const [showTranslator, setShowTranslator] = useState(false);
  const [translateSourceLang, setTranslateSourceLang] = useState('en');
  const [translateLang, setTranslateLang] = useState('fr');
  const [translateInput, setTranslateInput] = useState('');
  const [translateOutput, setTranslateOutput] = useState('');
  const [translating, setTranslating] = useState(false);

  // per-bubble inline translation
  const [translatedPosts, setTranslatedPosts] = useState<Record<string, string>>({});
  const [translatingPostId, setTranslatingPostId] = useState<string | null>(null);
  const [bubbleLang, setBubbleLang] = useState('fr');

  const handleTranslateBubble = async (post: Post) => {
    if (translatedPosts[post.id]) {
      setTranslatedPosts(prev => { const n = { ...prev }; delete n[post.id]; return n; });
      return;
    }
    const text = post.content;
    if (!text) return;
    setTranslatingPostId(post.id);
    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=autodetect|${bubbleLang}`
      );
      const json = await res.json();
      const translated = json?.responseData?.translatedText;
      if (translated) setTranslatedPosts(prev => ({ ...prev, [post.id]: translated }));
    } catch { /* silent fail */ }
    finally { setTranslatingPostId(null); }
  };

  // profile edit
  const [editingPseudo, setEditingPseudo] = useState(false);
  const [newPseudo, setNewPseudo] = useState('');
  const [savingPseudo, setSavingPseudo] = useState(false);

  // unread counts — keyed by topicId
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

  // emoji picker
  const [showEmoji, setShowEmoji] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // @mention
  const [mentionQuery, setMentionQuery] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const [mentionStart, setMentionStart] = useState(0);

  // support groups (for profile screen)
  const [supportGroups, setSupportGroups] = useState<any[]>([]);
  const [mySGIds, setMySGIds] = useState<Set<string>>(new Set());
  const [showCreateSG, setShowCreateSG] = useState(false);
  const [sgForm, setSgForm] = useState({ name: '', targeted_condition: '', mission_statement: '', max_size: 20, group_type: 'open' });
  const [savingSG, setSavingSG] = useState(false);
  const [sgSearch, setSgSearch] = useState('');

  // ── data loaders ────────────────────────────────────────────────────────────

  const [firstUnreadId, setFirstUnreadId] = useState<string | null>(null);

  useEffect(() => { loadForum(); }, [forumId]);

  useEffect(() => {
    if (!selectedTopic) return;
    const topicId = selectedTopic.id;
    loadPosts(topicId);
    const ch = supabase.channel(`fp:${topicId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'forum_posts', filter: `topic_id=eq.${topicId}` }, () => loadPosts(topicId))
      .subscribe();
    return () => { ch.unsubscribe(); };
  }, [selectedTopic?.id]);

  // Scroll to first unread on initial load; then track new messages to bottom
  const hasScrolledToUnread = useRef(false);
  useEffect(() => {
    if (!posts.length) return;
    if (!hasScrolledToUnread.current) {
      hasScrolledToUnread.current = true;
      // compute first unread before marking as read
      const key = `read_${forumId}_${selectedTopic?.id}`;
      const lastRead = localStorage.getItem(key);
      if (lastRead) {
        const first = posts.find(p => new Date(p.created_at) > new Date(lastRead));
        if (first) { setFirstUnreadId(first.id); return; }
      }
      // no unread — scroll to bottom, then mark read
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      if (selectedTopic) markTopicRead(selectedTopic.id);
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [posts]);

  useEffect(() => {
    if (firstUnreadId && firstUnreadRef.current && chatAreaRef.current) {
      const el = firstUnreadRef.current;
      const container = chatAreaRef.current;
      const elTop = el.getBoundingClientRect().top - container.getBoundingClientRect().top;
      container.scrollTo({ top: container.scrollTop + elTop - 48, behavior: 'smooth' });
      // mark read after scrolling to unread position
      if (selectedTopic) markTopicRead(selectedTopic.id);
    }
  }, [firstUnreadId]);

  // Reset scroll sentinel when topic changes
  useEffect(() => {
    hasScrolledToUnread.current = false;
    setFirstUnreadId(null);
  }, [selectedTopic?.id]);

  const loadForum = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate('/login'); return; }

      const [{ data: forumData, error: fe }, { data: memData }] = await Promise.all([
        supabase.from('general_forums').select('*').eq('id', forumId).single(),
        supabase.from('forum_memberships').select('*').eq('forum_id', forumId).eq('user_id', user.id).maybeSingle(),
      ]);
      if (fe) throw fe;
      setForum(forumData);
      setMembership(memData);
      if (memData?.is_active) {
        await Promise.all([loadTopics(), loadMembers(), loadSupportGroups()]);
      }
    } catch (err: any) {
      toast.error('Failed to load forum');
    } finally {
      setLoading(false);
    }
  };

  const loadTopics = async () => {
    const { data } = await supabase
      .from('forum_topics')
      .select('*, membership:forum_memberships!forum_topics_membership_id_fkey(pseudo_name)')
      .eq('forum_id', forumId)
      .order('created_at', { ascending: false }).limit(50);
    if (!data) return;
    const withCounts = await Promise.all(data.map(async t => {
      const { count } = await supabase.from('forum_posts').select('*', { count: 'exact', head: true })
        .eq('topic_id', t.id).is('deleted_at', null).eq('status', 'approved');
      return { ...t, post_count: count || 0 };
    }));
    setTopics(withCounts);
    await loadUnreadCounts(withCounts);
  };

  const loadMembers = async () => {
    const { data } = await supabase
      .from('forum_memberships').select('id, pseudo_name, is_active')
      .eq('forum_id', forumId).eq('is_active', true);
    if (data) setMembers(data);
  };

  const loadUnreadCounts = async (topicList: Topic[]) => {
    const counts: Record<string, number> = {};
    await Promise.all(topicList.map(async t => {
      const key = `read_${forumId}_${t.id}`;
      const lastRead = localStorage.getItem(key);
      if (!lastRead) { counts[t.id] = t.post_count || 0; return; }
      const { count } = await supabase.from('forum_posts')
        .select('*', { count: 'exact', head: true })
        .eq('topic_id', t.id).is('deleted_at', null)
        .gt('created_at', lastRead);
      counts[t.id] = count || 0;
    }));
    setUnreadCounts(counts);
  };

  const markTopicRead = (topicId: string) => {
    const key = `read_${forumId}_${topicId}`;
    localStorage.setItem(key, new Date().toISOString());
    setUnreadCounts(prev => ({ ...prev, [topicId]: 0 }));
  };

  const loadSupportGroups = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [{ data: groups }, { data: myMems }] = await Promise.all([
      supabase.from('support_groups').select('id, name, group_type, targeted_condition, mission_statement, member_count, is_active').eq('forum_id', forumId).eq('is_active', true).order('created_at', { ascending: false }),
      supabase.from('support_group_memberships').select('support_group_id').eq('user_id', user.id).eq('status', 'active'),
    ]);
    if (groups) setSupportGroups(groups);
    if (myMems) setMySGIds(new Set(myMems.map((m: any) => m.support_group_id)));
  };

  const handleJoinSupportGroup = async (groupId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !membership) return;
    const { error } = await supabase.from('support_group_memberships').upsert({
      support_group_id: groupId, user_id: user.id, forum_membership_id: membership.id, status: 'active',
    }, { onConflict: 'support_group_id,user_id' });
    if (!error) { setMySGIds(prev => new Set([...prev, groupId])); toast.success('Joined support group'); }
    else toast.error('Failed to join group');
  };

  const handleLeaveSupportGroup = async (groupId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('support_group_memberships').update({ status: 'left', left_at: new Date().toISOString() }).eq('support_group_id', groupId).eq('user_id', user.id);
    setMySGIds(prev => { const n = new Set(prev); n.delete(groupId); return n; });
    toast.success('Left support group');
  };

  const handleCreateSupportGroup = async () => {
    if (!sgForm.name.trim() || !sgForm.targeted_condition.trim() || !sgForm.mission_statement.trim()) {
      toast.error('Please fill all required fields'); return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setSavingSG(true);
    try {
      const { data, error } = await supabase.from('support_groups').insert({
        forum_id: forumId, name: sgForm.name.trim(), group_type: sgForm.group_type,
        creator_id: user.id, targeted_condition: sgForm.targeted_condition.trim(),
        mission_statement: sgForm.mission_statement.trim(), max_size: sgForm.max_size, is_active: true,
      }).select().single();
      if (error) throw error;
      await supabase.from('support_group_memberships').insert({
        support_group_id: data.id, user_id: user.id, forum_membership_id: membership.id, status: 'active', role: 'admin',
      });
      setMySGIds(prev => new Set([...prev, data.id]));
      setSupportGroups(prev => [data, ...prev]);
      setShowCreateSG(false);
      setSgForm({ name: '', targeted_condition: '', mission_statement: '', max_size: 20, group_type: 'open' });
      toast.success('Support group created');
    } catch { toast.error('Failed to create support group'); }
    finally { setSavingSG(false); }
  };

  const loadPosts = async (topicId: string) => {
    const { data } = await supabase
      .from('forum_posts')
      .select(`*, membership:forum_memberships!forum_posts_membership_id_fkey(id, pseudo_name)`)
      .eq('topic_id', topicId).is('deleted_at', null)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: true });
    if (!data) return;
    const byId: Record<string, any> = {};
    data.forEach(p => { byId[p.id] = p; });
    const withParents = data.map(p => ({
      ...p,
      parent_post: p.parent_post_id ? (byId[p.parent_post_id] ?? null) : null,
    }));
    setPosts(withParents);
  };

  // ── search ───────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (screen !== 'search' || !chatSearch.trim()) { setSearchResults([]); return; }
    const t = setTimeout(async () => {
      setSearching(true);
      const { data } = await supabase
        .from('forum_posts')
        .select(`*, membership:forum_memberships!forum_posts_membership_id_fkey(id, pseudo_name)`)
        .eq('topic_id', selectedTopic?.id || '')
        .ilike('content', `%${chatSearch}%`)
        .is('deleted_at', null).order('created_at', { ascending: false }).limit(50);
      setSearchResults(data || []);
      setSearching(false);
    }, 400);
    return () => clearTimeout(t);
  }, [chatSearch, screen, selectedTopic?.id]);

  // ── send message ─────────────────────────────────────────────────────────────

  const handleSend = async () => {
    if (!membership || !selectedTopic) return;
    const text = messageContent.trim();
    if (!text && !editingPost) return;
    if (membership.is_posting_blocked) {
      toast.error('You have been blocked from posting in this forum.');
      return;
    }
    try {
      if (editingPost) {
        await supabase.from('forum_posts').update({ content: text, edited_at: new Date().toISOString() }).eq('id', editingPost.id);
        setEditingPost(null);
      } else {
        const { flagged, reason } = moderateContent(text);
        await supabase.from('forum_posts').insert({
          topic_id: selectedTopic.id, membership_id: membership.id,
          content: text, parent_post_id: replyingTo?.id || null,
          is_flagged: flagged, flag_reason: reason,
        });
        setReplyingTo(null);
      }
      setMessageContent('');
      await loadPosts(selectedTopic.id);
    } catch { toast.error('Failed to send message'); }
  };

  // ── file upload ──────────────────────────────────────────────────────────────

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !membership || !selectedTopic) return;
    if (membership.is_posting_blocked) { toast.error('You have been blocked from posting in this forum.'); return; }
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `forum/${forumId}/${selectedTopic.id}/${Date.now()}.${ext}`;
      const { error: ue } = await supabase.storage.from('forum-media').upload(path, file);
      if (ue) throw ue;
      const { data: { publicUrl } } = supabase.storage.from('forum-media').getPublicUrl(path);
      let mediaType: 'image' | 'video' | 'document' | 'audio' = 'document';
      if (file.type.startsWith('image/')) mediaType = 'image';
      else if (file.type.startsWith('video/')) mediaType = 'video';
      else if (file.type.startsWith('audio/')) mediaType = 'audio';
      await supabase.from('forum_posts').insert({
        topic_id: selectedTopic.id, membership_id: membership.id,
        content: messageContent.trim() || '', media_url: publicUrl,
        media_type: mediaType, file_name: file.name, file_size: file.size,
      });
      setMessageContent('');
      await loadPosts(selectedTopic.id);
      toast.success('File uploaded');
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };

  // ── pin / delete ─────────────────────────────────────────────────────────────

  const handlePin = async (post: Post) => {
    const now = new Date().toISOString();
    if (post.is_pinned) {
      await supabase.from('forum_posts').update({ is_pinned: false, pinned_at: null, pinned_by_membership_id: null }).eq('id', post.id);
    } else {
      await supabase.from('forum_posts').update({ is_pinned: true, pinned_at: now, pinned_by_membership_id: membership.id }).eq('id', post.id);
    }
    setShowPostMenu(false);
    setSelectedPost(null);
    await loadPosts(selectedTopic?.id || '');
  };

  const handleDelete = async (post: Post) => {
    await supabase.from('forum_posts').update({ deleted_at: new Date().toISOString() }).eq('id', post.id);
    setShowPostMenu(false); setSelectedPost(null);
    await loadPosts(selectedTopic?.id || '');
    toast.success('Message deleted');
  };

  // ── emoji ─────────────────────────────────────────────────────────────────────

  const EMOJI_LIST = ['😊','😂','❤️','👍','🙏','😭','😍','🤔','😅','🎉','🔥','💪','😢','👋','✅','💯','🤣','😎','🥰','😁','🙌','💬','📌','⚡','🌟','😔','🤝','💡','👏','😤'];

  const insertEmoji = (emoji: string) => {
    const ta = textareaRef.current;
    if (!ta) { setMessageContent(prev => prev + emoji); return; }
    const start = ta.selectionStart ?? messageContent.length;
    const end = ta.selectionEnd ?? messageContent.length;
    const next = messageContent.slice(0, start) + emoji + messageContent.slice(end);
    setMessageContent(next);
    setShowEmoji(false);
    setTimeout(() => { ta.focus(); ta.setSelectionRange(start + emoji.length, start + emoji.length); }, 0);
  };

  // ── @mention ──────────────────────────────────────────────────────────────────

  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setMessageContent(val);
    const cursor = e.target.selectionStart ?? val.length;
    const textBefore = val.slice(0, cursor);
    const atIdx = textBefore.lastIndexOf('@');
    if (atIdx !== -1 && (atIdx === 0 || /\s/.test(textBefore[atIdx - 1]))) {
      const query = textBefore.slice(atIdx + 1);
      if (!query.includes(' ') && query.length <= 30) {
        setMentionQuery(query);
        setMentionStart(atIdx);
        setShowMentions(true);
        return;
      }
    }
    setShowMentions(false);
  };

  const insertMention = (pseudo: string) => {
    const before = messageContent.slice(0, mentionStart);
    const after = messageContent.slice(mentionStart + 1 + mentionQuery.length);
    const next = `${before}@${pseudo} ${after}`;
    setMessageContent(next);
    setShowMentions(false);
    textareaRef.current?.focus();
  };

  const mentionMatches = mentionQuery
    ? members.filter(m => m.pseudo_name.toLowerCase().startsWith(mentionQuery.toLowerCase()) && m.id !== membership?.id)
    : [];

  const toggleRecording = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { toast.error('Speech recognition not supported in this browser'); return; }
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }
    const rec = new SR();
    rec.continuous = true; rec.interimResults = true; rec.lang = 'en-US';
    rec.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setMessageContent(prev => prev + transcript);
    };
    rec.onerror = () => setIsRecording(false);
    rec.onend = () => setIsRecording(false);
    rec.start();
    recognitionRef.current = rec;
    setIsRecording(true);
  };

  // ── translator (uses MyMemory free API) ─────────────────────────────────────

  const handleTranslate = async () => {
    if (!translateInput.trim()) return;
    if (translateSourceLang === translateLang) {
      setTranslateOutput('Source and target language are the same.');
      return;
    }
    setTranslating(true);
    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(translateInput)}&langpair=${translateSourceLang}|${translateLang}`
      );
      const json = await res.json();
      setTranslateOutput(json?.responseData?.translatedText || 'Translation unavailable');
    } catch { setTranslateOutput('Translation failed. Check your connection.'); }
    finally { setTranslating(false); }
  };

  // ── pseudo name change ────────────────────────────────────────────────────────

  const handleSavePseudo = async () => {
    if (!newPseudo.trim() || !membership) return;
    setSavingPseudo(true);
    try {
      const { error } = await supabase.from('forum_memberships').update({ pseudo_name: newPseudo.trim() }).eq('id', membership.id);
      if (error) throw error;
      setMembership({ ...membership, pseudo_name: newPseudo.trim() });
      setEditingPseudo(false);
      toast.success('Pseudo name updated');
    } catch { toast.error('Failed to update pseudo name'); }
    finally { setSavingPseudo(false); }
  };

  // ── topic creation ────────────────────────────────────────────────────────────

  const handleCreateTopic = async () => {
    if (!membership || !newTopicTitle.trim() || !messageContent.trim()) {
      toast.error('Please enter both topic title and first message'); return;
    }
    try {
      const { data: topicData, error: te } = await supabase
        .from('forum_topics').insert({ forum_id: forumId, membership_id: membership.id, title: newTopicTitle.trim(), content: messageContent.trim() })
        .select().single();
      if (te) throw te;
      await supabase.from('forum_posts').insert({ topic_id: topicData.id, membership_id: membership.id, content: messageContent.trim() });
      setNewTopicTitle(''); setMessageContent(''); setShowNewTopic(false);
      await loadTopics();
      toast.success('Topic created');
    } catch { toast.error('Failed to create topic'); }
  };

  // ─────────────────────────────────────────────────────────────────────────────

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
    </div>
  );

  if (!forum || !membership?.is_active) return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <button onClick={() => navigate('/support-forum')} className="flex items-center gap-2 text-blue-600 mb-6">
        <ArrowLeft className="w-5 h-5" /> Back to Forums
      </button>
      <div className="bg-white rounded-lg shadow-md p-12 text-center">
        <p className="text-gray-600">You don't have access to this forum.</p>
      </div>
    </div>
  );

  // ─── filtered topics / posts for topic sidebar ────────────────────────────────

  const filteredTopics = topics.filter(t => t.title.toLowerCase().includes(topicSearch.toLowerCase()));
  const pinnedPosts = posts.filter(p => p.is_pinned);
  const isOwn = (post: Post) => post.membership?.id === membership?.id;
  const filteredSupportGroups = supportGroups.filter(sg =>
    sg.name.toLowerCase().includes(sgSearch.toLowerCase()) ||
    sg.targeted_condition.toLowerCase().includes(sgSearch.toLowerCase()) ||
    (sg.mission_statement || '').toLowerCase().includes(sgSearch.toLowerCase())
  );

  // ═══════════════════════════ RENDER ══════════════════════════════════════════

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">

      {/* ── Left sidebar: topic list ──────────────────────────────────────────── */}
      <div className="w-80 shrink-0 bg-white border-r border-gray-200 flex flex-col hidden md:flex">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={() => navigate('/support-forum')} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="text-xl">{forum.icon}</span>
            <h2 className="font-bold text-gray-900 text-sm leading-tight">{forum.name}</h2>
          </div>
          <button onClick={() => setShowNewTopic(true)} className="p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-gray-100">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            <input
              type="text" value={topicSearch} onChange={e => setTopicSearch(e.target.value)}
              placeholder="Search topics..." className="w-full pl-9 pr-3 py-2 bg-gray-50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredTopics.map(topic => (
            <button key={topic.id} onClick={() => { setSelectedTopic(topic); setScreen('chat'); }}
              className={`w-full text-left p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors ${selectedTopic?.id === topic.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Hash className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <p className="font-semibold text-gray-900 text-sm line-clamp-1 flex-1">{topic.title}</p>
                {(unreadCounts[topic.id] ?? 0) > 0 && (
                  <span className="ml-1 min-w-[18px] h-[18px] bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                    {unreadCounts[topic.id] > 99 ? '99+' : unreadCounts[topic.id]}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-gray-500 pl-5">
                <span>{topic.membership.pseudo_name}</span>
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3" />{topic.post_count}</span>
                  <span>{formatDistanceToNow(new Date(topic.created_at), { addSuffix: true })}</span>
                </div>
              </div>
            </button>
          ))}
          {filteredTopics.length === 0 && (
            <div className="p-8 text-center text-gray-400">
              <MessageSquare className="w-10 h-10 mx-auto mb-2 text-gray-200" />
              <p className="text-sm">No topics yet</p>
              <button onClick={() => setShowNewTopic(true)} className="mt-2 text-blue-600 text-xs font-medium">Create the first topic</button>
            </div>
          )}
        </div>
      </div>

      {/* ── Right panel ───────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top nav bar */}
        <div className="h-14 bg-blue-700 text-white flex items-center px-4 gap-3 shrink-0">
          {selectedTopic ? (
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <button onClick={() => setScreen('home')} className="p-1.5 hover:bg-blue-600 rounded-full md:hidden">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setScreen('home')}>
                <p className="font-semibold text-sm truncate">{selectedTopic.title}</p>
                <p className="text-xs text-blue-200">{members.length} members</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-1">
              <button onClick={() => navigate('/support-forum')} className="p-1.5 hover:bg-blue-600 rounded-full">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <span className="text-xl">{forum.icon}</span>
              <span className="font-semibold">{forum.name}</span>
            </div>
          )}
          {/* Screen switcher icons */}
          <div className="flex items-center gap-1">
            <button onClick={() => setScreen('home')} title="Home"
              className={`p-2 rounded-full transition-colors ${screen === 'home' ? 'bg-blue-500' : 'hover:bg-blue-600'}`}>
              <Home className="w-5 h-5" />
            </button>
            <button onClick={() => setScreen('search')} title="Search"
              className={`p-2 rounded-full transition-colors ${screen === 'search' ? 'bg-blue-500' : 'hover:bg-blue-600'}`}>
              <Search className="w-5 h-5" />
            </button>
            <button onClick={() => { setShowTranslator(true); }} title="Translator"
              className="p-2 rounded-full hover:bg-blue-600 transition-colors">
              <Globe className="w-5 h-5" />
            </button>
            <select
              value={bubbleLang}
              onChange={e => setBubbleLang(e.target.value)}
              title="Bubble translate language"
              className="text-xs bg-blue-600 text-white border border-blue-400 rounded-lg px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-blue-300"
            >
              {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
            <button onClick={() => { setNewPseudo(membership.pseudo_name); setScreen('profile'); }} title="My Profile"
              className={`p-2 rounded-full transition-colors ${screen === 'profile' ? 'bg-blue-500' : 'hover:bg-blue-600'}`}>
              <UserCircle className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── Screen: HOME ─────────────────────────────────────────────────────── */}
        {screen === 'home' && (
          <div className="flex-1 overflow-y-auto bg-gray-50 p-4">
            <div className="max-w-2xl mx-auto space-y-6">
              {/* Forum info card */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="flex items-center gap-4 mb-4">
                  <span className="text-4xl">{forum.icon}</span>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{forum.name}</h2>
                    <p className="text-sm text-gray-500">{members.length} members · {topics.length} topics</p>
                  </div>
                </div>
                <p className="text-gray-700 text-sm mb-3">{forum.description}</p>
                <p className="text-sm text-gray-600 italic border-l-4 pl-3" style={{ borderColor: forum.color }}>
                  {forum.mission_statement}
                </p>
              </div>

              {/* Pinned messages */}
              {pinnedPosts.length > 0 && (
                <div className="bg-yellow-50 rounded-xl shadow-sm p-4 border border-yellow-200">
                  <h3 className="text-sm font-bold text-yellow-800 mb-3 flex items-center gap-2">
                    <Pin className="w-4 h-4" /> Pinned Messages
                  </h3>
                  <div className="space-y-2">
                    {pinnedPosts.map(p => (
                      <div key={p.id} className="bg-white rounded-lg p-3 text-sm border border-yellow-100 cursor-pointer hover:shadow-sm"
                        onClick={() => setScreen('chat')}>
                        <p className="font-medium text-gray-700 text-xs mb-1">{p.membership.pseudo_name}</p>
                        <p className="text-gray-900 line-clamp-2">{p.content}</p>
                        <p className="text-xs text-gray-400 mt-1">{msgTime(p.created_at)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Topics list — shows only topics this member created */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                  <h3 className="font-bold text-gray-900">Your Topics</h3>
                  <button onClick={() => setShowNewTopic(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700">
                    <Plus className="w-3.5 h-3.5" /> New Topic
                  </button>
                </div>
                {topics.filter(t => t.membership?.pseudo_name === membership?.pseudo_name).length === 0 ? (
                  <div className="p-8 text-center text-gray-400">
                    <MessageSquare className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                    <p className="text-sm">You haven't created any topics yet.</p>
                    <button onClick={() => setShowNewTopic(true)} className="mt-2 text-blue-600 text-xs font-medium">Create your first topic</button>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {topics.filter(t => t.membership?.pseudo_name === membership?.pseudo_name).map(topic => (
                      <button key={topic.id} onClick={() => { setSelectedTopic(topic); setScreen('chat'); }}
                        className="w-full text-left p-4 hover:bg-gray-50 transition-colors">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center shrink-0 relative">
                            <Hash className="w-4 h-4 text-blue-600" />
                            {(unreadCounts[topic.id] ?? 0) > 0 && (
                              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 bg-blue-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
                                {unreadCounts[topic.id] > 99 ? '99+' : unreadCounts[topic.id]}
                              </span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 text-sm">{topic.title}</p>
                            <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{topic.content}</p>
                            <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-400">
                              <span>{topic.membership.pseudo_name}</span>
                              <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3" />{topic.post_count}</span>
                              <span>{formatDistanceToNow(new Date(topic.created_at), { addSuffix: true })}</span>
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Members */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                <div className="p-4 border-b border-gray-100">
                  <h3 className="font-bold text-gray-900 flex items-center gap-2"><Users className="w-4 h-4" /> Members ({members.length})</h3>
                </div>
                <div className="p-4 flex flex-wrap gap-2">
                  {members.slice(0, 20).map(m => (
                    <div key={m.id} className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-full border border-gray-200 text-sm">
                      <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold text-blue-600">
                        {m.pseudo_name[0].toUpperCase()}
                      </div>
                      <span className="text-gray-700">{m.pseudo_name}</span>
                    </div>
                  ))}
                  {members.length > 20 && <span className="text-xs text-gray-400 self-center">+{members.length - 20} more</span>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Screen: CHAT ─────────────────────────────────────────────────────── */}
        {screen === 'chat' && (
          <div className="flex-1 flex flex-col min-h-0">
            {selectedTopic ? (
              <>
                {/* Messages area */}
                <div ref={chatAreaRef} className="flex-1 overflow-y-auto bg-gray-50 p-3 md:p-4 min-h-0">
                  <div className="max-w-4xl mx-auto space-y-1">
                    {posts.map((post, i) => {
                      const own = isOwn(post);
                      const showDate = i === 0 || format(new Date(post.created_at), 'yyyy-MM-dd') !== format(new Date(posts[i - 1].created_at), 'yyyy-MM-dd');
                      const scrollToParent = () => {
                        if (!post.parent_post_id) return;
                        const el = postRefs.current[post.parent_post_id];
                        if (!el || !chatAreaRef.current) return;
                        const container = chatAreaRef.current;
                        const elTop = el.getBoundingClientRect().top;
                        const containerTop = container.getBoundingClientRect().top;
                        container.scrollBy({ top: elTop - containerTop - container.clientHeight / 2, behavior: 'smooth' });
                        el.style.transition = 'box-shadow 0.2s';
                        el.style.boxShadow = '0 0 0 3px #60a5fa';
                        setTimeout(() => { el.style.boxShadow = ''; }, 1500);
                      };
                      return (
                        <React.Fragment key={post.id}>
                          {/* First unread divider */}
                          {firstUnreadId === post.id && (
                            <div ref={firstUnreadRef} className="flex items-center gap-3 my-3">
                              <div className="flex-1 h-px bg-blue-300" />
                              <span className="text-xs text-blue-600 font-semibold bg-blue-50 px-2 py-0.5 rounded-full whitespace-nowrap">Unread messages</span>
                              <div className="flex-1 h-px bg-blue-300" />
                            </div>
                          )}
                          {showDate && (
                            <div className="flex justify-center my-3">
                              <span className="bg-white px-3 py-1 rounded-full text-xs text-gray-500 shadow-sm border border-gray-100">
                                {isToday(new Date(post.created_at)) ? 'Today' : isYesterday(new Date(post.created_at)) ? 'Yesterday' : format(new Date(post.created_at), 'MMMM d, yyyy')}
                              </span>
                            </div>
                          )}
                          {post.is_pinned && (
                            <div className="flex justify-center mb-1">
                              <span className="text-xs text-yellow-600 flex items-center gap-1 bg-yellow-50 px-2 py-0.5 rounded-full">
                                <Pin className="w-3 h-3" /> Pinned
                              </span>
                            </div>
                          )}
                          <div className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                            <div className="group relative max-w-[75%]">
                              {!own && post.membership?.pseudo_name && <p className="text-xs text-gray-500 mb-0.5 ml-1">{post.membership.pseudo_name}</p>}
                              <div className="relative">
                                <div
                                  ref={el => { postRefs.current[post.id] = el; }}
                                  className={`rounded-2xl shadow-sm transition-all ${own ? 'bg-blue-500 text-white rounded-tr-none' : 'bg-white text-gray-900 rounded-tl-none'} ${post.is_flagged && !post.blur_cleared ? 'blur-sm select-none pointer-events-none' : ''}`}
                                  onContextMenu={e => { e.preventDefault(); setSelectedPost(post); setShowPostMenu(true); }}
                                >
                                {post.parent_post && post.parent_post.content && (
                                  <div className="px-3 pt-2.5">
                                    <button
                                      onClick={scrollToParent}
                                      className={`w-full text-left border-l-4 border-white/40 pl-2 rounded text-xs ${own ? 'bg-blue-600/40 hover:bg-blue-600/60' : 'bg-gray-100 hover:bg-gray-200'} p-1.5 transition-colors cursor-pointer overflow-hidden`}
                                    >
                                      {post.parent_post?.membership?.pseudo_name && (
                                        <p className={`font-semibold mb-0.5 truncate ${own ? 'text-white' : 'text-blue-600'}`}>{post.parent_post.membership.pseudo_name}</p>
                                      )}
                                      <p className={`overflow-hidden ${own ? 'text-white/80' : 'text-gray-500'}`} style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{post.parent_post.content}</p>
                                    </button>
                                  </div>
                                )}
                                <div className="px-3 py-2">
                                  {post.media_url && (
                                    <div className="mb-2">
                                      {post.media_type === 'image' && (
                                        <img src={post.media_url} alt={post.file_name} className="rounded-xl max-h-52 object-cover cursor-pointer w-full" onClick={() => window.open(post.media_url, '_blank')} />
                                      )}
                                      {post.media_type !== 'image' && (
                                        <a href={post.media_url} target="_blank" rel="noopener noreferrer"
                                          className={`flex items-center gap-2 p-2 rounded-lg text-xs ${own ? 'bg-blue-400' : 'bg-gray-100'}`}>
                                          <Paperclip className="w-4 h-4" />
                                          <span className="truncate flex-1">{post.file_name}</span>
                                          <Download className="w-3.5 h-3.5 shrink-0" />
                                        </a>
                                      )}
                                    </div>
                                  )}
                                  {post.content && (
                                    <p className="text-sm break-words whitespace-pre-wrap leading-relaxed">
                                      {(translatedPosts[post.id] || post.content).split(/(@\w+)/g).map((part, i) =>
                                        /^@\w+$/.test(part)
                                          ? <span key={i} className={`font-semibold ${own ? 'text-blue-100' : 'text-blue-600'}`}>{part}</span>
                                          : part
                                      )}
                                    </p>
                                  )}
                                  <div className={`flex items-center justify-end gap-1 mt-1 text-xs ${own ? 'text-blue-200' : 'text-gray-400'}`}>
                                    {translatedPosts[post.id] && (
                                      <span className={`italic flex items-center gap-0.5 ${own ? 'text-blue-200' : 'text-gray-400'}`}>
                                        <Globe className="w-2.5 h-2.5" /> {LANGUAGES.find(l => l.code === bubbleLang)?.label}
                                      </span>
                                    )}
                                    {post.edited_at && <span className="italic">edited</span>}
                                    <span>{msgTime(post.created_at)}</span>
                                  </div>
                                </div>
                              </div>
                              {post.is_flagged && !post.blur_cleared && (
                                <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-gray-900/20 backdrop-blur-none z-10 cursor-not-allowed">
                                  <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium shadow ${own ? 'bg-blue-700 text-white' : 'bg-white text-gray-700 border border-gray-200'}`}>
                                    <EyeOff className="w-3 h-3" />
                                    <span>{post.flag_reason === 'url' ? 'Link hidden' : post.flag_reason === 'profanity' ? 'Content hidden' : 'Content hidden'}</span>
                                  </div>
                                </div>
                              )}
                              </div>
                              {/* Action buttons on hover */}
                              <div className={`absolute top-1 ${own ? 'right-full mr-1' : 'left-full ml-1'} opacity-0 group-hover:opacity-100 transition-opacity flex gap-0.5 bg-white rounded-lg shadow-md p-1`}>
                                <button onClick={() => setReplyingTo(post)} className="p-1 hover:bg-gray-100 rounded" title="Reply"><Reply className="w-3.5 h-3.5 text-gray-600" /></button>
                                {post.content && (
                                  <button
                                    onClick={() => handleTranslateBubble(post)}
                                    disabled={translatingPostId === post.id}
                                    className={`p-1 hover:bg-gray-100 rounded ${translatedPosts[post.id] ? 'text-blue-600' : 'text-gray-600'}`}
                                    title={translatedPosts[post.id] ? 'Show original' : `Translate to ${LANGUAGES.find(l => l.code === bubbleLang)?.label}`}
                                  >
                                    {translatingPostId === post.id
                                      ? <div className="w-3.5 h-3.5 border border-gray-400 border-t-transparent rounded-full animate-spin" />
                                      : <Globe className="w-3.5 h-3.5" />
                                    }
                                  </button>
                                )}
                                <button onClick={() => { setSelectedPost(post); setShowPostMenu(true); }} className="p-1 hover:bg-gray-100 rounded" title="More"><ChevronDown className="w-3.5 h-3.5 text-gray-600" /></button>
                              </div>
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })}
                    {posts.length === 0 && (
                      <div className="text-center py-16 text-gray-400">
                        <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-200" />
                        <p className="text-sm">No messages yet. Be the first to say something!</p>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                </div>

                {/* Input bar */}
                <div className="bg-white border-t border-gray-200 px-4 py-3 shrink-0">
                  {replyingTo && (
                    <div className="mb-2 flex items-center justify-between bg-blue-50 px-3 py-2 rounded-lg">
                      <div className="flex items-center gap-2 text-xs">
                        <Reply className="w-3.5 h-3.5 text-blue-500" />
                        <span className="font-semibold text-blue-700">Replying to {replyingTo.membership.pseudo_name}</span>
                        <span className="text-gray-500 truncate max-w-48">{replyingTo.content}</span>
                      </div>
                      <button onClick={() => setReplyingTo(null)} className="p-0.5 hover:bg-blue-100 rounded"><X className="w-3.5 h-3.5 text-gray-500" /></button>
                    </div>
                  )}
                  {editingPost && (
                    <div className="mb-2 flex items-center justify-between bg-yellow-50 px-3 py-2 rounded-lg">
                      <div className="flex items-center gap-2 text-xs">
                        <Edit2 className="w-3.5 h-3.5 text-yellow-600" />
                        <span className="font-semibold text-yellow-700">Editing message</span>
                      </div>
                      <button onClick={() => { setEditingPost(null); setMessageContent(''); }} className="p-0.5 hover:bg-yellow-100 rounded"><X className="w-3.5 h-3.5 text-gray-500" /></button>
                    </div>
                  )}
                  <div className="flex items-end gap-2 relative">
                    <button onClick={() => fileInputRef.current?.click()} disabled={uploading} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full shrink-0">
                      {uploading ? <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" /> : <Paperclip className="w-5 h-5" />}
                    </button>
                    <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileUpload} accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt" />
                    <div className="flex-1 relative">
                      {/* @mention dropdown */}
                      {showMentions && mentionMatches.length > 0 && (
                        <div className="absolute bottom-full left-0 mb-1 bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden z-10 w-52">
                          {mentionMatches.slice(0, 6).map(m => (
                            <button key={m.id} onMouseDown={e => { e.preventDefault(); insertMention(m.pseudo_name); }}
                              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-blue-50 text-left text-sm">
                              <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold text-blue-600 shrink-0">
                                {m.pseudo_name[0].toUpperCase()}
                              </div>
                              <span className="text-gray-800">@{m.pseudo_name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {/* Emoji picker */}
                      {showEmoji && (
                        <div className="absolute bottom-full left-0 mb-1 bg-white rounded-xl shadow-lg border border-gray-200 p-2 z-10 w-64">
                          <div className="grid grid-cols-6 gap-1">
                            {EMOJI_LIST.map(e => (
                              <button key={e} onClick={() => insertEmoji(e)}
                                className="text-xl p-1 hover:bg-gray-100 rounded-lg text-center leading-none">
                                {e}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <textarea
                        ref={textareaRef}
                        value={messageContent}
                        onChange={handleMessageChange}
                        onKeyDown={e => {
                          if (e.key === 'Escape') { setShowMentions(false); setShowEmoji(false); }
                          if (e.key === 'Enter' && !e.shiftKey && !showMentions) { e.preventDefault(); handleSend(); }
                        }}
                        onBlur={() => setTimeout(() => setShowMentions(false), 150)}
                        placeholder="Type a message… or @ to mention"
                        rows={1}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none"
                        style={{ maxHeight: '120px' }}
                      />
                    </div>
                    <button onClick={() => { setShowEmoji(p => !p); setShowMentions(false); }} title="Emoji"
                      className={`p-2 rounded-full shrink-0 transition-colors ${showEmoji ? 'bg-yellow-100 text-yellow-600' : 'text-gray-500 hover:bg-gray-100'}`}>
                      <Smile className="w-5 h-5" />
                    </button>
                    <button onClick={toggleRecording} title={isRecording ? 'Stop recording' : 'Speech to text'}
                      className={`p-2 rounded-full shrink-0 transition-colors ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'text-gray-500 hover:bg-gray-100'}`}>
                      {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    </button>
                    <button onClick={handleSend} disabled={!messageContent.trim() && !editingPost}
                      className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 shrink-0 transition-colors">
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center bg-gray-50">
                <div className="text-center px-4">
                  <MessageSquare className="w-14 h-14 mx-auto mb-4 text-gray-200" />
                  <p className="text-gray-600">Select a topic to start chatting</p>
                  <button onClick={() => setScreen('home')} className="mt-3 text-blue-600 text-sm font-medium">Browse Topics</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Screen: SEARCH ───────────────────────────────────────────────────── */}
        {screen === 'search' && (
          <div className="flex-1 flex flex-col bg-gray-50">
            <div className="p-4 bg-white border-b border-gray-100">
              <p className="text-xs text-gray-500 mb-2">
                {selectedTopic ? `Searching in: ${selectedTopic.title}` : 'Select a topic first to search its messages'}
              </p>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="text" value={chatSearch} onChange={e => setChatSearch(e.target.value)}
                  placeholder="Search messages…" autoFocus
                  className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {!selectedTopic && (
                <div className="text-center py-12 text-gray-400">
                  <Search className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                  <p className="text-sm">Open a topic first, then come back to search its messages.</p>
                </div>
              )}
              {selectedTopic && searching && (
                <div className="flex justify-center py-8"><div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>
              )}
              {selectedTopic && !searching && searchResults.length === 0 && chatSearch.trim() && (
                <div className="text-center py-12 text-gray-400">
                  <Search className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                  <p className="text-sm">No messages match "{chatSearch}"</p>
                </div>
              )}
              {selectedTopic && !searching && searchResults.length > 0 && (
                <div className="max-w-2xl mx-auto space-y-3">
                  <p className="text-xs text-gray-500">{searchResults.length} result{searchResults.length !== 1 ? 's' : ''}</p>
                  {searchResults.map(post => (
                    <button key={post.id} onClick={() => setScreen('chat')}
                      className="w-full text-left bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                      <p className="text-xs font-semibold text-blue-600 mb-1">{post.membership?.pseudo_name}</p>
                      <p className="text-sm text-gray-900 line-clamp-3">
                        {post.content?.split(new RegExp(`(${chatSearch})`, 'gi')).map((part, i) =>
                          part.toLowerCase() === chatSearch.toLowerCase()
                            ? <mark key={i} className="bg-yellow-200 rounded px-0.5">{part}</mark>
                            : part
                        )}
                      </p>
                      <p className="text-xs text-gray-400 mt-2">{msgTime(post.created_at)}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Screen: PROFILE ──────────────────────────────────────────────────── */}
        {screen === 'profile' && (
          <div className="flex-1 overflow-y-auto bg-gray-50 p-4">
            <div className="max-w-md mx-auto space-y-4">
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="h-24 bg-gradient-to-r from-blue-500 to-blue-700" />
                <div className="px-6 pb-6 -mt-10">
                  <div className="w-20 h-20 rounded-full bg-blue-100 border-4 border-white shadow flex items-center justify-center text-3xl font-bold text-blue-600">
                    {membership.pseudo_name[0].toUpperCase()}
                  </div>
                  <div className="mt-3">
                    <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-1">Your anonymous name in this forum</p>
                    {editingPseudo ? (
                      <div className="flex items-center gap-2 mt-2">
                        <input
                          type="text" value={newPseudo} onChange={e => setNewPseudo(e.target.value)}
                          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="New pseudo name…" autoFocus
                          onKeyDown={e => { if (e.key === 'Enter') handleSavePseudo(); if (e.key === 'Escape') setEditingPseudo(false); }}
                        />
                        <button onClick={handleSavePseudo} disabled={savingPseudo || !newPseudo.trim()}
                          className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                          <Check className="w-4 h-4" />
                        </button>
                        <button onClick={() => setEditingPseudo(false)} className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50">
                          <X className="w-4 h-4 text-gray-500" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 mt-1">
                        <h2 className="text-xl font-bold text-gray-900">{membership.pseudo_name}</h2>
                        <button onClick={() => { setNewPseudo(membership.pseudo_name); setEditingPseudo(true); }}
                          className="p-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <h3 className="text-sm font-bold text-gray-700 mb-3">Forum Activity</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{topics.length}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Topics in forum</p>
                  </div>
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{members.length}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Total members</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <h3 className="text-sm font-bold text-gray-700 mb-3">Privacy</h3>
                <p className="text-sm text-gray-600">
                  Your real identity is never shown to other forum members. You participate entirely under your pseudo name.
                </p>
              </div>

              {/* Support Groups */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                    <Users className="w-4 h-4" /> Support Groups
                  </h3>
                  <button onClick={() => setShowCreateSG(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700">
                    <Plus className="w-3 h-3" /> Create
                  </button>
                </div>

                {/* Filter input */}
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />
                  <input
                    type="text"
                    value={sgSearch}
                    onChange={e => setSgSearch(e.target.value)}
                    placeholder="Filter groups…"
                    className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {filteredSupportGroups.length === 0 ? (
                  <div className="text-center py-6 text-gray-400">
                    <Users className="w-8 h-8 mx-auto mb-2 text-gray-200" />
                    <p className="text-xs">{sgSearch ? `No groups match "${sgSearch}"` : 'No support groups in this forum yet.'}</p>
                    {!sgSearch && <button onClick={() => setShowCreateSG(true)} className="mt-2 text-blue-600 text-xs font-medium">Be the first to create one</button>}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {filteredSupportGroups.map(sg => {
                      const isMember = mySGIds.has(sg.id);
                      return (
                        <div key={sg.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-sm font-bold text-blue-600 shrink-0 mt-0.5">
                              {sg.name[0].toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-gray-900 truncate">{sg.name}</p>
                              {sg.mission_statement && (
                                <p className="text-xs text-gray-600 mt-0.5 line-clamp-2 leading-relaxed">{sg.mission_statement}</p>
                              )}
                              <p className="text-xs text-gray-400 mt-1">{sg.targeted_condition} · {sg.member_count ?? 0} members</p>
                            </div>
                          </div>
                          {isMember ? (
                            <button onClick={() => handleLeaveSupportGroup(sg.id)}
                              className="ml-3 mt-1 px-3 py-1.5 text-xs border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-100 shrink-0">
                              Leave
                            </button>
                          ) : (
                            <button onClick={() => handleJoinSupportGroup(sg.id)}
                              className="ml-3 mt-1 px-3 py-1.5 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 shrink-0">
                              Join
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Post Context Menu ─────────────────────────────────────────────────── */}
      {showPostMenu && selectedPost && (
        <div className="fixed inset-0 bg-black/40 flex items-end justify-center z-50 p-4" onClick={() => { setShowPostMenu(false); setSelectedPost(null); }}>
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-2">
              <button onClick={() => { setReplyingTo(selectedPost); setShowPostMenu(false); setSelectedPost(null); setScreen('chat'); }}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 rounded-xl text-left transition-colors">
                <Reply className="w-5 h-5 text-blue-500" />
                <span className="text-sm font-medium text-gray-900">Reply</span>
              </button>
              <button onClick={() => handlePin(selectedPost)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 rounded-xl text-left transition-colors">
                {selectedPost.is_pinned ? <PinOff className="w-5 h-5 text-yellow-500" /> : <Pin className="w-5 h-5 text-yellow-500" />}
                <span className="text-sm font-medium text-gray-900">{selectedPost.is_pinned ? 'Unpin Message' : 'Pin Message'}</span>
              </button>
              {isOwn(selectedPost) && (
                <>
                  <button onClick={() => { setEditingPost(selectedPost); setMessageContent(selectedPost.content || ''); setShowPostMenu(false); setSelectedPost(null); setScreen('chat'); }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 rounded-xl text-left transition-colors">
                    <Edit2 className="w-5 h-5 text-gray-500" />
                    <span className="text-sm font-medium text-gray-900">Edit</span>
                  </button>
                  <button onClick={() => handleDelete(selectedPost)}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-50 rounded-xl text-left transition-colors">
                    <Trash2 className="w-5 h-5 text-red-500" />
                    <span className="text-sm font-medium text-red-600">Delete</span>
                  </button>
                </>
              )}
            </div>
            <div className="p-4 pt-0">
              <button onClick={() => { setShowPostMenu(false); setSelectedPost(null); }}
                className="w-full py-3 bg-gray-100 text-gray-700 rounded-xl font-medium text-sm hover:bg-gray-200 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Translator Modal ──────────────────────────────────────────────────── */}
      {showTranslator && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-gray-900">Translator</h3>
              </div>
              <button onClick={() => { setShowTranslator(false); setTranslateInput(''); setTranslateOutput(''); }}
                className="p-1.5 hover:bg-gray-100 rounded-lg"><X className="w-4 h-4 text-gray-500" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <p className="text-xs text-gray-500 font-medium mb-1.5">From</p>
                  <div className="relative">
                    <select value={translateSourceLang} onChange={e => { setTranslateSourceLang(e.target.value); setTranslateOutput(''); }}
                      className="w-full appearance-none border border-gray-200 rounded-xl px-3 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {LANGUAGES.map(l => (
                        <option key={l.code} value={l.code}>{l.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-2.5 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-xs text-gray-500 font-medium mb-1.5">To</p>
                  <div className="relative">
                    <select value={translateLang} onChange={e => { setTranslateLang(e.target.value); setTranslateOutput(''); }}
                      className="w-full appearance-none border border-gray-200 rounded-xl px-3 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {LANGUAGES.filter(l => l.code !== translateSourceLang).map(l => (
                        <option key={l.code} value={l.code}>{l.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-2.5 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium mb-1.5">Text to translate</p>
                <textarea value={translateInput} onChange={e => { setTranslateInput(e.target.value); setTranslateOutput(''); }}
                  placeholder={`Type or paste text in ${LANGUAGES.find(l => l.code === translateSourceLang)?.label ?? 'source language'}…`} rows={3}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>
              <button onClick={handleTranslate} disabled={translating || !translateInput.trim()}
                className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
                {translating ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Globe className="w-4 h-4" />}
                {translating ? 'Translating…' : 'Translate'}
              </button>
              {translateOutput && (
                <div>
                  <p className="text-xs text-gray-500 font-medium mb-1.5">Translation</p>
                  <div className="bg-green-50 border border-green-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 min-h-[60px]">
                    {translateOutput}
                  </div>
                  <button onClick={() => { setMessageContent(prev => prev + (prev ? ' ' : '') + translateOutput); setShowTranslator(false); setTranslateInput(''); setTranslateOutput(''); setScreen('chat'); }}
                    className="mt-2 text-xs text-blue-600 hover:text-blue-800 font-medium">
                    + Insert into message
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── New Topic Modal ───────────────────────────────────────────────────── */}
      {showNewTopic && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">New Topic</h3>
              <button onClick={() => { setShowNewTopic(false); setNewTopicTitle(''); setMessageContent(''); }}
                className="p-1.5 hover:bg-gray-100 rounded-lg"><X className="w-4 h-4 text-gray-500" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Topic Title <span className="text-red-500">*</span></label>
                <input type="text" value={newTopicTitle} onChange={e => setNewTopicTitle(e.target.value)}
                  placeholder="e.g., Managing symptoms during flare-ups"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">First Message <span className="text-red-500">*</span></label>
                <textarea value={messageContent} onChange={e => setMessageContent(e.target.value)} rows={4}
                  placeholder="Start the conversation…"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>
            </div>
            <div className="flex gap-3 px-5 pb-5">
              <button onClick={() => { setShowNewTopic(false); setNewTopicTitle(''); setMessageContent(''); }}
                className="flex-1 py-2.5 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50">Cancel</button>
              <button onClick={handleCreateTopic}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700">Create Topic</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Create Support Group Modal ────────────────────────────────────────── */}
      {showCreateSG && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-z-50 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">Create Support Group</h3>
              <button onClick={() => setShowCreateSG(false)} className="p-1.5 hover:bg-gray-100 rounded-lg"><X className="w-4 h-4 text-gray-500" /></button>
            </div>
            <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Group Name <span className="text-red-500">*</span></label>
                <input type="text" value={sgForm.name} onChange={e => setSgForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g., Diabetes Warriors" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Targeted Condition <span className="text-red-500">*</span></label>
                <input type="text" value={sgForm.targeted_condition} onChange={e => setSgForm(p => ({ ...p, targeted_condition: e.target.value }))}
                  placeholder="e.g., Type 2 Diabetes" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Mission Statement <span className="text-red-500">*</span></label>
                <textarea value={sgForm.mission_statement} onChange={e => setSgForm(p => ({ ...p, mission_statement: e.target.value }))} rows={3}
                  placeholder="What is the purpose of this group?" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Type</label>
                  <select value={sgForm.group_type} onChange={e => setSgForm(p => ({ ...p, group_type: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                    <option value="secret">Secret</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Max Members</label>
                  <input type="number" min={2} max={200} value={sgForm.max_size} onChange={e => setSgForm(p => ({ ...p, max_size: parseInt(e.target.value) || 20 }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
            </div>
            <div className="flex gap-3 px-5 pb-5">
              <button onClick={() => setShowCreateSG(false)} className="flex-1 py-2.5 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50">Cancel</button>
              <button onClick={handleCreateSupportGroup} disabled={savingSG}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2">
                {savingSG && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                Create Group
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
