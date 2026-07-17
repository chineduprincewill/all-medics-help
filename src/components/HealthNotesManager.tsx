import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { FileText, Plus, X, CreditCard as Edit2, Save, Mic, MicOff, Paperclip, Download, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';

interface AttachedFile {
  name: string;
  path: string;
  size: number;
  type: string;
  uploaded_at: string;
}

interface HealthNote {
  id: string;
  title: string;
  content: string;
  category?: string;
  attached_files: AttachedFile[];
  created_at: string;
  updated_at: string;
}

const CATEGORIES = [
  { value: 'general', label: 'General' },
  { value: 'symptom', label: 'Symptom' },
  { value: 'treatment', label: 'Treatment' },
  { value: 'medication', label: 'Medication' },
  { value: 'diet', label: 'Diet' },
];

const CATEGORY_COLORS: Record<string, string> = {
  symptom: 'bg-orange-100 text-orange-700',
  treatment: 'bg-blue-100 text-blue-700',
  medication: 'bg-teal-100 text-teal-700',
  diet: 'bg-green-100 text-green-700',
  general: 'bg-gray-100 text-gray-700',
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function HealthNotesManager() {
  const [healthNotes, setHealthNotes] = useState<HealthNote[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newNote, setNewNote] = useState({
    title: '',
    content: '',
    category: 'general',
  });
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  const [editNote, setEditNote] = useState({
    title: '',
    content: '',
    category: 'general',
  });
  const [editPendingFiles, setEditPendingFiles] = useState<File[]>([]);
  const [editCurrentFiles, setEditCurrentFiles] = useState<AttachedFile[]>([]);

  const [isListening, setIsListening] = useState(false);
  const [isEditListening, setIsEditListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const editRecognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadHealthNotes();
    initSpeechRecognition();
    return () => {
      recognitionRef.current?.stop();
      editRecognitionRef.current?.stop();
    };
  }, []);

  const initSpeechRecognition = () => {
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SpeechRecognition) return;

    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.onresult = (event: any) => {
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) final += event.results[i][0].transcript + ' ';
      }
      if (final) setNewNote(prev => ({ ...prev, content: prev.content + final }));
    };
    recognitionRef.current.onerror = (e: any) => {
      setIsListening(false);
      if (e.error !== 'no-speech' && e.error !== 'aborted') toast.error('Speech error: ' + e.error);
    };
    recognitionRef.current.onend = () => setIsListening(false);

    editRecognitionRef.current = new SpeechRecognition();
    editRecognitionRef.current.continuous = true;
    editRecognitionRef.current.interimResults = true;
    editRecognitionRef.current.onresult = (event: any) => {
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) final += event.results[i][0].transcript + ' ';
      }
      if (final) setEditNote(prev => ({ ...prev, content: prev.content + final }));
    };
    editRecognitionRef.current.onerror = () => setIsEditListening(false);
    editRecognitionRef.current.onend = () => setIsEditListening(false);
  };

  const loadHealthNotes = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase
        .from('health_notes')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      setHealthNotes((data || []).map(n => ({ ...n, attached_files: n.attached_files || [] })));
    } catch {
      toast.error('Failed to load health notes');
    } finally {
      setLoading(false);
    }
  };

  const uploadFiles = async (userId: string, noteId: string, files: File[]): Promise<AttachedFile[]> => {
    const uploaded: AttachedFile[] = [];
    for (const file of files) {
      const path = `${userId}/${noteId}/${Date.now()}_${file.name}`;
      const { error } = await supabase.storage.from('health-notes').upload(path, file);
      if (error) throw new Error(`Failed to upload ${file.name}: ${error.message}`);
      uploaded.push({
        name: file.name,
        path,
        size: file.size,
        type: file.type,
        uploaded_at: new Date().toISOString(),
      });
    }
    return uploaded;
  };

  const handleAddNote = async () => {
    if (!newNote.title || !newNote.content) {
      toast.error('Please enter a title and content');
      return;
    }
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: inserted, error: insertError } = await supabase
        .from('health_notes')
        .insert([{
          user_id: user.id,
          title: newNote.title,
          content: newNote.content,
          category: newNote.category,
          attached_files: [],
        }])
        .select()
        .single();

      if (insertError) throw insertError;

      let attachedFiles: AttachedFile[] = [];
      if (pendingFiles.length > 0) {
        setUploading(true);
        attachedFiles = await uploadFiles(user.id, inserted.id, pendingFiles);
        await supabase
          .from('health_notes')
          .update({ attached_files: attachedFiles })
          .eq('id', inserted.id);
        setUploading(false);
      }

      toast.success('Note added successfully');
      setShowAddModal(false);
      setNewNote({ title: '', content: '', category: 'general' });
      setPendingFiles([]);
      await loadHealthNotes();
    } catch (err: any) {
      toast.error(err.message || 'Failed to add note');
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  const handleUpdateNote = async (noteId: string) => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let newFiles: AttachedFile[] = [];
      if (editPendingFiles.length > 0) {
        setUploading(true);
        newFiles = await uploadFiles(user.id, noteId, editPendingFiles);
        setUploading(false);
      }

      const { error } = await supabase
        .from('health_notes')
        .update({
          title: editNote.title,
          content: editNote.content,
          category: editNote.category,
          attached_files: [...editCurrentFiles, ...newFiles],
          updated_at: new Date().toISOString(),
        })
        .eq('id', noteId);

      if (error) throw error;

      toast.success('Note updated successfully');
      setEditingNote(null);
      setEditPendingFiles([]);
      await loadHealthNotes();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update note');
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  const handleDeleteNote = async (noteId: string, files: AttachedFile[]) => {
    if (!confirm('Are you sure you want to delete this note?')) return;
    try {
      if (files.length > 0) {
        await supabase.storage.from('health-notes').remove(files.map(f => f.path));
      }
      const { error } = await supabase.from('health_notes').delete().eq('id', noteId);
      if (error) throw error;
      toast.success('Note deleted');
      await loadHealthNotes();
    } catch {
      toast.error('Failed to delete note');
    }
  };

  const handleRemoveAttachedFile = async (noteId: string, file: AttachedFile) => {
    try {
      await supabase.storage.from('health-notes').remove([file.path]);
      setEditCurrentFiles(prev => prev.filter(f => f.path !== file.path));
    } catch {
      toast.error('Failed to remove file');
    }
  };

  const handleDownloadFile = async (file: AttachedFile) => {
    try {
      const { data, error } = await supabase.storage.from('health-notes').download(file.path);
      if (error) throw error;
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download file');
    }
  };

  const startEditing = (note: HealthNote) => {
    setEditingNote(note.id);
    setEditNote({ title: note.title, content: note.content, category: note.category || 'general' });
    setEditCurrentFiles(note.attached_files || []);
    setEditPendingFiles([]);
  };

  const toggleListening = (forEdit = false) => {
    const ref = forEdit ? editRecognitionRef : recognitionRef;
    const isActive = forEdit ? isEditListening : isListening;
    const setActive = forEdit ? setIsEditListening : setIsListening;
    if (!ref.current) { toast.error('Speech recognition not supported'); return; }
    if (isActive) { ref.current.stop(); setActive(false); }
    else { ref.current.start(); setActive(true); toast.info('Listening... Speak now'); }
  };

  const handleFileSelect = (files: FileList | null, forEdit = false) => {
    if (!files) return;
    const arr = Array.from(files);
    const oversized = arr.filter(f => f.size > 10 * 1024 * 1024);
    if (oversized.length) { toast.error('Files must be under 10MB'); return; }
    if (forEdit) setEditPendingFiles(prev => [...prev, ...arr]);
    else setPendingFiles(prev => [...prev, ...arr]);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  const FileList = ({ files, onRemove, onDownload }: {
    files: AttachedFile[];
    onRemove?: (f: AttachedFile) => void;
    onDownload: (f: AttachedFile) => void;
  }) => (
    <div className="space-y-2">
      {files.map((file, i) => (
        <div key={i} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg border border-gray-200">
          <Paperclip className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <span className="text-sm text-gray-700 flex-1 truncate">{file.name}</span>
          <span className="text-xs text-gray-400 flex-shrink-0">{formatBytes(file.size)}</span>
          <button
            onClick={() => onDownload(file)}
            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </button>
          {onRemove && (
            <button
              onClick={() => onRemove(file)}
              className="p-1 text-red-500 hover:bg-red-50 rounded"
              title="Remove"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ))}
    </div>
  );

  const FileUploadZone = ({ pending, onAdd, onRemovePending, inputRef, forEdit = false }: {
    pending: File[];
    onAdd: (files: FileList | null) => void;
    onRemovePending: (index: number) => void;
    inputRef: React.RefObject<HTMLInputElement>;
    forEdit?: boolean;
  }) => (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.txt,.doc,.docx"
        className="hidden"
        onChange={e => onAdd(e.target.files)}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex items-center gap-2 px-3 py-2 border border-dashed border-gray-300 rounded-lg text-sm text-gray-600 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-colors w-full justify-center"
      >
        <Upload className="w-4 h-4" />
        Attach files (images, PDF, documents — max 10MB each)
      </button>
      {pending.length > 0 && (
        <div className="mt-2 space-y-1">
          {pending.map((f, i) => (
            <div key={i} className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg border border-blue-200">
              <Paperclip className="w-4 h-4 text-blue-400 flex-shrink-0" />
              <span className="text-sm text-blue-700 flex-1 truncate">{f.name}</span>
              <span className="text-xs text-blue-400">{formatBytes(f.size)}</span>
              <button
                onClick={() => onRemovePending(i)}
                className="p-1 text-red-400 hover:bg-red-50 rounded"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gray-100 rounded-lg">
            <FileText className="w-8 h-8 text-gray-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Health Notes</h2>
            <p className="text-gray-600">Keep personal health notes and observations</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" />
          Add Note
        </button>
      </div>

      <div className="space-y-4">
        {healthNotes.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Health Notes</h3>
            <p className="text-gray-600 mb-6">
              Create notes to track observations, questions, or important health information
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-5 h-5" />
              Add Your First Note
            </button>
          </div>
        )}

        {healthNotes.map((note) => (
          <div key={note.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            {editingNote === note.id ? (
              <div className="space-y-4">
                <input
                  type="text"
                  value={editNote.title}
                  onChange={e => setEditNote({ ...editNote, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-semibold"
                />
                <select
                  value={editNote.category}
                  onChange={e => setEditNote({ ...editNote, category: e.target.value })}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
                <div className="relative">
                  <textarea
                    value={editNote.content}
                    onChange={e => setEditNote({ ...editNote, content: e.target.value })}
                    rows={6}
                    className="w-full px-3 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => toggleListening(true)}
                    className={`absolute right-2 top-2 p-2 rounded-lg transition-colors ${isEditListening ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                    title={isEditListening ? 'Stop recording' : 'Voice input'}
                  >
                    {isEditListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                </div>

                {editCurrentFiles.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">Attached Files</p>
                    <FileList
                      files={editCurrentFiles}
                      onRemove={(f) => handleRemoveAttachedFile(note.id, f)}
                      onDownload={handleDownloadFile}
                    />
                  </div>
                )}

                <FileUploadZone
                  pending={editPendingFiles}
                  onAdd={(files) => handleFileSelect(files, true)}
                  onRemovePending={(i) => setEditPendingFiles(prev => prev.filter((_, idx) => idx !== i))}
                  inputRef={editFileInputRef}
                  forEdit
                />

                <div className="flex gap-2">
                  <button
                    onClick={() => handleUpdateNote(note.id)}
                    disabled={saving || uploading}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {uploading ? 'Uploading...' : saving ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    onClick={() => { setEditingNote(null); setEditPendingFiles([]); }}
                    className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex justify-between items-start">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <h3 className="text-xl font-semibold text-gray-900">{note.title}</h3>
                    {note.category && (
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${CATEGORY_COLORS[note.category] || CATEGORY_COLORS.general}`}>
                        {note.category}
                      </span>
                    )}
                    {note.attached_files?.length > 0 && (
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <Paperclip className="w-3 h-3" />
                        {note.attached_files.length} file{note.attached_files.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <p className="text-gray-700 whitespace-pre-wrap mb-3">{note.content}</p>
                  {note.attached_files?.length > 0 && (
                    <div className="mb-3">
                      <FileList files={note.attached_files} onDownload={handleDownloadFile} />
                    </div>
                  )}
                  <div className="text-xs text-gray-500">
                    Last updated: {format(parseISO(note.updated_at), 'MMM d, yyyy h:mm a')}
                  </div>
                </div>
                <div className="flex gap-2 ml-4 flex-shrink-0">
                  <button
                    onClick={() => startEditing(note)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                    title="Edit"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleDeleteNote(note.id, note.attached_files)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                    title="Delete"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Add Health Note</h2>
              <button
                onClick={() => { setShowAddModal(false); setPendingFiles([]); }}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input
                  type="text"
                  value={newNote.title}
                  onChange={e => setNewNote({ ...newNote, title: e.target.value })}
                  placeholder="e.g., Questions for Doctor, Diet Changes"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={newNote.category}
                  onChange={e => setNewNote({ ...newNote, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Content *</label>
                <div className="relative">
                  <textarea
                    value={newNote.content}
                    onChange={e => setNewNote({ ...newNote, content: e.target.value })}
                    rows={8}
                    placeholder="Write your health note here or use voice input..."
                    className="w-full px-3 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => toggleListening(false)}
                    className={`absolute right-2 top-2 p-2 rounded-lg transition-colors ${isListening ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                    title={isListening ? 'Stop recording' : 'Start voice input'}
                  >
                    {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">Click the microphone icon to use voice input</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Attachments (optional)</label>
                <FileUploadZone
                  pending={pendingFiles}
                  onAdd={(files) => handleFileSelect(files, false)}
                  onRemovePending={(i) => setPendingFiles(prev => prev.filter((_, idx) => idx !== i))}
                  inputRef={fileInputRef}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddNote}
                disabled={saving || uploading}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {uploading ? 'Uploading files...' : saving ? 'Saving...' : 'Add Note'}
              </button>
              <button
                onClick={() => { setShowAddModal(false); setPendingFiles([]); }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
