import React, { useEffect, useRef, useState } from 'react';
import { Video, VideoOff, Mic, MicOff, PhoneOff, Users, UserPlus, Clock, Bug, AlertCircle } from 'lucide-react';

import { useTelemedicineStore } from '../../store/telemedicineStore';
import { supabase } from '../../lib/supabase';
import { AddProviderModal } from './AddProviderModal';
import { SaveNotesModal } from './SaveNotesModal';

interface VideoCallRoomProps {
  sessionId: string;
  onEndCall: () => void;
  isProvider?: boolean;
}

// Fallback used when the edge function is unavailable — STUN only, no TURN.
// Works on the same network but will fail across symmetric NAT.
const STUN_FALLBACK: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

const STATE_COLORS: Record<string, string> = {
  connected: 'text-green-400',
  completed: 'text-green-400',
  checking: 'text-yellow-400',
  connecting: 'text-yellow-400',
  new: 'text-gray-400',
  disconnected: 'text-orange-400',
  failed: 'text-red-400',
  closed: 'text-red-400',
  SUBSCRIBED: 'text-green-400',
  CHANNEL_ERROR: 'text-red-400',
  TIMED_OUT: 'text-red-400',
};

function colorFor(state: string) {
  return STATE_COLORS[state] ?? 'text-gray-300';
}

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
    <span className="font-mono text-sm">
      {h > 0 ? `${String(h).padStart(2, '0')}:` : ''}
      {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
    </span>
  );
}

