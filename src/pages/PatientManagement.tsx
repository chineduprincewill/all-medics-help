import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, User, FileText, ChevronRight, Activity } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Patient {
  id: string;
  full_name: string;
  date_of_birth: string | null;
  gender: string | null;
  created_at: string;
}

function getAge(dob: string | null): string {
  if (!dob) return '—';
  const diff = Date.now() - new Date(dob).getTime();
  const age = Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
  return `${age} yrs`;
}

const PatientManagement = () => {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm.trim().length >= 2) {
        searchPatients(searchTerm.trim());
      } else if (searchTerm.trim().length === 0 && hasSearched) {
        loadInitial();
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadInitial(); }, []);

  const loadInitial = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, date_of_birth, gender, created_at')
      .eq('role', 'customer')
      .order('full_name', { ascending: true })
      .limit(50);
    setPatients(data || []);
    setLoading(false);
    setHasSearched(false);
  };

  const searchPatients = async (q: string) => {
    setLoading(true);
    setHasSearched(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, date_of_birth, gender, created_at')
      .eq('role', 'customer')
      .ilike('full_name', `%${q}%`)
      .order('full_name', { ascending: true })
      .limit(50);
    setPatients(data || []);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-10">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Patient Health Records</h1>
          <p className="text-gray-500 mt-1.5">Search for any patient to view their complete health record</p>
        </div>

        {/* Search */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search patients by name..."
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent bg-gray-50"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              autoFocus
            />
          </div>
          {searchTerm.length > 0 && searchTerm.length < 2 && (
            <p className="text-xs text-gray-400 mt-2 ml-1">Type at least 2 characters to search</p>
          )}
        </div>

        {/* Patient list */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700">
              {hasSearched ? `Search results (${patients.length})` : `All Patients (${patients.length}${patients.length === 50 ? '+' : ''})`}
            </h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-teal-500 border-t-transparent" />
            </div>
          ) : patients.length === 0 ? (
            <div className="text-center py-16">
              <User className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-500">No patients found</p>
              {searchTerm && <p className="text-sm text-gray-400 mt-1">Try a different search term</p>}
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {patients.map(p => (
                <button
                  key={p.id}
                  onClick={() => navigate(`/patient/${p.id}`)}
                  className="w-full flex items-center gap-4 px-6 py-4 hover:bg-teal-50/40 transition-colors text-left group"
                >
                  <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 font-semibold text-sm flex items-center justify-center flex-shrink-0">
                    {p.full_name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 group-hover:text-teal-700 transition-colors">{p.full_name}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-gray-400 font-mono">USR-{btoa(p.id).slice(0, 8).toUpperCase()}</span>
                      {p.date_of_birth && (
                        <span className="text-xs text-gray-500">{getAge(p.date_of_birth)}</span>
                      )}
                      {p.gender && (
                        <span className="text-xs text-gray-400 capitalize">{p.gender}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-teal-600 font-medium group-hover:gap-3 transition-all">
                    <FileText className="w-4 h-4" />
                    <span>View PHR</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {!loading && patients.length === 50 && (
          <p className="text-xs text-center text-gray-400 mt-3">Showing first 50 results. Use search to narrow down.</p>
        )}
      </div>
    </div>
  );
};

export default PatientManagement;
