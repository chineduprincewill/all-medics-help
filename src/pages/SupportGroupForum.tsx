import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { toast } from 'sonner';
import { Users, Plus, MessageSquare, ArrowRight, Search, ShieldAlert, LogOut, X } from 'lucide-react';

interface Forum {
  id: string;
  name: string;
  slug: string;
  description: string;
  mission_statement: string;
  icon: string;
  color: string;
  member_count: number;
}

interface ForumMembership {
  id: string;
  forum_id: string;
  pseudo_name: string;
  joined_at: string;
  general_forums: Forum;
}

interface SupportGroup {
  id: string;
  name: string;
  group_type: string;
  targeted_condition: string;
  member_count: number;
  max_size: number;
}

export default function SupportGroupForum() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [forums, setForums] = useState<Forum[]>([]);
  const [myMemberships, setMyMemberships] = useState<ForumMembership[]>([]);
  const [mySupportGroups, setMySupportGroups] = useState<SupportGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [selectedForumId, setSelectedForumId] = useState<string | null>(null);
  const [requestForm, setRequestForm] = useState({
    forum_name: '',
    description: '',
    reason: ''
  });
  const [pseudoName, setPseudoName] = useState('');
  const [leaveForumId, setLeaveForumId] = useState<string | null>(null);
  const [leavingForum, setLeavingForum] = useState(false);

  useEffect(() => {
    checkVerificationAndFetch();
  }, [user]);

  const checkVerificationAndFetch = async () => {
    if (!user?.id) {
      navigate('/login');
      return;
    }

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('verification_status, role')
        .eq('id', user.id)
        .single();

      const verified = profile?.verification_status === 'verified';
      setIsVerified(verified);

      await Promise.all([
        fetchForums(),
        fetchMyMemberships(),
        fetchMySupportGroups(),
      ]);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchForums = async () => {
    const { data } = await supabase
      .from('general_forums')
      .select('*')
      .eq('is_active', true)
      .order('name');

    if (data) setForums(data);
  };

  const fetchMyMemberships = async () => {
    if (!user?.id) return;

    const { data } = await supabase
      .from('forum_memberships')
      .select('*, general_forums(*)')
      .eq('user_id', user.id)
      .eq('is_active', true);

    if (data) setMyMemberships(data);
  };

  const fetchMySupportGroups = async () => {
    if (!user?.id) return;

    const { data } = await supabase
      .from('support_group_memberships')
      .select(`
        support_groups (
          id,
          name,
          group_type,
          targeted_condition,
          member_count,
          max_size
        )
      `)
      .eq('user_id', user.id)
      .eq('status', 'active');

    if (data) {
      const groups = data
        .map(item => item.support_groups)
        .filter(Boolean);
      setMySupportGroups(groups as SupportGroup[]);
    }
  };

  const handleJoinForum = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!pseudoName.trim()) {
      toast.error('Pseudo name is required');
      return;
    }

    if (!selectedForumId || !user?.id) return;

    try {
      const { error } = await supabase.rpc('join_forum', {
        p_forum_id: selectedForumId,
        p_user_id: user.id,
        p_pseudo_name: pseudoName.trim(),
      });

      if (error) throw error;

      toast.success('Successfully joined the forum!');
      setShowJoinModal(false);
      setPseudoName('');
      const joinedId = selectedForumId;
      setSelectedForumId(null);
      await checkVerificationAndFetch();
      navigate(`/support-forum/forum/${joinedId}`);
    } catch (error: any) {
      console.error('Error joining forum:', error);
      toast.error('Failed to join forum');
    }
  };

  const openJoinModal = (forumId: string) => {
    setSelectedForumId(forumId);
    setShowJoinModal(true);
  };

  const handleRequestForum = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!requestForm.forum_name.trim() || !requestForm.description.trim()) {
      toast.error('Forum name and description are required');
      return;
    }

    try {
      const { error } = await supabase
        .from('forum_requests')
        .insert([{
          user_id: user?.id,
          forum_name: requestForm.forum_name.trim(),
          description: requestForm.description.trim(),
          reason: requestForm.reason.trim() || null
        }]);

      if (error) throw error;
      toast.success('Forum request submitted successfully');
      setShowRequestModal(false);
      setRequestForm({ forum_name: '', description: '', reason: '' });
    } catch (error: any) {
      console.error('Error submitting request:', error);
      toast.error('Failed to submit request');
    }
  };

  const handleLeaveForum = async () => {
    if (!leaveForumId || !user?.id) return;
    setLeavingForum(true);
    try {
      const { error } = await supabase
        .from('forum_memberships')
        .update({ is_active: false })
        .eq('forum_id', leaveForumId)
        .eq('user_id', user.id);
      if (error) throw error;
      toast.success('You have left the forum');
      setLeaveForumId(null);
      await checkVerificationAndFetch();
    } catch {
      toast.error('Failed to leave forum');
    } finally {
      setLeavingForum(false);
    }
  };

  const filteredForums = forums.filter(forum =>
    forum.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    forum.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Support Group Forum</h1>
          <p className="text-gray-600 mt-2">Connect with others facing similar health challenges or working in similar healthcare fields</p>
        </div>

        {!isVerified && (
          <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-8 rounded-lg">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-blue-800 text-sm">
                  Complete your verification to unlock full platform features.{' '}
                  <button onClick={() => navigate('/account')} className="font-semibold underline hover:text-blue-900">
                    Verify now
                  </button>
                </p>
              </div>
            </div>
          </div>
        )}

        {myMemberships.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">My Forums</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myMemberships.map((membership) => (
                <div key={membership.id} className="relative group">
                <button
                  onClick={() => navigate(`/support-forum/forum/${membership.forum_id}`)}
                  className="w-full p-4 border-2 border-blue-200 rounded-lg hover:border-blue-400 hover:shadow-md transition-all text-left"
                  style={{ borderColor: membership.general_forums.color + '40' }}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">{membership.general_forums.icon}</span>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{membership.general_forums.name}</h3>
                      <p className="text-xs text-gray-500">as {membership.pseudo_name}</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400" />
                  </div>
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setLeaveForumId(membership.forum_id); }}
                  className="absolute top-2 right-10 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 bg-red-50 hover:bg-red-100 rounded-full text-red-500"
                  title="Leave forum"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {mySupportGroups.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">My Support Groups</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mySupportGroups.map((group) => (
                <button
                  key={group.id}
                  onClick={() => navigate(`/support-forum/group/${group.id}`)}
                  className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-all text-left"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-gray-900">{group.name}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      group.group_type === 'professional_led'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {group.group_type === 'professional_led' ? 'Professional' : 'Peer'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{group.targeted_condition}</p>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Users className="w-4 h-4" />
                    <span>{group.member_count}/{group.max_size} members</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-900">Available Forums</h2>
            <button
              onClick={() => setShowRequestModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              Request Forum
            </button>
          </div>

          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search forums..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredForums.map((forum) => {
              const isMember = myMemberships.some(m => m.forum_id === forum.id);

              return (
                <div
                  key={forum.id}
                  className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow"
                >
                  <div className="flex items-start gap-3 mb-4">
                    <span className="text-4xl">{forum.icon}</span>
                    <div className="flex-1">
                      <h3 className="font-bold text-gray-900 text-lg">{forum.name}</h3>
                      <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                        <Users className="w-4 h-4" />
                        <span>{forum.member_count} members</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">{forum.description}</p>
                  <p className="text-sm text-gray-700 italic mb-4 border-l-4 pl-3" style={{ borderColor: forum.color }}>
                    {forum.mission_statement}
                  </p>
                  <button
                    onClick={() => {
                      if (isMember) {
                        navigate(`/support-forum/forum/${forum.id}`);
                      } else {
                        openJoinModal(forum.id);
                      }
                    }}
                    className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                      isMember
                        ? 'bg-green-50 text-green-700 hover:bg-green-100'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4" />
                    {isMember ? 'View Forum' : 'Join Forum'}
                  </button>
                </div>
              );
            })}
          </div>

          {filteredForums.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No forums found matching your search.</p>
            </div>
          )}
        </div>
      </div>

      {showRequestModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-lg w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Request a New Forum</h2>
            <form onSubmit={handleRequestForum}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Forum Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={requestForm.forum_name}
                    onChange={(e) => setRequestForm({ ...requestForm, forum_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Cancer Survivors Support"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={requestForm.description}
                    onChange={(e) => setRequestForm({ ...requestForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Describe the purpose of this forum..."
                    rows={4}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reason (Optional)
                  </label>
                  <textarea
                    value={requestForm.reason}
                    onChange={(e) => setRequestForm({ ...requestForm, reason: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Why do you need this forum? (optional)"
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowRequestModal(false);
                    setRequestForm({ forum_name: '', description: '', reason: '' });
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showJoinModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Join Forum</h2>
            <p className="text-gray-600 mb-6">
              To protect your privacy, you'll participate in this forum using a pseudo name instead of your real name.
            </p>
            <form onSubmit={handleJoinForum}>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Choose Your Pseudo Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={pseudoName}
                  onChange={(e) => setPseudoName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., HopefulWarrior, SunnySoul"
                  required
                />
                <p className="text-sm text-gray-500 mt-1">
                  This name will be visible to other forum members instead of your real name.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowJoinModal(false);
                    setPseudoName('');
                    setSelectedForumId(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Join Forum
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Leave Forum Confirmation */}
      {leaveForumId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">Leave Forum?</h2>
              <button onClick={() => setLeaveForumId(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-600 text-sm mb-6">
              You will lose access to this forum's topics and messages. Your previous posts will remain but you will no longer be a member.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setLeaveForumId(null)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium"
                disabled={leavingForum}
              >
                Cancel
              </button>
              <button
                onClick={handleLeaveForum}
                disabled={leavingForum}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                {leavingForum ? 'Leaving...' : 'Leave Forum'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}