import React, { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import {
  Plus, CreditCard as Edit, Trash2, Users, CheckCircle, XCircle,
  MessageSquare, EyeOff, Eye, ShieldOff, Shield, AlertTriangle,
  Ban, Hash, ArrowLeft, ChevronDown, ChevronRight, ExternalLink,
  Search, Filter, X,
} from 'lucide-react';
import { format, isToday, isYesterday, startOfDay, endOfDay, parseISO } from 'date-fns';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Forum {
  id: string; name: string; slug: string; description: string;
  mission_statement: string; icon: string; color: string;
  is_active: boolean; member_count: number; created_at: string;
}

interface ForumRequest {
  id: string; forum_name: string; description: string; reason: string;
  status: string; created_at: string; user_id: string;
  profiles: { full_name: string };
}

interface SupportGroup {
  id: string; name: string; targeted_condition: string;
  mission_statement: string; member_count: number; forum_id: string;
}

interface ViewerTopic {
  id: string; title: string; created_at: string; post_count: number;
  creator_pseudo: string;
}

interface ViewerPost {
  id: string; content: string; created_at: string; edited_at?: string;
  is_pinned?: boolean; is_flagged?: boolean; blur_cleared?: boolean;
  flag_reason?: string; media_url?: string; media_type?: string;
  file_name?: string; pseudo_name: string; membership_id: string;
  parent_post_id?: string;
  parent_post?: { content: string; pseudo_name: string } | null;
}

interface FlaggedPost {
  id: string; content: string; flag_reason: string; blur_cleared: boolean;
  created_at: string; source: 'forum' | 'group';
  topic_title?: string; pseudo_name: string; membership_id: string;
}

interface MemberRow {
  id: string; pseudo_name: string; is_posting_blocked: boolean;
  posting_blocked_at?: string; posting_blocked_reason?: string;
  source: 'forum' | 'group';
  forum_name?: string; group_name?: string;
}

type Tab = 'forums' | 'flagged' | 'blocking';
type ViewerContext = { type: 'forum'; id: string; name: string } | { type: 'group'; id: string; name: string } | null;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function msgTime(dateString: string) {
  const d = new Date(dateString);
  if (isToday(d)) return format(d, 'HH:mm');
  if (isYesterday(d)) return `Yesterday ${format(d, 'HH:mm')}`;
  return format(d, 'MMM d, HH:mm');
}

// ─── Component ────────────────────────────────────────────────────────────────

export function AdminForumManagement() {
  const [forums, setForums] = useState<Forum[]>([]);
  const [requests, setRequests] = useState<ForumRequest[]>([]);
  const [supportGroupsByForum, setSupportGroupsByForum] = useState<Record<string, SupportGroup[]>>({});
  const [expandedForums, setExpandedForums] = useState<Set<string>>(new Set());
  const [flaggedPosts, setFlaggedPosts] = useState<FlaggedPost[]>([]);
  const [allMembers, setAllMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingForum, setEditingForum] = useState<Forum | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('forums');
  const [flaggedFilter, setFlaggedFilter] = useState<'uncleared' | 'all' | 'cleared'>('uncleared');
  const [memberSearch, setMemberSearch] = useState('');

  // Flagged content filters
  const [flagReasonFilter, setFlagReasonFilter] = useState<'all' | 'url' | 'profanity' | 'url_profanity'>('all');
  const [flagSourceFilter, setFlagSourceFilter] = useState<'all' | 'forum' | 'group'>('all');
  const [flagTopicFilter, setFlagTopicFilter] = useState('');
  const [flagPseudoFilter, setFlagPseudoFilter] = useState('');
  const [flagDateFrom, setFlagDateFrom] = useState('');
  const [flagDateTo, setFlagDateTo] = useState('');

  // Forum/group viewer search
  const [forumViewerSearch, setForumViewerSearch] = useState('');
  const [sgViewerSearch, setSgViewerSearch] = useState<Record<string, string>>({});

  // Admin chat viewer
  const [viewerContext, setViewerContext] = useState<ViewerContext>(null);
  const [viewerTopics, setViewerTopics] = useState<ViewerTopic[]>([]);
  const [viewerSelectedTopic, setViewerSelectedTopic] = useState<ViewerTopic | null>(null);
  const [viewerPosts, setViewerPosts] = useState<ViewerPost[]>([]);
  const [viewerLoadingTopics, setViewerLoadingTopics] = useState(false);
  const [viewerLoadingPosts, setViewerLoadingPosts] = useState(false);
  const viewerEndRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    name: '', slug: '', description: '', mission_statement: '',
    icon: '', color: '#3B82F6', is_active: true,
  });

  useEffect(() => {
    fetchForums();
    fetchRequests();
    fetchFlaggedPosts();
    fetchAllMembers();
  }, []);

  useEffect(() => {
    viewerEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [viewerPosts]);

  // ── Data fetchers ─────────────────────────────────────────────────────────

  const fetchForums = async () => {
    const { data } = await supabase.from('general_forums').select('*').order('created_at', { ascending: false });
    setForums(data || []);
    setLoading(false);
  };

  const fetchRequests = async () => {
    const { data } = await supabase.from('forum_requests')
      .select('*, profiles!forum_requests_user_id_fkey(full_name)')
      .eq('status', 'pending').order('created_at', { ascending: false });
    setRequests(data || []);
  };

  const fetchSupportGroupsForForum = async (forumId: string) => {
    if (supportGroupsByForum[forumId]) return; // already loaded
    const { data } = await supabase.from('support_groups')
      .select('id, name, targeted_condition, mission_statement, member_count, forum_id')
      .eq('forum_id', forumId).eq('is_active', true).order('name');
    setSupportGroupsByForum(prev => ({ ...prev, [forumId]: data || [] }));
  };

  const fetchFlaggedPosts = async () => {
    try {
      // Forum flagged posts
      const { data: fPosts } = await supabase.from('forum_posts')
        .select('id, content, flag_reason, blur_cleared, created_at, topic_id, membership_id')
        .eq('is_flagged', true).order('created_at', { ascending: false });

      const topicIds = [...new Set((fPosts || []).map(p => p.topic_id))];
      const memberIds = [...new Set((fPosts || []).map(p => p.membership_id))];

      const [{ data: topics }, { data: members }] = await Promise.all([
        topicIds.length ? supabase.from('forum_topics').select('id, title').in('id', topicIds) : { data: [] },
        memberIds.length ? supabase.from('forum_memberships').select('id, pseudo_name').in('id', memberIds) : { data: [] },
      ]);

      const topicMap: Record<string, string> = Object.fromEntries((topics || []).map(t => [t.id, t.title]));
      const memberMap: Record<string, string> = Object.fromEntries((members || []).map(m => [m.id, m.pseudo_name]));

      const forumFlagged: FlaggedPost[] = (fPosts || []).map(p => ({
        id: p.id, content: p.content, flag_reason: p.flag_reason || 'unknown',
        blur_cleared: p.blur_cleared, created_at: p.created_at, source: 'forum' as const,
        topic_title: topicMap[p.topic_id], pseudo_name: memberMap[p.membership_id] || 'Anonymous',
        membership_id: p.membership_id,
      }));

      // Support group flagged posts
      const { data: sgPosts } = await supabase.from('support_group_posts')
        .select('id, content, flag_reason, blur_cleared, created_at, topic_id, membership_id')
        .eq('is_flagged', true).order('created_at', { ascending: false });

      const sgTopicIds = [...new Set((sgPosts || []).map(p => p.topic_id))];
      const sgMemberIds = [...new Set((sgPosts || []).map(p => p.membership_id))];

      const [{ data: sgTopics }, { data: sgMems }] = await Promise.all([
        sgTopicIds.length ? supabase.from('support_group_topics').select('id, title').in('id', sgTopicIds) : { data: [] },
        sgMemberIds.length ? supabase.from('support_group_memberships').select('id, forum_membership_id').in('id', sgMemberIds) : { data: [] },
      ]);

      const sgTopicMap: Record<string, string> = Object.fromEntries((sgTopics || []).map(t => [t.id, t.title]));
      const sgFmIds = [...new Set((sgMems || []).map((m: any) => m.forum_membership_id).filter(Boolean))];
      const { data: sgFmNames } = sgFmIds.length
        ? await supabase.from('forum_memberships').select('id, pseudo_name').in('id', sgFmIds)
        : { data: [] };
      const sgFmMap: Record<string, string> = Object.fromEntries((sgFmNames || []).map(m => [m.id, m.pseudo_name]));
      const sgMemToFm: Record<string, string> = Object.fromEntries((sgMems || []).map((m: any) => [m.id, m.forum_membership_id]));

      const groupFlagged: FlaggedPost[] = (sgPosts || []).map(p => ({
        id: p.id, content: p.content, flag_reason: p.flag_reason || 'unknown',
        blur_cleared: p.blur_cleared, created_at: p.created_at, source: 'group' as const,
        topic_title: sgTopicMap[p.topic_id],
        pseudo_name: sgFmMap[sgMemToFm[p.membership_id]] || 'Anonymous',
        membership_id: p.membership_id,
      }));

      setFlaggedPosts([...forumFlagged, ...groupFlagged].sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      ));
    } catch (e) { console.error(e); }
  };

  const fetchAllMembers = async () => {
    try {
      // Forum memberships
      const { data: fmData } = await supabase.from('forum_memberships')
        .select('id, pseudo_name, is_posting_blocked, posting_blocked_at, posting_blocked_reason, forum_id')
        .eq('is_active', true);

      const forumIds = [...new Set((fmData || []).map((m: any) => m.forum_id).filter(Boolean))];
      const { data: forumsData } = forumIds.length
        ? await supabase.from('general_forums').select('id, name').in('id', forumIds)
        : { data: [] };
      const forumNameMap: Record<string, string> = Object.fromEntries((forumsData || []).map(f => [f.id, f.name]));

      const forumMembers: MemberRow[] = (fmData || []).map((m: any) => ({
        id: m.id, pseudo_name: m.pseudo_name, is_posting_blocked: m.is_posting_blocked,
        posting_blocked_at: m.posting_blocked_at, posting_blocked_reason: m.posting_blocked_reason,
        source: 'forum' as const, forum_name: forumNameMap[m.forum_id],
      }));

      // Support group memberships
      const { data: sgmData } = await supabase.from('support_group_memberships')
        .select('id, is_posting_blocked, posting_blocked_at, support_group_id, forum_membership_id')
        .eq('status', 'active');

      const fmIds = [...new Set((sgmData || []).map((m: any) => m.forum_membership_id).filter(Boolean))];
      const sgIds = [...new Set((sgmData || []).map((m: any) => m.support_group_id).filter(Boolean))];

      const [{ data: fmNames }, { data: sgNames }] = await Promise.all([
        fmIds.length ? supabase.from('forum_memberships').select('id, pseudo_name').in('id', fmIds) : { data: [] },
        sgIds.length ? supabase.from('support_groups').select('id, name').in('id', sgIds) : { data: [] },
      ]);

      const pseudoMap: Record<string, string> = Object.fromEntries((fmNames || []).map(m => [m.id, m.pseudo_name]));
      const groupMap: Record<string, string> = Object.fromEntries((sgNames || []).map(g => [g.id, g.name]));

      const groupMembers: MemberRow[] = (sgmData || []).map((m: any) => ({
        id: m.id,
        pseudo_name: pseudoMap[m.forum_membership_id] || 'Anonymous',
        is_posting_blocked: m.is_posting_blocked,
        posting_blocked_at: m.posting_blocked_at,
        source: 'group' as const,
        group_name: groupMap[m.support_group_id],
      }));

      setAllMembers([...forumMembers, ...groupMembers]);
    } catch (e) { console.error(e); }
  };

  // ── Admin chat viewer ─────────────────────────────────────────────────────

  const openViewer = async (ctx: ViewerContext) => {
    setViewerContext(ctx);
    setViewerSelectedTopic(null);
    setViewerPosts([]);
    setViewerLoadingTopics(true);
    try {
      if (ctx?.type === 'forum') {
        const { data: rawTopics } = await supabase.from('forum_topics')
          .select('id, title, created_at, membership_id')
          .eq('forum_id', ctx.id).order('created_at', { ascending: false });
        const memIds = [...new Set((rawTopics || []).map((t: any) => t.membership_id))];
        const { data: mems } = memIds.length
          ? await supabase.from('forum_memberships').select('id, pseudo_name').in('id', memIds)
          : { data: [] };
        const memMap: Record<string, string> = Object.fromEntries((mems || []).map(m => [m.id, m.pseudo_name]));
        const { data: counts } = await supabase.from('forum_posts').select('topic_id').in('topic_id', (rawTopics || []).map((t: any) => t.id)).is('deleted_at', null);
        const countMap: Record<string, number> = {};
        (counts || []).forEach((c: any) => { countMap[c.topic_id] = (countMap[c.topic_id] || 0) + 1; });
        setViewerTopics((rawTopics || []).map((t: any) => ({
          id: t.id, title: t.title, created_at: t.created_at,
          post_count: countMap[t.id] || 0, creator_pseudo: memMap[t.membership_id] || 'Anonymous',
        })));
      } else if (ctx?.type === 'group') {
        const { data: rawTopics } = await supabase.from('support_group_topics')
          .select('id, title, created_at, membership_id')
          .eq('support_group_id', ctx.id).order('created_at', { ascending: false });
        const memIds = [...new Set((rawTopics || []).map((t: any) => t.membership_id))];
        const { data: sgMems } = memIds.length
          ? await supabase.from('support_group_memberships').select('id, forum_membership_id').in('id', memIds)
          : { data: [] };
        const fmIds = [...new Set((sgMems || []).map((m: any) => m.forum_membership_id).filter(Boolean))];
        const { data: fmData } = fmIds.length
          ? await supabase.from('forum_memberships').select('id, pseudo_name').in('id', fmIds)
          : { data: [] };
        const fmMap: Record<string, string> = Object.fromEntries((fmData || []).map(m => [m.id, m.pseudo_name]));
        const sgMemToFm: Record<string, string> = Object.fromEntries((sgMems || []).map((m: any) => [m.id, m.forum_membership_id]));
        const { data: counts } = await supabase.from('support_group_posts').select('topic_id').in('topic_id', (rawTopics || []).map((t: any) => t.id)).is('deleted_at', null);
        const countMap: Record<string, number> = {};
        (counts || []).forEach((c: any) => { countMap[c.topic_id] = (countMap[c.topic_id] || 0) + 1; });
        setViewerTopics((rawTopics || []).map((t: any) => ({
          id: t.id, title: t.title, created_at: t.created_at,
          post_count: countMap[t.id] || 0,
          creator_pseudo: fmMap[sgMemToFm[t.membership_id]] || 'Anonymous',
        })));
      }
    } finally { setViewerLoadingTopics(false); }
  };

  const selectViewerTopic = async (topic: ViewerTopic) => {
    setViewerSelectedTopic(topic);
    setViewerLoadingPosts(true);
    try {
      if (viewerContext?.type === 'forum') {
        const { data: rawPosts } = await supabase.from('forum_posts')
          .select('id, content, created_at, edited_at, is_pinned, is_flagged, blur_cleared, flag_reason, media_url, media_type, file_name, membership_id, parent_post_id')
          .eq('topic_id', topic.id).is('deleted_at', null)
          .order('is_pinned', { ascending: false }).order('created_at', { ascending: true });

        const memIds = [...new Set((rawPosts || []).map((p: any) => p.membership_id))];
        const { data: mems } = memIds.length
          ? await supabase.from('forum_memberships').select('id, pseudo_name').in('id', memIds)
          : { data: [] };
        const memMap: Record<string, string> = Object.fromEntries((mems || []).map(m => [m.id, m.pseudo_name]));

        // Build in-topic post map for resolving parent quotes
        const postById: Record<string, { content: string; pseudo_name: string }> = {};
        (rawPosts || []).forEach((p: any) => {
          postById[p.id] = { content: p.content, pseudo_name: memMap[p.membership_id] || 'Anonymous' };
        });

        // Fetch any parent posts not already in this topic
        const missingParentIds = [...new Set(
          (rawPosts || [])
            .filter((p: any) => p.parent_post_id && !postById[p.parent_post_id])
            .map((p: any) => p.parent_post_id)
        )];
        if (missingParentIds.length) {
          const { data: extraPosts } = await supabase.from('forum_posts')
            .select('id, content, membership_id').in('id', missingParentIds);
          const extraMemIds = [...new Set((extraPosts || []).map((p: any) => p.membership_id))];
          const { data: extraMems } = extraMemIds.length
            ? await supabase.from('forum_memberships').select('id, pseudo_name').in('id', extraMemIds)
            : { data: [] };
          const extraMemMap: Record<string, string> = Object.fromEntries((extraMems || []).map(m => [m.id, m.pseudo_name]));
          (extraPosts || []).forEach((p: any) => {
            postById[p.id] = { content: p.content, pseudo_name: extraMemMap[p.membership_id] || 'Anonymous' };
          });
        }

        setViewerPosts((rawPosts || []).map((p: any) => ({
          ...p,
          pseudo_name: memMap[p.membership_id] || 'Anonymous',
          parent_post: p.parent_post_id ? (postById[p.parent_post_id] || null) : null,
        })));
      } else if (viewerContext?.type === 'group') {
        const { data: rawPosts } = await supabase.from('support_group_posts')
          .select('id, content, created_at, edited_at, is_pinned, is_flagged, blur_cleared, flag_reason, media_url, media_type, file_name, membership_id, parent_post_id')
          .eq('topic_id', topic.id).is('deleted_at', null)
          .order('is_pinned', { ascending: false }).order('created_at', { ascending: true });

        const memIds = [...new Set((rawPosts || []).map((p: any) => p.membership_id))];
        const { data: sgMems } = memIds.length
          ? await supabase.from('support_group_memberships').select('id, forum_membership_id').in('id', memIds)
          : { data: [] };
        const fmIds = [...new Set((sgMems || []).map((m: any) => m.forum_membership_id).filter(Boolean))];
        const { data: fmData } = fmIds.length
          ? await supabase.from('forum_memberships').select('id, pseudo_name').in('id', fmIds)
          : { data: [] };
        const fmMap: Record<string, string> = Object.fromEntries((fmData || []).map(m => [m.id, m.pseudo_name]));
        const sgMemToFm: Record<string, string> = Object.fromEntries((sgMems || []).map((m: any) => [m.id, m.forum_membership_id]));

        const getPseudo = (membershipId: string) => fmMap[sgMemToFm[membershipId]] || 'Anonymous';

        // Build in-topic post map for resolving parent quotes
        const postById: Record<string, { content: string; pseudo_name: string }> = {};
        (rawPosts || []).forEach((p: any) => {
          postById[p.id] = { content: p.content, pseudo_name: getPseudo(p.membership_id) };
        });

        // Fetch missing parent posts
        const missingParentIds = [...new Set(
          (rawPosts || [])
            .filter((p: any) => p.parent_post_id && !postById[p.parent_post_id])
            .map((p: any) => p.parent_post_id)
        )];
        if (missingParentIds.length) {
          const { data: extraPosts } = await supabase.from('support_group_posts')
            .select('id, content, membership_id').in('id', missingParentIds);
          const extraMemIds = [...new Set((extraPosts || []).map((p: any) => p.membership_id))];
          const { data: extraSgMems } = extraMemIds.length
            ? await supabase.from('support_group_memberships').select('id, forum_membership_id').in('id', extraMemIds)
            : { data: [] };
          const extraFmIds = [...new Set((extraSgMems || []).map((m: any) => m.forum_membership_id).filter(Boolean))];
          const { data: extraFmData } = extraFmIds.length
            ? await supabase.from('forum_memberships').select('id, pseudo_name').in('id', extraFmIds)
            : { data: [] };
          const extraFmMap: Record<string, string> = Object.fromEntries((extraFmData || []).map(m => [m.id, m.pseudo_name]));
          const extraSgMemToFm: Record<string, string> = Object.fromEntries((extraSgMems || []).map((m: any) => [m.id, m.forum_membership_id]));
          (extraPosts || []).forEach((p: any) => {
            postById[p.id] = { content: p.content, pseudo_name: extraFmMap[extraSgMemToFm[p.membership_id]] || 'Anonymous' };
          });
        }

        setViewerPosts((rawPosts || []).map((p: any) => ({
          ...p,
          pseudo_name: getPseudo(p.membership_id),
          parent_post: p.parent_post_id ? (postById[p.parent_post_id] || null) : null,
        })));
      }
    } finally { setViewerLoadingPosts(false); }
  };

  // ── Moderation actions ────────────────────────────────────────────────────

  const handleClearBlur = async (post: FlaggedPost) => {
    const table = post.source === 'forum' ? 'forum_posts' : 'support_group_posts';
    const { error } = await supabase.from(table).update({ blur_cleared: true, blur_cleared_at: new Date().toISOString() }).eq('id', post.id);
    if (error) { toast.error('Failed to clear blur'); return; }
    toast.success('Blur removed — content now visible to users');
    fetchFlaggedPosts();
  };

  const handleRestoreBlur = async (post: FlaggedPost) => {
    const table = post.source === 'forum' ? 'forum_posts' : 'support_group_posts';
    await supabase.from(table).update({ blur_cleared: false, blur_cleared_at: null }).eq('id', post.id);
    toast.success('Blur restored');
    fetchFlaggedPosts();
  };

  const handleToggleBlock = async (member: MemberRow) => {
    const table = member.source === 'forum' ? 'forum_memberships' : 'support_group_memberships';
    const willBlock = !member.is_posting_blocked;
    let reason: string | null = null;
    if (willBlock) {
      reason = window.prompt('Reason for blocking (optional):');
      if (reason === null) return;
    }
    const update: any = { is_posting_blocked: willBlock };
    if (willBlock) { update.posting_blocked_at = new Date().toISOString(); if (reason) update.posting_blocked_reason = reason; }
    else { update.posting_blocked_at = null; if (table === 'forum_memberships') update.posting_blocked_reason = null; }
    const { error } = await supabase.from(table).update(update).eq('id', member.id);
    if (error) { toast.error('Failed to update'); return; }
    toast.success(willBlock ? 'User blocked from posting' : 'User unblocked');
    fetchAllMembers();
  };

  // ── Forum CRUD ────────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingForum) {
        await supabase.from('general_forums').update(formData).eq('id', editingForum.id);
        toast.success('Forum updated');
      } else {
        await supabase.from('general_forums').insert([formData]);
        toast.success('Forum created');
      }
      setShowCreateModal(false); setEditingForum(null);
      setFormData({ name: '', slug: '', description: '', mission_statement: '', icon: '', color: '#3B82F6', is_active: true });
      fetchForums();
    } catch (err: any) { toast.error(err.message || 'Failed to save forum'); }
  };

  const handleEdit = (forum: Forum) => {
    setEditingForum(forum);
    setFormData({ name: forum.name, slug: forum.slug, description: forum.description, mission_statement: forum.mission_statement, icon: forum.icon, color: forum.color, is_active: forum.is_active });
    setShowCreateModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this forum and all its data?')) return;
    await supabase.from('general_forums').delete().eq('id', id);
    toast.success('Forum deleted');
    fetchForums();
  };

  const handleRequestAction = async (requestId: string, status: 'approved' | 'rejected') => {
    await supabase.from('forum_requests').update({ status, reviewed_at: new Date().toISOString() }).eq('id', requestId);
    toast.success(`Request ${status}`);
    fetchRequests();
  };

  // ── Computed ──────────────────────────────────────────────────────────────

  const flagReasonLabel = (reason: string) => {
    if (reason === 'url') return { text: 'Link detected', color: 'bg-orange-100 text-orange-700' };
    if (reason === 'profanity') return { text: 'Profanity', color: 'bg-red-100 text-red-700' };
    if (reason === 'url_profanity') return { text: 'Link + Profanity', color: 'bg-red-100 text-red-700' };
    return { text: 'Flagged', color: 'bg-gray-100 text-gray-700' };
  };

  const hasActiveFlagFilters = flagReasonFilter !== 'all' || flagSourceFilter !== 'all' || flagTopicFilter || flagPseudoFilter || flagDateFrom || flagDateTo;

  const clearFlagFilters = () => {
    setFlagReasonFilter('all'); setFlagSourceFilter('all');
    setFlagTopicFilter(''); setFlagPseudoFilter('');
    setFlagDateFrom(''); setFlagDateTo('');
  };

  const visibleFlagged = useMemo(() => {
    return flaggedPosts.filter(p => {
      if (flaggedFilter === 'uncleared' && p.blur_cleared) return false;
      if (flaggedFilter === 'cleared' && !p.blur_cleared) return false;
      if (flagReasonFilter !== 'all' && p.flag_reason !== flagReasonFilter) return false;
      if (flagSourceFilter !== 'all' && p.source !== flagSourceFilter) return false;
      if (flagTopicFilter && !(p.topic_title || '').toLowerCase().includes(flagTopicFilter.toLowerCase())) return false;
      if (flagPseudoFilter && !p.pseudo_name.toLowerCase().includes(flagPseudoFilter.toLowerCase())) return false;
      if (flagDateFrom) {
        const from = startOfDay(parseISO(flagDateFrom));
        if (new Date(p.created_at) < from) return false;
      }
      if (flagDateTo) {
        const to = endOfDay(parseISO(flagDateTo));
        if (new Date(p.created_at) > to) return false;
      }
      return true;
    });
  }, [flaggedPosts, flaggedFilter, flagReasonFilter, flagSourceFilter, flagTopicFilter, flagPseudoFilter, flagDateFrom, flagDateTo]);

  const filteredMembers = allMembers.filter(m =>
    m.pseudo_name.toLowerCase().includes(memberSearch.toLowerCase()) ||
    (m.forum_name || m.group_name || '').toLowerCase().includes(memberSearch.toLowerCase())
  );

  const filteredForums = useMemo(() =>
    forums.filter(f =>
      !forumViewerSearch ||
      f.name.toLowerCase().includes(forumViewerSearch.toLowerCase()) ||
      (f.description || '').toLowerCase().includes(forumViewerSearch.toLowerCase())
    ), [forums, forumViewerSearch]);

  const unclearedCount = flaggedPosts.filter(p => !p.blur_cleared).length;
  const blockedCount = allMembers.filter(m => m.is_posting_blocked).length;

  const tabs: { key: Tab; label: string; badge?: number }[] = [
    { key: 'forums', label: 'Forums & Support Groups' },
    { key: 'flagged', label: 'Flagged Content', badge: unclearedCount },
    { key: 'blocking', label: 'User Blocking', badge: blockedCount },
  ];

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600" />
    </div>
  );

  // ═══════════════════════════ RENDER ══════════════════════════════════════════

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Forum Management</h1>
            <p className="text-gray-600 mt-2">Manage forums, view chats, moderate content, and control user access</p>
          </div>
          {activeTab === 'forums' && (
            <button onClick={() => { setEditingForum(null); setFormData({ name: '', slug: '', description: '', mission_statement: '', icon: '', color: '#3B82F6', is_active: true }); setShowCreateModal(true); }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              <Plus className="w-5 h-5" /> Create Forum
            </button>
          )}
        </div>

        {/* Tab bar */}
        <div className="mb-6 bg-white rounded-lg shadow-sm p-1 inline-flex flex-wrap gap-1">
          {tabs.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`relative px-4 py-2 rounded-md font-medium text-sm transition-colors ${activeTab === tab.key ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}>
              {tab.label}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className={`absolute -top-1 -right-1 text-white text-[10px] rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 font-bold ${tab.key === 'flagged' ? 'bg-orange-500' : 'bg-red-500'}`}>
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Forums & Support Groups ── */}
        {activeTab === 'forums' && (
          <>
            {requests.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm mb-8 p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Pending Forum Requests</h2>
                <div className="space-y-4">
                  {requests.map(request => (
                    <div key={request.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">{request.forum_name}</h3>
                          <p className="text-sm text-gray-600 mt-1">{request.description}</p>
                          <p className="text-sm text-gray-500 mt-2">Requested by: {request.profiles?.full_name}</p>
                          {request.reason && <p className="text-sm text-gray-600 mt-2">Reason: {request.reason}</p>}
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button onClick={() => handleRequestAction(request.id, 'approved')} className="p-2 text-green-600 hover:bg-green-50 rounded-lg" title="Approve"><CheckCircle className="w-5 h-5" /></button>
                          <button onClick={() => handleRequestAction(request.id, 'rejected')} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Reject"><XCircle className="w-5 h-5" /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-lg shadow-sm">
              <div className="p-6 border-b border-gray-200 flex items-center justify-between gap-4 flex-wrap">
                <h2 className="text-xl font-bold text-gray-900">All Forums</h2>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={forumViewerSearch}
                    onChange={e => setForumViewerSearch(e.target.value)}
                    placeholder="Search forums…"
                    className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
                  />
                  {forumViewerSearch && (
                    <button onClick={() => setForumViewerSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="p-6 space-y-6">
                {filteredForums.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <Search className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                    <p className="text-sm">No forums match your search</p>
                  </div>
                ) : filteredForums.map(forum => (
                  <div key={forum.id} className="border border-gray-200 rounded-xl overflow-hidden">
                    {/* Forum card header */}
                    <div className="p-5 bg-white">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl">{forum.icon}</span>
                          <div>
                            <h3 className="font-semibold text-gray-900">{forum.name}</h3>
                            <span className="text-xs text-gray-500">{forum.slug}</span>
                          </div>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${forum.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {forum.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{forum.description}</p>
                      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                        <Users className="w-4 h-4" /><span>{forum.member_count} members</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => openViewer({ type: 'forum', id: forum.id, name: forum.name })}
                          className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
                          <MessageSquare className="w-4 h-4" /> View Forum Chats
                        </button>
                        <button onClick={() => handleEdit(forum)} className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 text-sm">
                          <Edit className="w-4 h-4" /> Edit
                        </button>
                        <button onClick={() => handleDelete(forum.id)} className="flex items-center gap-2 px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 text-sm">
                          <Trash2 className="w-4 h-4" /> Delete
                        </button>
                        <button
                          onClick={async () => {
                            const nowExpanded = new Set(expandedForums);
                            if (nowExpanded.has(forum.id)) { nowExpanded.delete(forum.id); }
                            else { nowExpanded.add(forum.id); await fetchSupportGroupsForForum(forum.id); }
                            setExpandedForums(nowExpanded);
                          }}
                          className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm">
                          {expandedForums.has(forum.id) ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          Support Groups
                        </button>
                      </div>
                    </div>

                    {/* Support groups list (expanded) */}
                    {expandedForums.has(forum.id) && (
                      <div className="border-t border-gray-100 bg-gray-50 p-4">
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-2">
                            <Users className="w-3.5 h-3.5" /> Support Groups in this forum
                          </h4>
                          <div className="relative">
                            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
                            <input
                              type="text"
                              value={sgViewerSearch[forum.id] || ''}
                              onChange={e => setSgViewerSearch(prev => ({ ...prev, [forum.id]: e.target.value }))}
                              placeholder="Search groups…"
                              className="pl-7 pr-3 py-1 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-40 bg-white"
                            />
                          </div>
                        </div>
                        {!supportGroupsByForum[forum.id] ? (
                          <div className="flex justify-center py-4"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>
                        ) : (() => {
                          const sgSearch = (sgViewerSearch[forum.id] || '').toLowerCase();
                          const filtered = supportGroupsByForum[forum.id].filter(sg =>
                            !sgSearch || sg.name.toLowerCase().includes(sgSearch) || (sg.targeted_condition || '').toLowerCase().includes(sgSearch)
                          );
                          return filtered.length === 0 ? (
                            <p className="text-sm text-gray-400 text-center py-3">
                              {sgSearch ? 'No groups match your search' : 'No support groups yet'}
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              {filtered.map(sg => (
                                <div key={sg.id} className="bg-white border border-gray-200 rounded-lg p-3">
                                  <div className="flex items-start justify-between gap-2 mb-2">
                                    <div className="flex-1 min-w-0">
                                      <p className="font-semibold text-sm text-gray-900 truncate">{sg.name}</p>
                                      <p className="text-xs text-gray-500 truncate">{sg.targeted_condition}</p>
                                      <p className="text-xs text-gray-400 mt-0.5">{sg.member_count} members</p>
                                    </div>
                                  </div>
                                  <button onClick={() => openViewer({ type: 'group', id: sg.id, name: sg.name })}
                                    className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-medium">
                                    <MessageSquare className="w-3.5 h-3.5" /> View Group Chats
                                  </button>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ── Flagged Content ── */}
        {activeTab === 'flagged' && (
          <div className="bg-white rounded-lg shadow-sm">
            {/* Header row */}
            <div className="p-6 border-b border-gray-200 flex items-start justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-orange-500" /> Flagged Content
                </h2>
                <p className="text-sm text-gray-600 mt-1">Posts hidden due to URLs or profanity. Review and clear blur to make visible.</p>
              </div>
              <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                {(['uncleared', 'all', 'cleared'] as const).map(f => (
                  <button key={f} onClick={() => setFlaggedFilter(f)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${flaggedFilter === f ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
                    {f === 'uncleared' ? `Hidden (${flaggedPosts.filter(p => !p.blur_cleared).length})` : f === 'cleared' ? `Cleared (${flaggedPosts.filter(p => p.blur_cleared).length})` : `All (${flaggedPosts.length})`}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter row */}
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  <Filter className="w-3.5 h-3.5" /> Filter
                </div>

                {/* Flag reason */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Reason</label>
                  <select value={flagReasonFilter} onChange={e => setFlagReasonFilter(e.target.value as any)}
                    className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                    <option value="all">All reasons</option>
                    <option value="url">Link detected</option>
                    <option value="profanity">Profanity</option>
                    <option value="url_profanity">Link + Profanity</option>
                  </select>
                </div>

                {/* Source */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Source</label>
                  <select value={flagSourceFilter} onChange={e => setFlagSourceFilter(e.target.value as any)}
                    className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                    <option value="all">Forum & Group</option>
                    <option value="forum">Forum only</option>
                    <option value="group">Support Group only</option>
                  </select>
                </div>

                {/* Topic */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Topic</label>
                  <div className="relative">
                    <input type="text" value={flagTopicFilter} onChange={e => setFlagTopicFilter(e.target.value)}
                      placeholder="Topic title…"
                      className="pl-3 pr-7 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 w-40 bg-white" />
                    {flagTopicFilter && (
                      <button onClick={() => setFlagTopicFilter('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Pseudo name */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Pseudo Name</label>
                  <div className="relative">
                    <input type="text" value={flagPseudoFilter} onChange={e => setFlagPseudoFilter(e.target.value)}
                      placeholder="Search name…"
                      className="pl-3 pr-7 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 w-36 bg-white" />
                    {flagPseudoFilter && (
                      <button onClick={() => setFlagPseudoFilter('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Date from */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Date from</label>
                  <input type="date" value={flagDateFrom} onChange={e => setFlagDateFrom(e.target.value)}
                    className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
                </div>

                {/* Date to */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Date to</label>
                  <input type="date" value={flagDateTo} onChange={e => setFlagDateTo(e.target.value)}
                    className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
                </div>

                {hasActiveFlagFilters && (
                  <button onClick={clearFlagFilters}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-200 text-gray-600 rounded-lg hover:bg-gray-300 text-xs font-medium self-end">
                    <X className="w-3 h-3" /> Clear filters
                  </button>
                )}

                <p className="text-xs text-gray-400 self-end ml-auto">{visibleFlagged.length} result{visibleFlagged.length !== 1 ? 's' : ''}</p>
              </div>
            </div>

            <div className="p-6">
              {visibleFlagged.length === 0 ? (
                <div className="text-center py-12">
                  <EyeOff className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">{flaggedFilter === 'uncleared' ? 'No hidden content pending review' : 'No flagged posts found'}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleFlagged.map(post => {
                    const { text: reasonText, color: reasonColor } = flagReasonLabel(post.flag_reason);
                    return (
                      <div key={`${post.source}-${post.id}`} className={`border rounded-lg p-5 ${post.blur_cleared ? 'border-green-200 bg-green-50' : 'border-orange-200 bg-orange-50'}`}>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center flex-wrap gap-2 mb-2">
                              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${reasonColor}`}>{reasonText}</span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${post.source === 'forum' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                                {post.source === 'forum' ? 'Forum' : 'Support Group'}
                              </span>
                              {post.topic_title && <span className="text-xs text-gray-500 truncate max-w-48">{post.topic_title}</span>}
                              <span className="text-xs text-gray-500">by {post.pseudo_name}</span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${post.blur_cleared ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                                {post.blur_cleared ? 'Visible to users' : 'Blurred to users'}
                              </span>
                            </div>
                            <div className="bg-white border border-gray-200 rounded-lg p-3 text-sm text-gray-900 break-words font-mono">
                              {post.content}
                            </div>
                            <p className="text-xs text-gray-400 mt-2">{format(new Date(post.created_at), 'MMM d, yyyy HH:mm')}</p>
                          </div>
                          <div className="flex flex-col gap-2 shrink-0">
                            {post.blur_cleared ? (
                              <button onClick={() => handleRestoreBlur(post)} className="flex items-center gap-1.5 px-3 py-2 bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 text-sm font-medium whitespace-nowrap">
                                <EyeOff className="w-4 h-4" /> Re-blur
                              </button>
                            ) : (
                              <button onClick={() => handleClearBlur(post)} className="flex items-center gap-1.5 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium whitespace-nowrap">
                                <Eye className="w-4 h-4" /> Clear Blur
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── User Blocking ── */}
        {activeTab === 'blocking' && (
          <div className="bg-white rounded-lg shadow-sm">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Ban className="w-5 h-5 text-red-500" /> User Posting Control
              </h2>
              <p className="text-sm text-gray-600 mt-1">Block or unblock any member from posting in forums or support groups.</p>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <input type="text" value={memberSearch} onChange={e => setMemberSearch(e.target.value)}
                  placeholder="Search by pseudo name or forum/group name…"
                  className="w-full max-w-md px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              {filteredMembers.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">{memberSearch ? 'No members match your search' : 'No members loaded — ensure active memberships exist'}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                        <th className="pb-3 pr-4">Pseudo Name</th>
                        <th className="pb-3 pr-4">Forum / Group</th>
                        <th className="pb-3 pr-4">Type</th>
                        <th className="pb-3 pr-4">Status</th>
                        <th className="pb-3 pr-4">Blocked Since</th>
                        <th className="pb-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {filteredMembers.map((member, idx) => (
                        <tr key={`${member.source}-${member.id}-${idx}`} className={`hover:bg-gray-50 transition-colors ${member.is_posting_blocked ? 'bg-red-50' : ''}`}>
                          <td className="py-3 pr-4 font-medium text-gray-900">{member.pseudo_name}</td>
                          <td className="py-3 pr-4 text-gray-600 text-xs">{member.forum_name || member.group_name || '—'}</td>
                          <td className="py-3 pr-4">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${member.source === 'forum' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                              {member.source === 'forum' ? 'Forum' : 'Support Group'}
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            <span className={`flex items-center gap-1.5 w-fit px-2 py-0.5 rounded-full text-xs font-medium ${member.is_posting_blocked ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                              {member.is_posting_blocked ? <><ShieldOff className="w-3 h-3" />Blocked</> : <><Shield className="w-3 h-3" />Active</>}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-gray-400 text-xs">
                            {member.is_posting_blocked && member.posting_blocked_at
                              ? format(new Date(member.posting_blocked_at), 'MMM d, yyyy') : '—'}
                          </td>
                          <td className="py-3">
                            <button onClick={() => handleToggleBlock(member)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${member.is_posting_blocked ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-700 hover:bg-red-200'}`}>
                              {member.is_posting_blocked ? <><Shield className="w-3.5 h-3.5" />Unblock</> : <><Ban className="w-3.5 h-3.5" />Block</>}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Admin Chat Viewer Modal ──────────────────────────────────────────── */}
      {viewerContext && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-blue-700 text-white shrink-0">
              <div className="flex items-center gap-3">
                {viewerSelectedTopic && (
                  <button onClick={() => { setViewerSelectedTopic(null); setViewerPosts([]); }}
                    className="p-1.5 hover:bg-blue-600 rounded-full">
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                )}
                <div>
                  <p className="text-xs text-blue-200 uppercase tracking-wide">{viewerContext.type === 'forum' ? 'Forum' : 'Support Group'} — Admin View (Read Only)</p>
                  <h3 className="font-bold text-lg leading-tight">{viewerContext.name}{viewerSelectedTopic ? ` › ${viewerSelectedTopic.title}` : ''}</h3>
                </div>
              </div>
              <button onClick={() => { setViewerContext(null); setViewerSelectedTopic(null); setViewerTopics([]); setViewerPosts([]); }}
                className="p-2 hover:bg-blue-600 rounded-full transition-colors">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-1 min-h-0">
              {/* Topics sidebar */}
              <div className={`${viewerSelectedTopic ? 'hidden md:flex' : 'flex'} w-72 shrink-0 flex-col border-r border-gray-100 bg-gray-50`}>
                <div className="p-3 border-b border-gray-100">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{viewerTopics.length} Topics</p>
                </div>
                <div className="flex-1 overflow-y-auto">
                  {viewerLoadingTopics ? (
                    <div className="flex justify-center py-8"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>
                  ) : viewerTopics.length === 0 ? (
                    <div className="p-6 text-center text-gray-400 text-sm">No topics found</div>
                  ) : viewerTopics.map(topic => (
                    <button key={topic.id} onClick={() => selectViewerTopic(topic)}
                      className={`w-full text-left p-4 border-b border-gray-100 hover:bg-white transition-colors ${viewerSelectedTopic?.id === topic.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <Hash className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <p className="font-semibold text-gray-900 text-sm line-clamp-1">{topic.title}</p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500 pl-5">
                        <span>{topic.creator_pseudo}</span>
                        <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3" />{topic.post_count}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat area */}
              <div className="flex-1 flex flex-col min-w-0">
                {!viewerSelectedTopic ? (
                  <div className="flex-1 flex items-center justify-center bg-gray-50">
                    <div className="text-center px-4">
                      <MessageSquare className="w-14 h-14 mx-auto mb-4 text-gray-200" />
                      <p className="text-gray-500 text-sm">Select a topic to view messages</p>
                    </div>
                  </div>
                ) : viewerLoadingPosts ? (
                  <div className="flex-1 flex items-center justify-center bg-gray-50">
                    <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto bg-gray-50 p-4">
                    <div className="max-w-3xl mx-auto space-y-2">
                      {viewerPosts.length === 0 ? (
                        <div className="text-center py-12 text-gray-400">
                          <MessageSquare className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                          <p className="text-sm">No messages in this topic</p>
                        </div>
                      ) : viewerPosts.map((post, i) => {
                        const showDate = i === 0 || format(new Date(post.created_at), 'yyyy-MM-dd') !== format(new Date(viewerPosts[i - 1].created_at), 'yyyy-MM-dd');
                        return (
                          <React.Fragment key={post.id}>
                            {showDate && (
                              <div className="flex justify-center my-3">
                                <span className="bg-white px-3 py-1 rounded-full text-xs text-gray-500 shadow-sm border border-gray-100">
                                  {isToday(new Date(post.created_at)) ? 'Today' : isYesterday(new Date(post.created_at)) ? 'Yesterday' : format(new Date(post.created_at), 'MMMM d, yyyy')}
                                </span>
                              </div>
                            )}
                            <div className="flex justify-start">
                              <div className="max-w-[78%]">
                                <p className="text-xs text-gray-500 mb-0.5 ml-1 flex items-center gap-2">
                                  {post.pseudo_name}
                                  {post.is_flagged && (
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${post.blur_cleared ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                      {post.blur_cleared ? 'blur cleared' : 'blurred'}
                                    </span>
                                  )}
                                  {post.is_pinned && <span className="px-1.5 py-0.5 rounded text-[10px] bg-yellow-100 text-yellow-700">pinned</span>}
                                </p>
                                <div className={`rounded-2xl rounded-tl-none shadow-sm bg-white text-gray-900 px-3 py-2 ${post.is_flagged && !post.blur_cleared ? 'border-2 border-orange-300' : ''}`}>
                                  {post.media_url && (
                                    <div className="mb-2">
                                      {post.media_type === 'image'
                                        ? <img src={post.media_url} alt={post.file_name} className="rounded-xl max-h-48 object-cover" />
                                        : <a href={post.media_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-2 bg-gray-100 rounded-lg text-xs text-blue-600 hover:underline"><ExternalLink className="w-4 h-4" />{post.file_name}</a>
                                      }
                                    </div>
                                  )}
                                  {post.parent_post && (
                                    <div className="mb-2 pl-2 border-l-2 border-blue-400 bg-blue-50 rounded-r-lg py-1 pr-2">
                                      <p className="text-[10px] font-semibold text-blue-600 mb-0.5">{post.parent_post.pseudo_name}</p>
                                      <p className="text-xs text-gray-500 line-clamp-2 break-words">{post.parent_post.content}</p>
                                    </div>
                                  )}
                                  {post.content && (
                                    <p className="text-sm break-words whitespace-pre-wrap leading-relaxed">{post.content}</p>
                                  )}
                                  <div className="flex items-center justify-end gap-1 mt-1 text-xs text-gray-400">
                                    {post.edited_at && <span className="italic">edited</span>}
                                    <span>{msgTime(post.created_at)}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </React.Fragment>
                        );
                      })}
                      <div ref={viewerEndRef} />
                    </div>
                  </div>
                )}
                {/* Read-only notice */}
                <div className="bg-amber-50 border-t border-amber-200 px-4 py-2.5 text-xs text-amber-800 font-medium text-center shrink-0">
                  Admin read-only view — posting is disabled in this panel
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Forum Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">{editingForum ? 'Edit Forum' : 'Create New Forum'}</h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Forum Name</label>
                <input type="text" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Slug</label>
                <input type="text" required value={formData.slug} onChange={e => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea required rows={3} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Mission Statement</label>
                <textarea required rows={3} value={formData.mission_statement} onChange={e => setFormData({ ...formData, mission_statement: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Icon (Emoji)</label>
                  <input type="text" required value={formData.icon} onChange={e => setFormData({ ...formData, icon: e.target.value })} placeholder="e.g., 🏥" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
                  <input type="color" value={formData.color} onChange={e => setFormData({ ...formData, color: e.target.value })} className="w-full h-10 border border-gray-300 rounded-lg" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="is_active" checked={formData.is_active} onChange={e => setFormData({ ...formData, is_active: e.target.checked })} className="w-4 h-4 text-blue-600" />
                <label htmlFor="is_active" className="text-sm font-medium text-gray-700">Forum is active</label>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => { setShowCreateModal(false); setEditingForum(null); }} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{editingForum ? 'Update Forum' : 'Create Forum'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
