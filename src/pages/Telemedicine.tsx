import React, { useState, useEffect, useRef } from 'react';
import { Video, Phone, MessageSquare, Bot, Calendar, Plus, X, Users, ShieldAlert, Search, Clock, AlertTriangle, FileText, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { VideoCallRoom } from '../components/telemedicine/VideoCallRoom';
import { AudioCallRoom } from '../components/telemedicine/AudioCallRoom';
import { ChatMessaging } from '../components/telemedicine/ChatMessaging';
import { AIChatbot } from '../components/telemedicine/AIChatbot';
import { AINoteTaker } from '../components/telemedicine/AINoteTaker';
import { useTelemedicineStore } from '../store/telemedicineStore';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

interface Person {
  id: string;
  full_name: string;
  specialization: string;
  avatar_url?: string;
}

interface UserProfile {
  role: string;
  verification_status: string;
}

interface TranscriptNote {
  id: string;
  session_id: string;
  transcript_text?: string;
  ai_summary?: string;
  ai_notes?: Record<string, unknown>;
  created_at: string;
}

function SessionDetailsModal({
  session,
  otherPartyName,
  onClose,
}: {
  session: { id: string; session_type: string; status: string; provider_id: string; patient_id: string; created_at: string; started_at?: string; ended_at?: string };
  otherPartyName: string;
  onClose: () => void;
}) {
  const [notes, setNotes] = useState<TranscriptNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('telemedicine_transcripts')
      .select('*')
      .eq('session_id', session.id)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        setNotes(data || []);
        setLoading(false);
      });
  }, [session.id]);

  const downloadNotes = () => {
    if (!notes.length) { toast.error('No notes available for this session'); return; }
    const fmtId = (id: string) => `USR-${btoa(id).slice(0, 8).toUpperCase()}`;
    const lines = [
      'TELEMEDICINE SESSION NOTES',
      `Session: ${session.session_type.toUpperCase()} — ${session.status}`,
      `With: ${otherPartyName}`,
      `Provider: ${fmtId(session.provider_id)}`,
      `Patient:  ${fmtId(session.patient_id)}`,
      `Date: ${new Date(session.created_at).toLocaleString()}`,
      session.started_at ? `Started: ${new Date(session.started_at).toLocaleString()}` : '',
      session.ended_at ? `Ended:   ${new Date(session.ended_at).toLocaleString()}` : '',
      '',
    ].filter(Boolean);
    notes.forEach((n, i) => {
      lines.push(`--- Note ${i + 1} (${new Date(n.created_at).toLocaleString()}) ---`);
      if (n.transcript_text) { lines.push('TRANSCRIPT:', n.transcript_text, ''); }
      if (n.ai_summary) { lines.push('SUMMARY:', n.ai_summary, ''); }
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `session-${session.id.slice(0, 8)}-notes.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Notes downloaded');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-xl w-full shadow-2xl flex flex-col" style={{ maxHeight: '80vh' }}>
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 capitalize">{session.session_type} Session Details</h2>
            <p className="text-sm text-gray-500 mt-0.5">With {otherPartyName} · {new Date(session.created_at).toLocaleDateString()}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : notes.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-sm font-medium text-gray-600">No session notes</p>
              <p className="text-xs text-gray-400 mt-1">Notes are captured during active sessions using the AI Note Taker</p>
            </div>
          ) : (
            <div className="space-y-4">
              {notes.map((note, i) => (
                <div key={note.id} className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Note {i + 1}</span>
                    <span className="text-xs text-gray-400">{new Date(note.created_at).toLocaleString()}</span>
                  </div>
                  <div className="p-4 space-y-3">
                    {note.ai_summary && (
                      <div>
                        <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-1">Summary</p>
                        <p className="text-sm text-gray-700 leading-relaxed">{note.ai_summary}</p>
                      </div>
                    )}
                    {note.transcript_text && (
                      <div>
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Transcript</p>
                        <div className="bg-gray-50 rounded p-3 text-xs text-gray-600 leading-relaxed max-h-40 overflow-y-auto font-mono whitespace-pre-wrap">
                          {note.transcript_text}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex-shrink-0 border-t border-gray-200 p-4">
          <button
            onClick={downloadNotes}
            disabled={!notes.length}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            Download Session Notes
          </button>
        </div>
      </div>
    </div>
  );
}

function SessionTimer({ startedAt }: { startedAt: string }) {
  const [elapsed, setElapsed] = useState(() =>
    Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)
  );
  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [startedAt]);
  const h = Math.floor(elapsed / 3600);
  const m = Math.floor((elapsed % 3600) / 60);
  const s = elapsed % 60;
  return (
    <span className="font-mono text-xs text-green-600 font-semibold">
      {h > 0 ? `${String(h).padStart(2, '0')}:` : ''}
      {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
    </span>
  );
}

export function Telemedicine() {
  const [activeView, setActiveView] = useState<'sessions' | 'chatbot'>('sessions');
  const [activeSession, setActiveSession] = useState<string | null>(null);
  const [sessionType, setSessionType] = useState<'video' | 'audio' | 'chat' | null>(null);
  const [showNewSessionModal, setShowNewSessionModal] = useState(false);
  const [detailsSession, setDetailsSession] = useState<typeof sessions[number] | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [filteredPeople, setFilteredPeople] = useState<Person[]>([]);
  const [loadingPeople, setLoadingPeople] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [selectedSessionType, setSelectedSessionType] = useState<'video' | 'audio' | 'chat'>('video');
  const [scheduledDate, setScheduledDate] = useState('');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  // Map of userId -> display name for session cards
  const [profileNames, setProfileNames] = useState<Record<string, string>>({});

  const { sessions, fetchSessions, createSession, setCurrentSession } = useTelemedicineStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    checkUserVerification();
  }, []);

  // Realtime: refresh session list when any session changes (channel name scoped per user)
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel(`session-updates-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'telemedicine_sessions' },
        () => fetchSessions())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  // Fetch profile names for sessions so we can display "With: Dr. Name"
  useEffect(() => {
    if (!sessions.length || !user?.id) return;
    const idsNeeded = new Set<string>();
    sessions.forEach(s => {
      if (s.patient_id !== user.id) idsNeeded.add(s.patient_id);
      if (s.provider_id !== user.id) idsNeeded.add(s.provider_id);
    });
    const missing = [...idsNeeded].filter(id => !profileNames[id]);
    if (!missing.length) return;

    supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', missing)
      .then(({ data }) => {
        if (data) {
          const map: Record<string, string> = {};
          data.forEach(p => { map[p.id] = p.full_name; });
          setProfileNames(prev => ({ ...prev, ...map }));
        }
      });
  }, [sessions, user?.id]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Fetch people list when modal opens
  useEffect(() => {
    if (!showNewSessionModal || !userProfile) return;
    fetchPeople();
  }, [showNewSessionModal, userProfile]);

  const openNewSessionModal = () => {
    setShowNewSessionModal(true);
    if (userProfile) fetchPeople();
  };

  // Client-side filter
  useEffect(() => {
    const q = searchQuery.toLowerCase();
    setFilteredPeople(q ? people.filter(p =>
      p.full_name?.toLowerCase().includes(q) ||
      (p.specialization || '').toLowerCase().includes(q)
    ) : people);
  }, [searchQuery, people]);

  const checkUserVerification = async () => {
    if (!user?.id) {
      navigate('/login');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role, verification_status')
        .eq('id', user.id)
        .single();

      if (error) throw error;

      setUserProfile(data);
      fetchSessions();
    } catch (error) {
      console.error('Error checking verification:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPeople = async () => {
    if (!userProfile) return;
    setLoadingPeople(true);
    try {
      const targetRole = userProfile.role === 'healthcare' ? 'customer' : 'healthcare';
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, specialization, avatar_url')
        .eq('role', targetRole)
        .eq('account_status', 'active')
        .order('full_name');
      if (error) throw error;
      setPeople(data || []);
    } catch {
      setPeople([]);
    } finally {
      setLoadingPeople(false);
    }
  };

  const handleCreateSession = async () => {
    if (!selectedPerson || !user) return;
    const isProvider = userProfile?.role === 'healthcare';
    setCreating(true);
    try {
      const session = await createSession({
        session_type: selectedSessionType,
        provider_id: isProvider ? user.id : selectedPerson.id,
        patient_id: isProvider ? selectedPerson.id : user.id,
        status: 'scheduled',
        scheduled_at: scheduledDate ? new Date(scheduledDate).toISOString() : undefined,
      });

      if (session) {
        toast.success('Session created successfully');
        resetModal();
      } else {
        toast.error('Failed to create session');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create session';
      toast.error(msg);
      console.error('createSession error:', err);
    } finally {
      setCreating(false);
    }
  };

  const resetModal = () => {
    setShowNewSessionModal(false);
    setSelectedPerson(null);
    setSearchQuery('');
    setPeople([]);
    setFilteredPeople([]);
    setScheduledDate('');
    setDropdownOpen(false);
  };

  const handleStartSession = (sessionId: string, type: 'video' | 'audio' | 'chat') => {
    setActiveSession(sessionId);
    setSessionType(type);
    const session = sessions.find(s => s.id === sessionId);
    if (session) setCurrentSession(session);
  };

  const handleEndSession = () => {
    setActiveSession(null);
    setSessionType(null);
    setCurrentSession(null);
    fetchSessions();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getOtherPartyName = (session: { patient_id: string; provider_id: string }) => {
    const otherId = session.patient_id === user?.id ? session.provider_id : session.patient_id;
    return profileNames[otherId] || 'Loading...';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Unverified healthcare providers are fully blocked — they can't create sessions
  const isProviderBlocked =
    userProfile?.role === 'healthcare' &&
    userProfile?.verification_status !== 'verified';

  if (isProviderBlocked) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShieldAlert className="w-10 h-10 text-red-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Provider Verification Required</h1>
            <p className="text-lg text-gray-600 mb-8">
              Healthcare providers must be verified before creating or hosting telemedicine sessions.
            </p>
            <button
              onClick={() => navigate('/account')}
              className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              {userProfile?.verification_status === 'pending' ? 'View Verification Status' : 'Complete Verification'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (activeSession && sessionType) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-8rem)]">
            <div className="lg:col-span-2">
              {sessionType === 'video' && (
                <VideoCallRoom sessionId={activeSession} onEndCall={handleEndSession} isProvider={userProfile?.role === 'healthcare'} />
              )}
              {sessionType === 'audio' && (
                <AudioCallRoom sessionId={activeSession} onEndCall={handleEndSession} isProvider={userProfile?.role === 'healthcare'} />
              )}
              {sessionType === 'chat' && (
                <ChatMessaging sessionId={activeSession} />
              )}
            </div>
            <div className="h-full overflow-hidden">
              <AINoteTaker sessionId={activeSession} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeView === 'chatbot') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto p-6">
          <div className="mb-6">
            <button
              onClick={() => setActiveView('sessions')}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
            >
              <X className="w-5 h-5" />
              Back to Sessions
            </button>
          </div>
          <div className="h-[calc(100vh-10rem)]">
            <AIChatbot />
          </div>
        </div>
      </div>
    );
  }

  const isCustomerUnverified =
    userProfile?.role === 'customer' &&
    userProfile?.verification_status !== 'verified';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Soft warning banner for unverified customers — they can still JOIN sessions */}
        {isCustomerUnverified && (
          <div className="mb-6 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-800">
                Your identity is not yet verified.
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                You can join sessions a provider has created for you, but you cannot create new sessions until verified.{' '}
                <button onClick={() => navigate('/account')} className="underline font-medium">
                  Verify now
                </button>
              </p>
            </div>
          </div>
        )}

        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Telemedicine</h1>
              <p className="text-gray-600 mt-1">
                {userProfile?.role === 'healthcare' ? 'Connect with clients remotely' : 'Connect with healthcare providers remotely'}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setActiveView('chatbot')}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all shadow-lg hover:shadow-xl"
              >
                <Bot className="w-5 h-5" />
                AI Assistant
              </button>
              {!isCustomerUnverified && (
                <button
                  onClick={() => openNewSessionModal()}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-lg hover:shadow-xl font-medium"
                >
                  <Plus className="w-5 h-5" />
                  New Session
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Total Sessions</p>
                <p className="text-3xl font-bold mt-1">{sessions.length}</p>
              </div>
              <Video className="w-12 h-12 text-blue-200" />
            </div>
          </div>
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm">Active Sessions</p>
                <p className="text-3xl font-bold mt-1">{sessions.filter(s => s.status === 'active').length}</p>
              </div>
              <Users className="w-12 h-12 text-green-200" />
            </div>
          </div>
          <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-lg p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-teal-100 text-sm">Scheduled</p>
                <p className="text-3xl font-bold mt-1">{sessions.filter(s => s.status === 'scheduled').length}</p>
              </div>
              <Calendar className="w-12 h-12 text-teal-200" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Your Sessions</h2>
          </div>

          <div className="divide-y divide-gray-200">
            {sessions.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Video className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No sessions yet</h3>
                <p className="text-gray-600 mb-6">
                  {userProfile?.role === 'healthcare'
                    ? 'Start your first telemedicine session with a client'
                    : 'Your provider will create a session for you, or create one yourself once verified'}
                </p>
                {!isCustomerUnverified && (
                  <button
                    onClick={() => openNewSessionModal()}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="w-5 h-5" />
                    Create Session
                  </button>
                )}
              </div>
            ) : (
              sessions.map((session) => (
                <div key={session.id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                          {session.session_type === 'video' && <Video className="w-5 h-5 text-blue-600" />}
                          {session.session_type === 'audio' && <Phone className="w-5 h-5 text-blue-600" />}
                          {session.session_type === 'chat' && <MessageSquare className="w-5 h-5 text-blue-600" />}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-gray-900 capitalize">
                              {session.session_type} Session
                            </h3>
                            {session.status === 'active' && session.started_at && (
                              <div className="flex items-center gap-1 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                                <Clock className="w-3 h-3 text-green-500" />
                                <SessionTimer startedAt={session.started_at} />
                              </div>
                            )}
                          </div>
                          <p className="text-sm text-gray-500">
                            With: <span className="font-medium text-gray-700">{getOtherPartyName(session)}</span>
                            {session.scheduled_at && (
                              <span className="ml-2 text-gray-400">· {new Date(session.scheduled_at).toLocaleString()}</span>
                            )}
                          </p>
                        </div>
                      </div>
                      {session.notes && (
                        <p className="text-sm text-gray-500 ml-14 mt-1 truncate">{session.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 ml-4 flex-shrink-0">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(session.status)}`}>
                        {session.status}
                      </span>
                      <button
                        onClick={() => setDetailsSession(session)}
                        className="px-3 py-2 rounded-lg text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors flex items-center gap-1.5"
                        title="View session notes"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Details
                      </button>
                      {(session.status === 'scheduled' || session.status === 'active') && (
                        <button
                          onClick={() => handleStartSession(session.id, session.session_type)}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                            session.status === 'active'
                              ? 'bg-green-600 hover:bg-green-700 text-white'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                        >
                          {session.status === 'active'
                            ? (session.provider_id === user?.id ? 'Rejoin' : 'Join')
                            : 'Start'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {detailsSession && (
        <SessionDetailsModal
          session={detailsSession}
          otherPartyName={getOtherPartyName(detailsSession)}
          onClose={() => setDetailsSession(null)}
        />
      )}

      {showNewSessionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">New Telemedicine Session</h2>
              <button onClick={() => resetModal()} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Session Type</label>
                <div className="grid grid-cols-3 gap-3">
                  {(['video', 'audio', 'chat'] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => setSelectedSessionType(type)}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        selectedSessionType === type ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {type === 'video' && <Video className="w-6 h-6 mx-auto mb-2 text-blue-600" />}
                      {type === 'audio' && <Phone className="w-6 h-6 mx-auto mb-2 text-blue-600" />}
                      {type === 'chat' && <MessageSquare className="w-6 h-6 mx-auto mb-2 text-blue-600" />}
                      <span className="text-sm font-medium capitalize">{type}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {userProfile?.role === 'healthcare' ? 'Select Client' : 'Select Provider'} <span className="text-red-500">*</span>
                </label>
                {selectedPerson ? (
                  <div className="flex items-center justify-between p-3 border border-blue-400 bg-blue-50 rounded-lg">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{selectedPerson.full_name}</p>
                      {selectedPerson.specialization && (
                        <p className="text-xs text-gray-500">{selectedPerson.specialization}</p>
                      )}
                    </div>
                    <button type="button" onClick={() => setSelectedPerson(null)} className="text-gray-400 hover:text-red-500">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="relative" ref={dropdownRef}>
                    <div
                      className="flex items-center border border-gray-300 rounded-lg focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"
                      onClick={() => setDropdownOpen(true)}
                    >
                      <Search className="w-4 h-4 text-gray-400 ml-3 flex-shrink-0" />
                      <input
                        type="text"
                        placeholder={`Search ${userProfile?.role === 'healthcare' ? 'clients' : 'providers'} by name…`}
                        className="flex-1 px-3 py-2.5 text-sm outline-none bg-transparent"
                        value={searchQuery}
                        onChange={e => { setSearchQuery(e.target.value); setDropdownOpen(true); }}
                        onFocus={() => {
                          setDropdownOpen(true);
                          if (people.length === 0 && !loadingPeople && userProfile) fetchPeople();
                        }}
                      />
                    </div>
                    {dropdownOpen && (
                      <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-xl max-h-56 overflow-y-auto">
                        {loadingPeople ? (
                          <p className="text-center text-sm text-gray-400 py-4">Loading…</p>
                        ) : filteredPeople.length === 0 ? (
                          <p className="text-center text-sm text-gray-400 py-4">No results found</p>
                        ) : filteredPeople.map(p => (
                          <button
                            key={p.id}
                            type="button"
                            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-50 text-left border-b border-gray-50 last:border-0"
                            onClick={() => { setSelectedPerson(p); setSearchQuery(''); setDropdownOpen(false); }}
                          >
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900">{p.full_name}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <p className="text-xs text-gray-400 font-mono">USR-{btoa(p.id).slice(0, 8).toUpperCase()}</p>
                                {p.specialization && <span className="text-gray-300 text-xs">·</span>}
                                {p.specialization && <p className="text-xs text-gray-500 truncate">{p.specialization}</p>}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Schedule (Optional)</label>
                <input
                  type="datetime-local"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => resetModal()}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateSession}
                  disabled={!selectedPerson || creating}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {creating ? 'Creating...' : 'Create Session'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Telemedicine;
