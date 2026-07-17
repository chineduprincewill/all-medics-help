import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Save, Sparkles, Download, Mic, MicOff, Loader2 } from 'lucide-react';
import { useTelemedicineStore } from '../../store/telemedicineStore';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

interface AINoteTakerProps {
  sessionId: string;
}

interface NoteSegment {
  id: string;
  speakerId: string;
  text: string;
  timestamp: string;
}

// Web Speech API types
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}
interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}
declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

const fmtId = (id: string) => `USR-${btoa(id).slice(0, 8).toUpperCase()}`;

export function AINoteTaker({ sessionId }: AINoteTakerProps) {
  const [segments, setSegments]           = useState<NoteSegment[]>([]);
  const [interimText, setInterimText]     = useState('');
  const [isProcessing, setIsProcessing]   = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [speechAvailable] = useState(() =>
    typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition)
  );

  const scrollRef      = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  // Keeps isMuted accessible inside speech recognition callbacks (closures)
  const isMutedRef     = useRef(false);
  // Tracks IDs already in local state to prevent postgres_changes from duplicating them
  const knownIdsRef    = useRef<Set<string>>(new Set());

  // isMuted from store drives STT — unmuted = listening, muted = stopped
  const { isMuted, saveTranscriptNote, currentSession } = useTelemedicineStore();

  // Keep ref in sync for speech recognition callbacks
  useEffect(() => { isMutedRef.current = isMuted; }, [isMuted]);

  // Auto-scroll to bottom
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [segments, interimText]);

  // Resolve current user once
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id ?? null));
  }, []);

  // On mount: load all existing notes for this session (catches up late joiners)
  useEffect(() => {
    let retries = 0;
    const load = async () => {
      const { data, error } = await supabase
        .from('telemedicine_live_notes')
        .select('id, speaker_id, note_text, note_timestamp')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('[LiveNotes] fetch error:', error);
        if (retries < 3) { retries++; setTimeout(load, 1500 * retries); }
        return;
      }

      if (data) {
        const loaded: NoteSegment[] = data.map(r => ({
          id:        r.id,
          speakerId: r.speaker_id ?? '',
          text:      r.note_text,
          timestamp: r.note_timestamp,
        }));
        loaded.forEach(s => knownIdsRef.current.add(s.id));
        setSegments(loaded);
      }
    };
    load();
  }, [sessionId]);

  // Postgres Changes subscription — INSERT only, no broadcast
  useEffect(() => {
    const ch = supabase
      .channel(`live-notes-pg-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event:  'INSERT',
          schema: 'public',
          table:  'telemedicine_live_notes',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            speaker_id: string | null;
            note_text: string;
            note_timestamp: string;
          };
          // Skip if already in state (optimistic insert by this user)
          if (knownIdsRef.current.has(row.id)) return;
          knownIdsRef.current.add(row.id);
          setSegments(prev => [
            ...prev,
            {
              id:        row.id,
              speakerId: row.speaker_id ?? '',
              text:      row.note_text,
              timestamp: row.note_timestamp,
            },
          ]);
        }
      )
      .subscribe((status, err) => {
        if (err) console.error('[LiveNotes] subscription error:', err);
        if (status === 'CHANNEL_ERROR') console.warn('[LiveNotes] channel error — realtime may be degraded');
      });

    return () => { supabase.removeChannel(ch); };
  }, [sessionId]);

  // Start / stop speech recognition when mute state changes
  useEffect(() => {
    if (!isMuted) {
      startSpeechRecognition();
    } else {
      stopSpeechRecognition();
    }
    return () => stopSpeechRecognition();
  }, [isMuted]);

  // Insert one segment to DB immediately; also add to local state optimistically
  const addSegment = useCallback(async (text: string) => {
    if (!currentUserId) return;

    const id        = crypto.randomUUID();
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const seg: NoteSegment = { id, speakerId: currentUserId, text: text.trim(), timestamp };

    // Register ID before the DB insert so the postgres_changes handler skips it
    knownIdsRef.current.add(id);
    setSegments(prev => [...prev, seg]);

    const { error } = await supabase.from('telemedicine_live_notes').insert({
      id,
      session_id:     sessionId,
      note_text:      seg.text,
      note_timestamp: timestamp,
      speaker_id:     currentUserId,
    });

    if (error) {
      toast.error('Failed to save note segment');
      console.error('[LiveNotes] insert error:', error);
      // Remove from local state on failure
      knownIdsRef.current.delete(id);
      setSegments(prev => prev.filter(s => s.id !== id));
    }
  }, [currentUserId, sessionId]);

  const startSpeechRecognition = () => {
    // Guard: prevent stacking a second instance while one is already running.
    if (recognitionRef.current) return;
    if (!speechAvailable) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    const recognition = new SR();
    recognition.lang            = 'en-US';
    recognition.continuous      = true;
    recognition.interimResults  = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (e: SpeechRecognitionEvent) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (!result || !result[0]) continue;
        if (result.isFinal) {
          const text = result[0].transcript.trim();
          if (text) { addSegment(text); setInterimText(''); }
        } else {
          interim += result[0].transcript;
        }
      }
      setInterimText(interim);
    };

    recognition.onerror = (e: SpeechRecognitionErrorEvent) => {
      if (e.error === 'no-speech') return;
      console.warn('[SpeechRecognition] error:', e.error);
    };

    recognition.onend = () => {
      // Clear ref BEFORE deciding to restart so the guard allows a fresh start
      recognitionRef.current = null;
      if (!isMutedRef.current) {
        // Mic is still on — restart with a fresh instance
        startSpeechRecognition();
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (err) {
      recognitionRef.current = null; // clear so future starts aren't blocked
      console.error('[SpeechRecognition] start error:', err);
    }
  };

  const stopSpeechRecognition = () => {
    const r = recognitionRef.current;
    if (r) {
      recognitionRef.current = null;
      try { r.stop(); } catch { /* ignore */ }
    }
    setInterimText('');
  };

  const buildTranscriptText = () =>
    segments.map(s => `[${fmtId(s.speakerId)}] ${s.text}`).join('\n');

  const handleSaveNotes = async () => {
    if (!segments.length) { toast.error('No notes to save yet'); return; }
    setIsProcessing(true);
    try {
      const transcriptText = buildTranscriptText();
      const summary = `Session transcript captured on ${new Date().toLocaleDateString()}.`;
      await saveTranscriptNote(sessionId, transcriptText, summary, { segments });
      toast.success('Notes saved to health records');
    } catch {
      toast.error('Failed to save notes');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    const provId = currentSession?.provider_id;
    const patId  = currentSession?.patient_id;
    const lines  = [
      'TELEMEDICINE SESSION NOTES',
      `Session ID: ${sessionId}`,
      `Date: ${new Date().toLocaleString()}`,
      provId ? `Provider: ${fmtId(provId)}` : '',
      patId  ? `Patient:  ${fmtId(patId)}`  : '',
      '',
      'SESSION TRANSCRIPT:',
      buildTranscriptText(),
    ].filter(Boolean);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `session-notes-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Notes downloaded');
  };

  const isListening  = !isMuted && speechAvailable;
  const hasContent   = segments.length > 0 || !!interimText;

  const speakerLabel = (speakerId: string) =>
    speakerId === currentUserId ? 'You' : fmtId(speakerId);

  const isOwnMessage = (speakerId: string) => speakerId === currentUserId;

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 bg-gradient-to-r from-blue-700 to-blue-500 text-white p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            <h3 className="text-lg font-semibold">AI Note Taker</h3>
          </div>
          <div className="flex items-center gap-2">
            {isListening && (
              <span className="flex items-center gap-1.5 text-xs text-green-200">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                Listening
              </span>
            )}
            <div className={`p-2 rounded-lg ${isListening ? 'bg-green-600/70' : 'bg-white/20'}`}>
              {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5 opacity-70" />}
            </div>
          </div>
        </div>
        <p className="text-xs text-blue-200 mt-1 leading-snug">
          {isListening
            ? (speechAvailable ? 'Transcribing — unmute to capture your voice' : 'Mic on — browser transcription not available')
            : 'Unmute your microphone to start capturing notes'}
        </p>
      </div>

      {/* Chat transcript area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto min-h-0 p-3 space-y-2">
        {!hasContent && (
          <div className="flex flex-col items-center justify-center h-full text-center py-8">
            <div className="w-14 h-14 bg-blue-50 rounded-full flex items-center justify-center mb-3">
              <Mic className="w-7 h-7 text-blue-400" />
            </div>
            <p className="text-sm font-medium text-gray-700 mb-1">Ready to transcribe</p>
            <p className="text-xs text-gray-400 max-w-[200px]">
              Unmute your microphone to begin capturing the conversation
            </p>
            {!speechAvailable && (
              <p className="text-xs text-amber-600 mt-2 max-w-xs">
                Live transcription requires Chrome or Edge.
              </p>
            )}
          </div>
        )}

        {/* Chat-style bubbles */}
        {segments.map((seg) => {
          const own = isOwnMessage(seg.speakerId);
          return (
            <div key={seg.id} className={`flex flex-col ${own ? 'items-end' : 'items-start'}`}>
              <span className="text-xs text-gray-400 mb-1 px-1">
                {speakerLabel(seg.speakerId)} · {seg.timestamp}
              </span>
              <div
                className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                  own
                    ? 'bg-blue-600 text-white rounded-br-sm'
                    : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                }`}
              >
                {seg.text}
              </div>
            </div>
          );
        })}

        {/* Interim text bubble */}
        {interimText && (
          <div className="flex flex-col items-end">
            <span className="text-xs text-gray-400 mb-1 px-1">You · typing...</span>
            <div className="max-w-[85%] px-3 py-2 rounded-2xl rounded-br-sm bg-blue-200 text-blue-800 text-sm leading-relaxed italic opacity-80">
              {interimText}
            </div>
          </div>
        )}

        {isListening && (
          <div className="flex items-center gap-2 text-xs text-green-500 pl-1">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
            Listening...
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex-shrink-0 border-t border-gray-200 p-3 bg-gray-50 space-y-2">
        <div className="flex gap-2">
          <button
            onClick={handleSaveNotes}
            disabled={!hasContent || isProcessing}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Notes
          </button>
          <button
            onClick={handleDownload}
            disabled={!hasContent}
            title="Download notes"
            className="px-3 py-2.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
        {!hasContent && (
          <p className="text-xs text-gray-400 text-center">Unmute your mic to capture notes</p>
        )}
      </div>
    </div>
  );
}
