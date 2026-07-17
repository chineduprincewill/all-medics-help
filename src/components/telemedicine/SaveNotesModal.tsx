import React, { useState } from 'react';
import { Save, X, FileText, Download } from 'lucide-react';
import { useTelemedicineStore } from '../../store/telemedicineStore';
import { toast } from 'sonner';

interface SaveNotesModalProps {
  sessionId: string;
  onClose: () => void;
}

export function SaveNotesModal({ sessionId, onClose }: SaveNotesModalProps) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const { sessionNotes, saveTranscriptNote } = useTelemedicineStore();

  const handleSave = async () => {
    if (!sessionNotes) return;
    setSaving(true);
    try {
      await saveTranscriptNote(sessionId, sessionNotes.transcript, sessionNotes.summary, sessionNotes.aiNotes);
      setSaved(true);
      toast.success('Session notes saved to health records');
    } catch {
      toast.error('Failed to save notes');
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = () => {
    if (!sessionNotes) return;
    const content = [
      'TELEMEDICINE SESSION NOTES',
      `Date: ${new Date().toLocaleString()}`,
      '',
      'TRANSCRIPT:',
      sessionNotes.transcript,
      '',
      'AI SUMMARY:',
      sessionNotes.summary,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `session-notes-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-[70]">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-900">Session Complete</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {sessionNotes ? (
            <>
              <p className="text-sm text-gray-600 mb-4">
                AI-generated notes are ready. Would you like to save them to the patient's health records?
              </p>

              <div className="bg-gray-50 rounded-lg p-4 mb-5 max-h-48 overflow-y-auto">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">AI Summary</p>
                <p className="text-sm text-gray-700 leading-relaxed">{sessionNotes.summary}</p>
              </div>

              {saved ? (
                <div className="flex items-center gap-2 justify-center py-3 bg-green-50 text-green-700 rounded-lg text-sm font-medium">
                  <Save className="w-4 h-4" />
                  Notes saved to health records
                </div>
              ) : (
                <div className="flex gap-3">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save to Health Records'}
                  </button>
                  <button
                    onClick={handleDownload}
                    className="px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    title="Download notes"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-600 text-center py-4">
              No notes were generated for this session. You can add notes manually from the self-care section.
            </p>
          )}
        </div>

        <div className="px-5 pb-5">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors"
          >
            Close Session
          </button>
        </div>
      </div>
    </div>
  );
}
