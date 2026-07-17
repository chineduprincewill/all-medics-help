import React, { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Users, UserPlus, Clock, AlertCircle } from 'lucide-react';
import { useTelemedicineStore } from '../../store/telemedicineStore';
import { supabase } from '../../lib/supabase';
import { AddProviderModal } from './AddProviderModal';
import { SaveNotesModal } from './SaveNotesModal';

interface AudioCallRoomProps {
  sessionId: string;
  onEndCall: () => void;
  isProvider?: boolean;
}

const STUN_FALLBACK: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

function ElapsedTimer({ startedAt }: { startedAt: string }) {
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
    <span className="font-mono text-4xl font-bold">
      {h > 0 ? `${String(h).padStart(2, '0')}:` : ''}
      {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
    </span>
  );
}

export function AudioCallRoom({ sessionId, onEndCall, isProvider = false }: AudioCallRoomProps) {
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const [showParticipants, setShowParticipants] = useState(false);
  const [showAddProvider, setShowAddProvider] = useState(false);
  const [showSaveNotes, setShowSaveNotes] = useState(false);
  const [presentUserIds, setPresentUserIds] = useState<Set<string>>(new Set());
  const [audioConnected, setAudioConnected] = useState(false);
  const [callError, setCallError] = useState<'media-denied' | 'media-not-found' | 'auth' | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const signalingRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const presenceChRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const audioConnectedRef = useRef(false);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const iceConfigRef = useRef<RTCConfiguration>(STUN_FALLBACK);
  const hasInitializedRef = useRef(false);

  const {
    isMuted, toggleMute,
    updateSession, currentSession, participants,
    fetchParticipants, joinAsParticipant,
  } = useTelemedicineStore();

  const extraParticipants = participants.filter(
    p => p.user_id !== currentSession?.provider_id && p.user_id !== currentSession?.patient_id
  );
  const totalParticipantCount = 2 + extraParticipants.length;

  const bothJoined = (() => {
    const provId = currentSession?.provider_id;
    const patId = currentSession?.patient_id;
    return provId && patId && presentUserIds.has(provId) && presentUserIds.has(patId);
  })();

  useEffect(() => {
    let cancelled = false;
    const isCancelled = () => cancelled;

    console.log('[AudioCallRoom] Effect mount — sessionId:', sessionId);

    const setupPresence = async () => {
      // getSession() reads from the local cache — no network call, won't hang.
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user ?? null;
      if (isCancelled()) return;
      if (!user) {
        console.log('[Audio/Presence] Aborted: not authenticated');
        setCallError('auth');
        return;
      }

      if (presenceChRef.current) {
        supabase.removeChannel(presenceChRef.current);
        presenceChRef.current = null;
      }

      console.log('[Audio/Presence] Creating channel for session', sessionId);
      const ch = supabase.channel(`presence-audio-${sessionId}`);
      presenceChRef.current = ch;

      ch
        .on('presence', { event: 'sync' }, () => {
          if (isCancelled()) return;
          const state = ch.presenceState<{ user_id: string }>();
          const ids = new Set(Object.values(state).flat().map(p => p.user_id));
          console.log('[Audio/Presence] Sync — present users:', ids.size);
          setPresentUserIds(ids);
        })
        .subscribe((status, err) => {
          console.log('[Audio/Presence] Subscribe status:', status, err ?? '');
          if (isCancelled()) {
            supabase.removeChannel(ch);
            if (presenceChRef.current === ch) presenceChRef.current = null;
            return;
          }
          if (status === 'SUBSCRIBED') {
            ch.track({ user_id: user.id }).then(() => {
              console.log('[Audio/Presence] track() sent for user', user.id);
            });
          }
          if (status === 'CHANNEL_ERROR') console.error('[Audio/Presence] Channel error:', err);
        });
    };

    const setupWebRTC = async (stream: MediaStream) => {
      // Fetch the session directly from DB — no dependency on Zustand store timing.
      let session = useTelemedicineStore.getState().currentSession;
      if (!session || session.id !== sessionId) {
        console.log('[Audio/WebRTC] Session not in store — fetching from DB');
        const dbResult = await Promise.race([
          supabase.from('telemedicine_sessions').select('*').eq('id', sessionId).single(),
          new Promise<{ data: null; error: Error }>(resolve =>
            setTimeout(() => resolve({ data: null, error: new Error('DB fetch timed out') }), 5000)
          ),
        ]);
        if (isCancelled()) { console.log('[Audio/WebRTC] Aborted after DB fetch'); return; }
        if (dbResult.error || !dbResult.data) {
          console.error('[Audio/WebRTC] Cannot start: session not found in DB', dbResult.error);
          if (!isCancelled()) setCallError('auth');
          return;
        }
        session = dbResult.data;
      }
      // getSession() reads from the local cache — no network call, won't hang.
      const { data: { session: authSession } } = await supabase.auth.getSession();
      const user = authSession?.user ?? null;
      if (isCancelled()) { console.log('[Audio/WebRTC] Aborted after auth fetch'); return; }
      if (!user) {
        console.error('[Audio/WebRTC] Cannot start: no authenticated user');
        setCallError('auth');
        return;
      }

      if (signalingRef.current) {
        supabase.removeChannel(signalingRef.current);
        signalingRef.current = null;
      }

      const isInitiator = user.id === session.provider_id;
      console.log(`[Audio/WebRTC] Starting as ${isInitiator ? 'provider (initiator)' : 'patient (answerer)'}`);

      const ch = supabase.channel(`webrtc-audio-${sessionId}`, {
        config: { broadcast: { self: false } },
      });
      signalingRef.current = ch;
      console.log('[Audio/WebRTC] Signaling channel created:', `webrtc-audio-${sessionId}`);

      const createPC = (): RTCPeerConnection => {
        console.log('[Audio/WebRTC] Creating new RTCPeerConnection');
        const pc = new RTCPeerConnection(iceConfigRef.current);

        stream.getTracks().forEach(track => {
          pc.addTrack(track, stream);
          console.log('[Audio/WebRTC] Added local track:', track.kind);
        });

        pc.ontrack = (e) => {
          console.log('[Audio/WebRTC] ontrack fired — streams:', e.streams.length, 'kind:', e.track.kind);
          if (isCancelled()) return;
          // Unified-plan can fire ontrack with an empty streams array — build one from the track.
          const remoteStream = e.streams[0] ?? new MediaStream([e.track]);
          if (remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = remoteStream;
            remoteAudioRef.current.play().catch(err => console.warn('[Audio/WebRTC] remote audio play():', err));
          }
          audioConnectedRef.current = true;
          setAudioConnected(true);
        };

        pc.onconnectionstatechange = () => {
          const s = pc.connectionState;
          console.log('[Audio/WebRTC] connectionState:', s);
          if (isCancelled()) return;
          if (s === 'connected') {
            audioConnectedRef.current = true;
            setAudioConnected(true);
          } else if (s === 'disconnected' || s === 'failed') {
            audioConnectedRef.current = false;
            setAudioConnected(false);
          }
        };

        pc.oniceconnectionstatechange = () => {
          const s = pc.iceConnectionState;
          console.log('[Audio/WebRTC] iceConnectionState:', s);
          if (isCancelled()) return;
          iceProgressRef.state = s;
          if (s === 'failed' && isInitiator) {
            console.log('[Audio/WebRTC] ICE failed — attempting restart');
            sendOffer(true);
          } else if (s === 'disconnected' && isInitiator) {
            console.log('[Audio/WebRTC] ICE disconnected — scheduling restart in 5s');
            setTimeout(() => {
              if (!isCancelled() && pc.iceConnectionState === 'disconnected') {
                console.log('[Audio/WebRTC] ICE still disconnected after 5s — restarting');
                sendOffer(true);
              }
            }, 5000);
          }
        };

        pc.onicecandidate = ({ candidate }) => {
          if (!candidate) return;
          console.log('[Audio/WebRTC] Sending ICE candidate');
          ch.send({ type: 'broadcast', event: 'ice', payload: candidate.toJSON() });
        };

        return pc;
      };

      // Track ICE progress — declared before createPC() so closure callbacks can reference it
      const iceProgressRef = { state: 'new' as string };
      pcRef.current = createPC();

      const sendOffer = async (isRestart = false) => {
        if (isCancelled()) return;
        if (!isRestart && audioConnectedRef.current) return;
        if (!isRestart && iceProgressRef.state === 'checking') {
          console.log('[Audio/WebRTC] ICE already checking — skipping redundant offer');
          return;
        }
        const pc = pcRef.current;
        if (isRestart && pc && pc.connectionState !== 'closed' && pc.connectionState !== 'failed') {
          // True ICE restart — reuse existing PC
          console.log('[Audio/WebRTC] Sending ICE restart offer on existing PC');
          iceProgressRef.state = 'restarting';
          try {
            const offer = await pc.createOffer({ iceRestart: true });
            if (isCancelled()) return;
            await pc.setLocalDescription(offer);
            ch.send({ type: 'broadcast', event: 'offer', payload: offer });
            console.log('[Audio/WebRTC] ICE restart offer sent');
          } catch (err) {
            console.error('[Audio/WebRTC] ICE restart offer error:', err);
          }
          return;
        }
        // Fresh offer — close existing PC and create a new one
        console.log('[Audio/WebRTC] Sending fresh offer', isRestart ? '(PC was closed/failed)' : '');
        if (pcRef.current) { pcRef.current.close(); }
        pendingCandidatesRef.current = [];
        iceProgressRef.state = 'new';
        pcRef.current = createPC();

        try {
          const offer = await pcRef.current.createOffer({ offerToReceiveAudio: true });
          if (isCancelled()) return;
          await pcRef.current.setLocalDescription(offer);
          ch.send({ type: 'broadcast', event: 'offer', payload: offer });
          console.log('[Audio/WebRTC] Offer sent');
        } catch (err) {
          console.error('[Audio/WebRTC] createOffer error:', err);
        }
      };

      ch
        .on('broadcast', { event: 'ready' }, async () => {
          console.log('[Audio/WebRTC] Received ready from remote peer');
          if (!isCancelled() && isInitiator && iceProgressRef.state === 'new') await sendOffer();
        })
        .on('broadcast', { event: 'offer' }, async ({ payload }) => {
          if (isInitiator || isCancelled()) return;
          console.log('[Audio/WebRTC] Received offer — creating answer');
          try {
            if (pcRef.current && pcRef.current.signalingState !== 'stable') {
              pcRef.current.close();
              pcRef.current = createPC();
            }
            pendingCandidatesRef.current = [];

            await pcRef.current!.setRemoteDescription(new RTCSessionDescription(payload));
            for (const c of pendingCandidatesRef.current.splice(0)) {
              try { await pcRef.current!.addIceCandidate(new RTCIceCandidate(c)); } catch { /* stale */ }
            }
            const answer = await pcRef.current!.createAnswer();
            if (isCancelled()) return;
            await pcRef.current!.setLocalDescription(answer);
            ch.send({ type: 'broadcast', event: 'answer', payload: answer });
            console.log('[Audio/WebRTC] Answer sent');
          } catch (err) {
            console.error('[Audio/WebRTC] answer error:', err);
          }
        })
        .on('broadcast', { event: 'answer' }, async ({ payload }) => {
          if (!isInitiator || isCancelled()) return;
          console.log('[Audio/WebRTC] Received answer');
          try {
            if (pcRef.current?.signalingState === 'have-local-offer') {
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload));
              for (const c of pendingCandidatesRef.current.splice(0)) {
                try { await pcRef.current.addIceCandidate(new RTCIceCandidate(c)); } catch { /* stale */ }
              }
            }
          } catch (err) {
            console.error('[Audio/WebRTC] setRemoteDescription(answer) error:', err);
          }
        })
        .on('broadcast', { event: 'ice' }, async ({ payload }) => {
          if (isCancelled() || !pcRef.current) return;
          console.log('[Audio/WebRTC] Received ICE candidate');
          if (pcRef.current.remoteDescription) {
            try { await pcRef.current.addIceCandidate(new RTCIceCandidate(payload)); } catch { /* stale */ }
          } else {
            pendingCandidatesRef.current.push(payload);
          }
        })
        .subscribe((status, err) => {
          console.log('[Audio/WebRTC] Signaling channel status:', status, err ?? '');
          if (isCancelled()) {
            supabase.removeChannel(ch);
            if (signalingRef.current === ch) signalingRef.current = null;
            return;
          }
          if (status === 'CHANNEL_ERROR') { console.error('[Audio/WebRTC] Signaling channel error:', err); return; }
          if (status !== 'SUBSCRIBED') return;
          console.log('[Audio/WebRTC] Signaling channel SUBSCRIBED — broadcasting ready');
          ch.send({ type: 'broadcast', event: 'ready', payload: {} });
          if (isInitiator) {
            setTimeout(() => { if (!audioConnectedRef.current && !isCancelled() && iceProgressRef.state === 'new') sendOffer(); }, 2000);
            setTimeout(() => { if (!audioConnectedRef.current && !isCancelled() && iceProgressRef.state === 'new') sendOffer(); }, 8000);
            setTimeout(() => { if (!audioConnectedRef.current && !isCancelled() && iceProgressRef.state === 'new') sendOffer(); }, 20000);
          }
        });
    };

    const fetchIceServers = async () => {
      try {
        const result = await Promise.race([
          supabase.functions.invoke('get-ice-servers'),
          new Promise<{ data: null; error: null }>(resolve =>
            setTimeout(() => resolve({ data: null, error: null }), 4000)
          ),
        ]);
        if (isCancelled()) return;
        if (result.data?.iceServers) {
          iceConfigRef.current = { iceServers: result.data.iceServers };
          console.log(`[ICE] Using ${result.data.source ?? 'unknown'} config with ${result.data.iceServers.length} servers`);
        } else {
          console.warn('[ICE] Falling back to STUN-only config');
        }
      } catch (err) {
        console.warn('[ICE] Edge function error:', err);
      }
    };

    const init = async () => {
      if (hasInitializedRef.current) return;
      hasInitializedRef.current = true;
      try {
        // Get mic FIRST — never block media behind a potentially-hanging network call.
        console.log('[AudioCallRoom] Requesting microphone');
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });

        if (isCancelled()) { stream.getTracks().forEach(t => t.stop()); return; }

        console.log('[AudioCallRoom] Got audio stream');
        localStreamRef.current = stream;

        // Fetch ICE servers with a 4s timeout before creating the PeerConnection.
        await fetchIceServers();
        if (isCancelled()) return;

        await setupWebRTC(stream);
      } catch (err: unknown) {
        const name = err instanceof Error ? err.name : '';
        console.error('[AudioCall] Media access error:', err);
        if (!isCancelled()) {
          setCallError(name === 'NotAllowedError' || name === 'PermissionDeniedError' ? 'media-denied' : 'media-not-found');
        }
      }
    };

    init();
    setupPresence();

    if (currentSession?.status !== 'active') {
      updateSession(sessionId, { status: 'active', started_at: new Date().toISOString() })
        .then(() => joinAsParticipant(sessionId));
    } else {
      joinAsParticipant(sessionId);
    }

    fetchParticipants(sessionId);

    const extraParticipantsChannel = supabase
      .channel(`participants-audio:${sessionId}`)
      .on('postgres_changes', {
        event: '*', schema: 'public',
        table: 'telemedicine_session_participants',
        filter: `session_id=eq.${sessionId}`,
      }, () => { if (!isCancelled()) fetchParticipants(sessionId); })
      .subscribe((status, err) => {
        console.log('[Audio/Participants] Channel status:', status, err ?? '');
      });

    return () => {
      console.log('[AudioCallRoom] Effect cleanup — cancelling in-flight async ops');
      cancelled = true;
      hasInitializedRef.current = false;

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(t => t.stop());
        localStreamRef.current = null;
      }

      if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }

      if (signalingRef.current) {
        console.log('[AudioCallRoom] Removing signaling channel');
        supabase.removeChannel(signalingRef.current);
        signalingRef.current = null;
      }

      if (presenceChRef.current) {
        console.log('[AudioCallRoom] Removing presence channel');
        supabase.removeChannel(presenceChRef.current);
        presenceChRef.current = null;
      }

      supabase.removeChannel(extraParticipantsChannel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) track.enabled = isMuted;
    toggleMute();
  };

  const handleEndCall = async () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    if (signalingRef.current) { supabase.removeChannel(signalingRef.current); signalingRef.current = null; }
    await updateSession(sessionId, { status: 'completed', ended_at: new Date().toISOString() });
    setShowSaveNotes(true);
  };

  return (
    <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg text-white p-8 relative">
      <audio ref={remoteAudioRef} autoPlay />

      {/* Error overlay — media or auth failure */}
      {callError && (
        <div className="absolute inset-0 flex items-center justify-center bg-blue-950/95 z-10 rounded-lg">
          <div className="text-center max-w-sm px-6">
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-10 h-10 text-red-300" />
            </div>
            {callError === 'media-denied' && (
              <>
                <h3 className="text-lg font-semibold mb-2">Microphone access denied</h3>
                <p className="text-sm text-blue-200 mb-4">
                  Allow microphone access in your browser's address bar, then rejoin the session.
                </p>
              </>
            )}
            {callError === 'media-not-found' && (
              <>
                <h3 className="text-lg font-semibold mb-2">Microphone not found</h3>
                <p className="text-sm text-blue-200 mb-4">
                  No microphone was detected. Connect a device and rejoin.
                </p>
              </>
            )}
            {callError === 'auth' && (
              <>
                <h3 className="text-lg font-semibold mb-2">Session expired</h3>
                <p className="text-sm text-blue-200 mb-4">
                  You are not signed in. Please sign in again and rejoin.
                </p>
              </>
            )}
            <button
              onClick={onEndCall}
              className="px-5 py-2.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
            >
              Leave call
            </button>
          </div>
        </div>
      )}

      <div className="absolute top-4 left-0 right-0 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2 bg-black/30 backdrop-blur-sm px-3 py-1.5 rounded-full">
          <Clock className="w-3.5 h-3.5 text-green-300" />
          <span className="text-xs text-blue-100">Live</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowParticipants(p => !p)}
            className="flex items-center gap-1.5 bg-black/30 backdrop-blur-sm px-3 py-1.5 rounded-full hover:bg-black/50 transition-colors"
          >
            <Users className="w-4 h-4" />
            <span className="text-xs font-medium">{totalParticipantCount}</span>
          </button>
          {isProvider && (
            <button
              onClick={() => setShowAddProvider(true)}
              className="flex items-center gap-1.5 bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full hover:bg-white/30 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span className="text-xs font-medium">Add</span>
            </button>
          )}
        </div>
      </div>

      {showParticipants && (
        <div className="absolute top-14 right-4 w-60 bg-blue-900/95 backdrop-blur-sm rounded-xl border border-blue-700 shadow-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-blue-700 flex items-center justify-between">
            <span className="text-white text-sm font-semibold">Participants</span>
            <button onClick={() => setShowParticipants(false)} className="text-blue-300 hover:text-white text-xs">✕</button>
          </div>
          <div className="p-2 max-h-48 overflow-y-auto">
            {currentSession && (
              <>
                <AudioParticipantRow label="Provider" userId={currentSession.provider_id} isActive={presentUserIds.has(currentSession.provider_id)} />
                <AudioParticipantRow label="Patient" userId={currentSession.patient_id} isActive={presentUserIds.has(currentSession.patient_id)} />
              </>
            )}
            {extraParticipants.map(p => (
              <AudioParticipantRow
                key={p.id}
                label={p.role === 'provider' ? 'Provider' : 'Observer'}
                userId={p.user_id}
                fullName={p.full_name}
                isActive={p.status === 'active'}
              />
            ))}
          </div>
        </div>
      )}

      <div className="mb-8 text-center">
        <div className={`w-32 h-32 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mb-6 ${bothJoined && audioConnected ? '' : 'animate-pulse'}`}>
          <Phone className="w-16 h-16" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Audio Call</h2>
        <p className="text-blue-100">
          {!bothJoined ? 'Waiting for other participant...' : audioConnected ? 'Connected' : 'Connecting audio...'}
        </p>
      </div>

      {currentSession?.started_at ? (
        <ElapsedTimer startedAt={currentSession.started_at} />
      ) : (
        <span className="font-mono text-4xl font-bold">00:00</span>
      )}

      <div className="flex items-center gap-6 mt-8">
        <button
          onClick={handleToggleMute}
          className={`p-6 rounded-full transition-all shadow-lg ${isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-white/20 hover:bg-white/30 backdrop-blur-sm'}`}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
        </button>

        <button
          onClick={handleEndCall}
          className="p-6 rounded-full bg-red-600 hover:bg-red-700 transition-all shadow-lg"
          title="End call"
        >
          <PhoneOff className="w-8 h-8" />
        </button>
      </div>

      {showAddProvider && (
        <AddProviderModal
          sessionId={sessionId}
          existingParticipantIds={participants.map(p => p.user_id)}
          onClose={() => setShowAddProvider(false)}
        />
      )}

      {showSaveNotes && (
        <SaveNotesModal
          sessionId={sessionId}
          onClose={() => { setShowSaveNotes(false); onEndCall(); }}
        />
      )}
    </div>
  );
}

function AudioParticipantRow({ label, userId, fullName, isActive }: {
  label: string; userId: string; fullName?: string; isActive?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-blue-800/50">
      <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
        <span className="text-white text-xs font-bold">
          {(fullName || userId).charAt(0).toUpperCase()}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white text-xs font-medium truncate">{fullName || `USR-${btoa(userId).slice(0, 6).toUpperCase()}`}</p>
        <p className="text-blue-300 text-xs">{label}</p>
      </div>
      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isActive ? 'bg-green-400' : 'bg-yellow-400'}`} />
    </div>
  );
}
