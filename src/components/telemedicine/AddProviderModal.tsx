import React, { useState, useEffect, useRef } from 'react';
import { X, Search, UserPlus, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useTelemedicineStore } from '../../store/telemedicineStore';
import { toast } from 'sonner';

interface Person {
  id: string;
  full_name: string;
  specialization?: string;
}

interface AddProviderModalProps {
  sessionId: string;
  existingParticipantIds: string[];
  onClose: () => void;
}

export function AddProviderModal({ sessionId, existingParticipantIds, onClose }: AddProviderModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Person[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);
  const { addParticipant } = useTelemedicineStore();

  useEffect(() => {
    inputRef.current?.focus();
    fetchProviders('');
  }, []);

  const fetchProviders = async (q: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, specialization')
        .eq('role', 'healthcare')
        .eq('account_status', 'active')
        .ilike('full_name', q ? `%${q}%` : '%')
        .order('full_name')
        .limit(50);
      if (error) throw error;
      setResults(data || []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => fetchProviders(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleAdd = async (person: Person) => {
    if (added.has(person.id) || existingParticipantIds.includes(person.id)) return;
    setAdding(person.id);
    try {
      const result = await addParticipant(sessionId, person.id, person.full_name);
      if (result) {
        setAdded(prev => new Set([...prev, person.id]));
        toast.success(`${person.full_name} added to session`);
      } else {
        toast.error('Failed to add provider');
      }
    } finally {
      setAdding(null);
    }
  };

  const formatId = (id: string) => `USR-${btoa(id).slice(0, 8).toUpperCase()}`;

  const isAlreadyIn = (id: string) => existingParticipantIds.includes(id) || added.has(id);

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[60]">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-900">Add Provider to Session</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
            <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search providers by name..."
              className="flex-1 text-sm outline-none bg-transparent"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
          {loading ? (
            <div className="py-8 text-center text-sm text-gray-400">Loading...</div>
          ) : results.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">No providers found</div>
          ) : (
            results.map(person => {
              const alreadyIn = isAlreadyIn(person.id);
              const isAdding = adding === person.id;
              return (
                <div key={person.id} className="flex items-center justify-between px-4 py-3 hover:bg-gray-50">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{person.full_name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs font-mono text-gray-400">{formatId(person.id)}</span>
                      {person.specialization && (
                        <span className="text-xs text-gray-500 truncate">· {person.specialization}</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleAdd(person)}
                    disabled={alreadyIn || isAdding}
                    className={`ml-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex-shrink-0 ${
                      alreadyIn
                        ? 'bg-green-50 text-green-700 cursor-default'
                        : isAdding
                        ? 'bg-blue-50 text-blue-400 cursor-wait'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {alreadyIn ? (
                      <><CheckCircle className="w-3.5 h-3.5" /> Added</>
                    ) : isAdding ? (
                      'Adding...'
                    ) : (
                      <><UserPlus className="w-3.5 h-3.5" /> Add</>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-gray-100">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