export function VideoCallRoom({ sessionId, onEndCall, isProvider = false }: VideoCallRoomProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const [showParticipants, setShowParticipants] = useState(false);
  const [showAddProvider, setShowAddProvider] = useState(false);
  const [showSaveNotes, setShowSaveNotes] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [presentUserIds, setPresentUserIds] = useState<Set<string>>(new Set());
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [callError, setCallError] = useState<'media-denied' | 'media-not-found' | 'auth' | null>(null);

  // Visible diagnostic state
  const [dbgConn, setDbgConn] = useState('new');
  const [dbgIce, setDbgIce] = useState('new');
  const [dbgChannel, setDbgChannel] = useState('—');
  const [dbgRole, setDbgRole] = useState('—');
  const [dbgTrack, setDbgTrack] = useState(false);
  const [dbgIceSource, setDbgIceSource] = useState('pending');

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const signalingRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const presenceChRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const remoteConnectedRef = useRef(false);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const iceConfigRef = useRef<RTCConfiguration>(STUN_FALLBACK);
  const hasInitializedRef = useRef(false);

  const {
    isMuted, isVideoOff,
    toggleMute, toggleVideo,
    updateSession, currentSession, participants,
    fetchParticipants, joinAsParticipant,
  } = useTelemedicineStore();

  const extraParticipants = participants.filter(
    p => p.user_id !== currentSession?.provider_id && p.user_id !== currentSession?.patient_id
  );
  const totalParticipantCount = 2 + extraParticipants.length;

  const bothPresent = (() => {
    const provId = currentSession?.provider_id;
    const patId = currentSession?.patient_id;
    return provId && patId && presentUserIds.has(provId) && presentUserIds.has(patId);
  })();

  useEffect(() => {
    let cancelled = false;
    const isCancelled = () => cancelled;

    console.log('[VideoCallRoom] Effect mount — sessionId:', sessionId);

    const setupPresence = async () => {
      // getSession() reads from the local cache — no network call, won't hang.
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user ?? null;
      if (isCancelled()) return;
      if (!user) {
        console.log('[Presence] Aborted: not authenticated');
        setCallError('auth');
        return;
      }

      if (presenceChRef.current) {
        supabase.removeChannel(presenceChRef.current);
        presenceChRef.current = null;
      }

      console.log('[Presence] Creating channel for session', sessionId);
      const ch = supabase.channel(`presence-${sessionId}`);
      presenceChRef.current = ch;

      ch
        .on('presence', { event: 'sync' }, () => {
          if (isCancelled()) return;
          const state = ch.presenceState<{ user_id: string }>();
          const ids = new Set(Object.values(state).flat().map(p => p.user_id));
          console.log('[Presence] Sync — present users:', ids.size);
          setPresentUserIds(ids);
        })
        .subscribe((status, err) => {
          console.log('[Presence] Subscribe status:', status, err ?? '');
          if (isCancelled()) {
            supabase.removeChannel(ch);
            if (presenceChRef.current === ch) presenceChRef.current = null;
            return;
          }
          if (status === 'SUBSCRIBED') {
            ch.track({ user_id: user.id }).then(() => {
              console.log('[Presence] track() sent for user', user.id);
            });
          }
          if (status === 'CHANNEL_ERROR') console.error('[Presence] Channel error:', err);
        });
    };

    const setupWebRTC = async (stream: MediaStream) => {
      // Fetch the session directly from DB — no dependency on Zustand store timing.
      let session = useTelemedicineStore.getState().currentSession;
      if (!session || session.id !== sessionId) {
        console.log('[WebRTC] Session not in store — fetching from DB');
        const dbResult = await Promise.race([
          supabase.from('telemedicine_sessions').select('*').eq('id', sessionId).single(),
          new Promise<{ data: null; error: Error }>(resolve =>
            setTimeout(() => resolve({ data: null, error: new Error('DB fetch timed out') }), 5000)
          ),
        ]);
        if (isCancelled()) { console.log('[WebRTC] Aborted after DB fetch'); return; }
        if (dbResult.error || !dbResult.data) {
          console.error('[WebRTC] Cannot start: session not found in DB', dbResult.error);
          if (!isCancelled()) setCallError('auth');
          return;
        }
        session = dbResult.data;
      }
      // getSession() reads from the local cache — no network call, won't hang.
      const { data: { session: authSession } } = await supabase.auth.getSession();
      const user = authSession?.user ?? null;
      if (isCancelled()) { console.log('[WebRTC] Aborted after auth fetch'); return; }
      if (!user) {
        console.error('[WebRTC] Cannot start: no authenticated user');
        setCallError('auth');
        return;
      }

      if (signalingRef.current) {
        supabase.removeChannel(signalingRef.current);
        signalingRef.current = null;
      }

      const isInitiator = user.id === session.provider_id;
      setDbgRole(isInitiator ? 'provider (initiator)' : 'patient (answerer)');
      console.log(`[WebRTC] Starting as ${isInitiator ? 'provider (initiator)' : 'patient (answerer)'} — session ${sessionId}`);

      const ch = supabase.channel(`webrtc-${sessionId}`, {
        config: { broadcast: { self: false } },
      });
      signalingRef.current = ch;
      console.log('[WebRTC] Signaling channel created:', `webrtc-${sessionId}`);

      const createPC = (): RTCPeerConnection => {
        console.log('[WebRTC] Creating new RTCPeerConnection');
        const pc = new RTCPeerConnection(iceConfigRef.current);

        stream.getTracks().forEach(track => {
          pc.addTrack(track, stream);
          console.log('[WebRTC] Added local track:', track.kind);
        });

        pc.ontrack = (e) => {
          console.log('[WebRTC] ontrack fired — streams:', e.streams.length, 'kind:', e.track.kind);
          if (isCancelled()) return;
          setDbgTrack(true);
          // Unified-plan can fire ontrack with an empty streams array — build one from the track.
          const remoteStream = e.streams[0] ?? new MediaStream([e.track]);
          const vid = remoteVideoRef.current;
          if (vid) {
            vid.srcObject = remoteStream;
            vid.muted = true;
            vid.play()
              .then(() => { vid.muted = false; })
              .catch(err => console.warn('[WebRTC] remote video play():', err));
          }
          remoteConnectedRef.current = true;
          setRemoteConnected(true);
        };

        pc.onconnectionstatechange = () => {
          const s = pc.connectionState;
          console.log('[WebRTC] connectionState:', s);
          if (isCancelled()) return;
          setDbgConn(s);
          if (s === 'connected') {
            remoteConnectedRef.current = true;
            setRemoteConnected(true);
          } else if (s === 'disconnected' || s === 'failed') {
            remoteConnectedRef.current = false;
            setRemoteConnected(false);
          }
        };

        pc.oniceconnectionstatechange = () => {
          const s = pc.iceConnectionState;
          console.log('[WebRTC] iceConnectionState:', s);
          if (isCancelled()) return;
          setDbgIce(s);
          iceProgressRef.state = s;
          if (s === 'failed' && isInitiator) {
            console.log('[WebRTC] ICE failed — attempting restart');
            sendOffer(true);
          } else if (s === 'disconnected' && isInitiator) {
            console.log('[WebRTC] ICE disconnected — scheduling restart in 5s');
            setTimeout(() => {
              if (!isCancelled() && pc.iceConnectionState === 'disconnected') {
                console.log('[WebRTC] ICE still disconnected after 5s — restarting');
                sendOffer(true);
              }
            }, 5000);
          }
        };

        pc.onicecandidate = ({ candidate }) => {
          if (!candidate) return;
          console.log('[WebRTC] Sending ICE candidate');
          ch.send({ type: 'broadcast', event: 'ice', payload: candidate.toJSON() });
        };

        return pc;
      };

      // Track ICE progress — declared before createPC() so closure callbacks can reference it
      const iceProgressRef = { state: 'new' as string };
      pcRef.current = createPC();

      const sendOffer = async (isRestart = false) => {
        if (isCancelled()) return;
        if (!isRestart && remoteConnectedRef.current) return;
        if (!isRestart && iceProgressRef.state === 'checking') {
          console.log('[WebRTC] ICE already checking — skipping redundant offer');
          return;
        }
        const pc = pcRef.current;
        if (isRestart && pc && pc.connectionState !== 'closed' && pc.connectionState !== 'failed') {
          // True ICE restart — reuse existing PC, just renegotiate ICE candidates
          console.log('[WebRTC] Sending ICE restart offer on existing PC');
          iceProgressRef.state = 'restarting';
          try {
            const offer = await pc.createOffer({ iceRestart: true });
            if (isCancelled()) return;
            await pc.setLocalDescription(offer);
            ch.send({ type: 'broadcast', event: 'offer', payload: offer });
            console.log('[WebRTC] ICE restart offer sent');
          } catch (err) {
            console.error('[WebRTC] ICE restart offer error:', err);
          }
          return;
        }
        // Fresh offer — close existing PC and create a new one
        console.log('[WebRTC] Sending fresh offer', isRestart ? '(PC was closed/failed)' : '');
        if (pcRef.current) { pcRef.current.close(); }
        pendingCandidatesRef.current = [];
        if (!isCancelled()) { setDbgConn('new'); setDbgIce('new'); }
        iceProgressRef.state = 'new';
        pcRef.current = createPC();
        try {
          const offer = await pcRef.current.createOffer({
            offerToReceiveVideo: true,
            offerToReceiveAudio: true,
          });
          if (isCancelled()) return;
          await pcRef.current.setLocalDescription(offer);
          ch.send({ type: 'broadcast', event: 'offer', payload: offer });
          console.log('[WebRTC] Offer sent');
        } catch (err) {
          console.error('[WebRTC] createOffer error:', err);
        }
      };

      ch
        .on('broadcast', { event: 'ready' }, async () => {
          console.log('[WebRTC] Received ready from remote peer');
          if (!isCancelled() && isInitiator && iceProgressRef.state === 'new') await sendOffer();
        })
        .on('broadcast', { event: 'offer' }, async ({ payload }) => {
          if (isInitiator || isCancelled()) return;
          console.log('[WebRTC] Received offer — creating answer');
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
            console.log('[WebRTC] Answer sent');
          } catch (err) {
            console.error('[WebRTC] answer error:', err);
          }
        })
        .on('broadcast', { event: 'answer' }, async ({ payload }) => {
          if (!isInitiator || isCancelled()) return;
          console.log('[WebRTC] Received answer');
          try {
            if (pcRef.current?.signalingState === 'have-local-offer') {
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload));
              for (const c of pendingCandidatesRef.current.splice(0)) {
                try { await pcRef.current.addIceCandidate(new RTCIceCandidate(c)); } catch { /* stale */ }
              }
            }
          } catch (err) {
            console.error('[WebRTC] setRemoteDescription(answer) error:', err);
          }
        })
        .on('broadcast', { event: 'ice' }, async ({ payload }) => {
          if (isCancelled() || !pcRef.current) return;
          console.log('[WebRTC] Received ICE candidate');
          if (pcRef.current.remoteDescription) {
            try { await pcRef.current.addIceCandidate(new RTCIceCandidate(payload)); } catch { /* stale */ }
          } else {
            pendingCandidatesRef.current.push(payload);
          }
        })
        .subscribe((status, err) => {
          console.log('[WebRTC] Signaling channel status:', status, err ?? '');
          if (isCancelled()) {
            supabase.removeChannel(ch);
            if (signalingRef.current === ch) signalingRef.current = null;
            return;
          }
          setDbgChannel(status);
          if (status === 'CHANNEL_ERROR') { console.error('[WebRTC] Signaling channel error:', err); return; }
          if (status !== 'SUBSCRIBED') return;
          console.log('[WebRTC] Signaling channel SUBSCRIBED — broadcasting ready');
          ch.send({ type: 'broadcast', event: 'ready', payload: {} });
          if (isInitiator) {
            // Only resend if ICE hasn't started yet — prevents destroying an in-progress negotiation
            setTimeout(() => { if (!remoteConnectedRef.current && !isCancelled() && iceProgressRef.state === 'new') sendOffer(); }, 2000);
            setTimeout(() => { if (!remoteConnectedRef.current && !isCancelled() && iceProgressRef.state === 'new') sendOffer(); }, 8000);
            setTimeout(() => { if (!remoteConnectedRef.current && !isCancelled() && iceProgressRef.state === 'new') sendOffer(); }, 20000);
          }
        });
    };

    // Fetches TURN/STUN config with a hard 4s timeout so a hanging edge function
    // never blocks WebRTC setup. Falls back to STUN_FALLBACK silently.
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
          const src = result.data.source ?? 'unknown';
          setDbgIceSource(`${src} (${result.data.iceServers.length})`);
          console.log(`[ICE] Using ${src} config with ${result.data.iceServers.length} servers`);
        } else {
          setDbgIceSource('stun-fallback');
          console.warn('[ICE] Falling back to STUN-only config');
        }
      } catch (err) {
        console.warn('[ICE] Edge function error:', err);
        if (!isCancelled()) setDbgIceSource('stun-fallback (error)');
      }
    };

    const init = async () => {
      if (hasInitializedRef.current) return;
      hasInitializedRef.current = true;
      try {
        // Get camera/mic FIRST — never block media behind a potentially-hanging network call.
        console.log('[VideoCallRoom] Requesting camera + microphone');
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });

        if (isCancelled()) { stream.getTracks().forEach(t => t.stop()); return; }

        console.log('[VideoCallRoom] Got media stream — tracks:', stream.getTracks().map(t => t.kind));
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.play().catch(err => console.warn('[VideoCall] local video play():', err));
        }

        // Fetch ICE servers with a 4s timeout before creating the PeerConnection.
        // Falls back to STUN-only automatically; never hangs indefinitely.
        await fetchIceServers();
        if (isCancelled()) return;

        await setupWebRTC(stream);
      } catch (err: unknown) {
        const name = err instanceof Error ? err.name : '';
        console.error('[VideoCall] Media access error:', err);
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
      .channel(`participants:${sessionId}`)
      .on('postgres_changes', {
        event: '*', schema: 'public',
        table: 'telemedicine_session_participants',
        filter: `session_id=eq.${sessionId}`,
      }, () => { if (!isCancelled()) fetchParticipants(sessionId); })
      .subscribe((status, err) => {
        console.log('[Participants] Channel status:', status, err ?? '');
      });

    return () => {
      console.log('[VideoCallRoom] Effect cleanup — cancelling in-flight async ops');
      cancelled = true;
      hasInitializedRef.current = false;

      // Stop local media tracks
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(t => t.stop());
        localStreamRef.current = null;
      }

      // Close peer connection
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }

      // Remove signaling channel
      if (signalingRef.current) {
        console.log('[VideoCallRoom] Removing signaling channel');
        supabase.removeChannel(signalingRef.current);
        signalingRef.current = null;
      }

      // Remove presence channel
      if (presenceChRef.current) {
        console.log('[VideoCallRoom] Removing presence channel');
        supabase.removeChannel(presenceChRef.current);
        presenceChRef.current = null;
      }

      // Remove participants channel
      supabase.removeChannel(extraParticipantsChannel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopLocalStream = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
  };

  const handleToggleVideo = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) track.enabled = isVideoOff;
    toggleVideo();
  };

  const handleToggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) track.enabled = isMuted;
    toggleMute();
  };

  const handleEndCall = async () => {
    stopLocalStream();
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    if (signalingRef.current) { supabase.removeChannel(signalingRef.current); signalingRef.current = null; }
    await updateSession(sessionId, { status: 'completed', ended_at: new Date().toISOString() });
    setShowSaveNotes(true);
  };

  const showOverlay = !remoteConnected;

  return (
    <div className="relative h-full bg-gray-900 rounded-lg overflow-hidden">
      {/* Remote video — always rendered so the ref is available */}
      <video
        ref={remoteVideoRef}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${remoteConnected ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Error overlay — media or auth failure */}
      {callError && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 z-10">
          <div className="text-center text-white max-w-sm px-6">
            <div className="w-20 h-20 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-10 h-10 text-red-400" />
            </div>
            {callError === 'media-denied' && (
              <>
                <h3 className="text-lg font-semibold mb-2">Camera access denied</h3>
                <p className="text-sm text-gray-400 mb-4">
                  Allow camera and microphone access in your browser's address bar, then rejoin the session.
                </p>
              </>
            )}
            {callError === 'media-not-found' && (
              <>
                <h3 className="text-lg font-semibold mb-2">Camera or microphone not found</h3>
                <p className="text-sm text-gray-400 mb-4">
                  No camera or microphone was detected. Connect a device and rejoin.
                </p>
              </>
            )}
            {callError === 'auth' && (
              <>
                <h3 className="text-lg font-semibold mb-2">Session expired</h3>
                <p className="text-sm text-gray-400 mb-4">
                  You are not signed in. Please sign in again and rejoin.
                </p>
              </>
            )}
            <button
              onClick={onEndCall}
              className="px-5 py-2.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm font-medium transition-colors"
            >
              Leave call
            </button>
          </div>
        </div>
      )}

      {/* Waiting / connecting overlay */}
      {!callError && showOverlay && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
          <div className="text-center text-white">
            <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Video className="w-12 h-12" />
            </div>
            <p className="text-lg">
              {!bothPresent ? 'Waiting for other participant to join...' : 'Connecting video...'}
            </p>
            <p className="text-sm text-gray-400 mt-1">
              ICE: <span className={colorFor(dbgIce)}>{dbgIce}</span>
              {' · '}
              PC: <span className={colorFor(dbgConn)}>{dbgConn}</span>
            </p>
          </div>
        </div>
      )}

      {/* Local video PiP */}
      <div className="absolute bottom-24 right-4 w-44 h-32 bg-gray-800 rounded-lg overflow-hidden border-2 border-gray-600 shadow-xl">
        <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
        {isVideoOff && (
          <div className="absolute inset-0 bg-gray-900 flex items-center justify-center">
            <VideoOff className="w-8 h-8 text-gray-400" />
          </div>
        )}
      </div>

      {/* Top bar */}
      <div className="absolute top-4 left-0 right-0 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2 bg-black/60 backdrop-blur-sm text-white px-3 py-1.5 rounded-full">
          <Clock className="w-3.5 h-3.5 text-green-400" />
          {currentSession?.started_at ? (
            <ElapsedTimer startedAt={currentSession.started_at} />
          ) : (
            <span className="font-mono text-sm">00:00</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowDebug(d => !d)}
            className="flex items-center gap-1.5 bg-black/60 backdrop-blur-sm text-white px-3 py-1.5 rounded-full hover:bg-black/80 transition-colors"
            title="Toggle debug info"
          >
            <Bug className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setShowParticipants(p => !p)}
            className="flex items-center gap-1.5 bg-black/60 backdrop-blur-sm text-white px-3 py-1.5 rounded-full hover:bg-black/80 transition-colors"
          >
            <Users className="w-4 h-4" />
            <span className="text-xs font-medium">{totalParticipantCount}</span>
          </button>

          {isProvider && (
            <button
              onClick={() => setShowAddProvider(true)}
              className="flex items-center gap-1.5 bg-blue-600/90 backdrop-blur-sm text-white px-3 py-1.5 rounded-full hover:bg-blue-700 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span className="text-xs font-medium">Add</span>
            </button>
          )}
        </div>
      </div>

      {/* Debug panel */}
      {showDebug && (
        <div className="absolute top-14 left-4 bg-black/90 backdrop-blur-sm text-xs text-white rounded-xl border border-gray-700 p-3 space-y-1 font-mono min-w-48">
          <p className="text-gray-400 text-xs font-sans font-semibold mb-2">WebRTC Diagnostics</p>
          <p>Role: <span className="text-blue-300">{dbgRole}</span></p>
          <p>Channel: <span className={colorFor(dbgChannel)}>{dbgChannel}</span></p>
          <p>ICE src: <span className="text-blue-200">{dbgIceSource}</span></p>
          <p>PC state: <span className={colorFor(dbgConn)}>{dbgConn}</span></p>
          <p>ICE state: <span className={colorFor(dbgIce)}>{dbgIce}</span></p>
          <p>Track rcvd: <span className={dbgTrack ? 'text-green-400' : 'text-gray-400'}>{dbgTrack ? 'yes' : 'no'}</span></p>
          <p>Presence: <span className={bothPresent ? 'text-green-400' : 'text-yellow-400'}>{bothPresent ? 'both joined' : `${presentUserIds.size}/2`}</span></p>
        </div>
      )}

      {/* Participants panel */}
      {showParticipants && (
        <div className="absolute top-14 right-4 w-64 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-700 shadow-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-700 flex items-center justify-between">
            <span className="text-white text-sm font-semibold">Participants</span>
            <button onClick={() => setShowParticipants(false)} className="text-gray-400 hover:text-white transition-colors text-xs">✕</button>
          </div>
          <div className="p-2 max-h-56 overflow-y-auto">
            {currentSession && (
              <>
                <ParticipantRow label="Provider" userId={currentSession.provider_id} isActive={presentUserIds.has(currentSession.provider_id)} />
                <ParticipantRow label="Patient" userId={currentSession.patient_id} isActive={presentUserIds.has(currentSession.patient_id)} />
              </>
            )}
            {extraParticipants.map(p => (
              <ParticipantRow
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

      {/* Bottom controls */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-gray-800/90 backdrop-blur-sm px-6 py-4 rounded-full shadow-xl">
        <button
          onClick={handleToggleMute}
          className={`p-4 rounded-full transition-colors ${isMuted ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? <MicOff className="w-6 h-6 text-white" /> : <Mic className="w-6 h-6 text-white" />}
        </button>

        <button
          onClick={handleToggleVideo}
          className={`p-4 rounded-full transition-colors ${isVideoOff ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'}`}
          title={isVideoOff ? 'Turn on camera' : 'Turn off camera'}
        >
          {isVideoOff ? <VideoOff className="w-6 h-6 text-white" /> : <Video className="w-6 h-6 text-white" />}
        </button>

        <button
          onClick={handleEndCall}
          className="p-4 rounded-full bg-red-600 hover:bg-red-700 transition-colors"
          title="End call"
        >
          <PhoneOff className="w-6 h-6 text-white" />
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

function ParticipantRow({ label, userId, fullName, isActive }: {
  label: string; userId: string; fullName?: string; isActive?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-800/60">
      <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
        <span className="text-white text-xs font-bold">
          {(fullName || userId).charAt(0).toUpperCase()}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white text-xs font-medium truncate">{fullName || `USR-${btoa(userId).slice(0, 6).toUpperCase()}`}</p>
        <p className="text-gray-400 text-xs">{label}</p>
      </div>
      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isActive ? 'bg-green-400' : 'bg-yellow-400'}`} />
    </div>
  );
}
