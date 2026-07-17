import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { toast } from 'sonner';
import { ClipboardCheck, UserPlus, Activity, Clock, CheckCircle, AlertCircle, Calendar, Plus, Search, X, ChevronUp, ChevronDown, Link, Play, RotateCcw, Flag, ChevronDown as ChevronExpand, Pencil, Save, Eye, ArrowRight, FileText, Mic, MicOff, XCircle, Upload, Trash2, Image as ImageIcon } from 'lucide-react';

// ─── Speech-to-text hook ──────────────────────────────────────────────────────

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

function useSpeechToText(onResult: (transcript: string) => void) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const SpeechRecognition = typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

  const supported = !!SpeechRecognition;

  const start = () => {
    if (!SpeechRecognition || listening) return;
    const r = new SpeechRecognition();
    r.continuous = true;
    r.interimResults = false;
    r.lang = 'en-US';
    r.onresult = (e: any) => {
      const transcript = Array.from(e.results as SpeechRecognitionResultList)
        .slice(e.resultIndex)
        .map((res: SpeechRecognitionResult) => res[0].transcript)
        .join(' ');
      onResult(transcript);
    };
    r.onerror = () => { setListening(false); };
    r.onend = () => { setListening(false); };
    recognitionRef.current = r;
    r.start();
    setListening(true);
  };

  const stop = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const toggle = () => listening ? stop() : start();

  return { listening, toggle, supported };
}

// ─── Mic button component ─────────────────────────────────────────────────────

function MicButton({ value, onChange, className = '' }: { value: string; onChange: (v: string) => void; className?: string }) {
  const { listening, toggle, supported } = useSpeechToText((transcript) => {
    onChange((value ? value + ' ' : '') + transcript);
  });

  if (!supported) return null;

  return (
    <button
      type="button"
      onMouseDown={e => e.preventDefault()}
      onClick={toggle}
      title={listening ? 'Stop dictation' : 'Dictate text'}
      className={`flex-shrink-0 p-1.5 rounded-lg transition-all ${listening
        ? 'bg-red-100 text-red-600 hover:bg-red-200 animate-pulse'
        : 'bg-gray-100 text-gray-400 hover:bg-blue-50 hover:text-blue-600'
      } ${className}`}
    >
      {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
    </button>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface LabTestRequest {
  id: string;
  category: string;
  name: string;
  status: 'pending' | 'resulted' | 'cancelled';
  result_value?: string;
  reference_range?: string;
  result_notes?: string;
  resulted_at?: string;
}

interface PrescriptionItem {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  route: string;
  start_date: string;
  end_date?: string;
  prescribed_by?: string;
  refills_remaining?: number;
  notes?: string;
  status: 'pending' | 'collected' | 'cancelled';
  collected_at?: string;
  medication_id?: string;
}

interface ServiceData {
  bp?: string; pulse?: string; temp?: string; spo2?: string; weight?: string; height?: string;
  chief_complaint?: string; symptoms?: string; diagnosis?: string;
  lab_tests?: string;
  lab_requests?: LabTestRequest[];
  lab_notes?: string;
  medications?: string;
  prescription_items?: PrescriptionItem[];
  prescription_notes?: string;
  procedure_name?: string;
  sample_type?: string; collection_site?: string;
  collection_date?: string; collection_time?: string;
  container_type?: string; preservative?: string; collection_quantity?: string;
  destination?: string;
  sample_count?: string;
  // Medical Transport
  mt_priority?: 'Emergency' | 'Non-emergency';
  mt_transporter_id?: string;
  mt_transporter_name?: string;
  mt_transporter_phone?: string;
  mt_transporter_email?: string;
  mt_departure_point?: string;
  mt_departure_date?: string;
  mt_departure_time?: string;
  mt_vehicle_info?: string;
  mt_destination_name?: string;
  mt_destination_type?: 'Drop-off' | 'Pick-up';
  mt_duration_end_date?: string;
  mt_duration_end_time?: string;
  mt_receiver_name?: string;
  mt_receiver_phone?: string;
  mt_receiver_email?: string;
  mt_what_transported?: 'Sample' | 'Patient' | 'Medication/Medical Supplies' | 'Health Food' | '';
  mt_item_name?: string;
  mt_item_temp?: string;
  mt_item_container?: string;
  mt_item_preservative?: string;
  mt_item_quantity?: string;
  mt_tracking_id?: string;
  mt_arrival_date?: string;
  mt_arrival_time?: string;
  mt_arrival_condition?: 'Satisfactory/Accepted' | 'Unsatisfactory/Rejected' | '';
  mt_status?: 'Not Started' | 'In-progress' | 'Cancelled' | 'Pending Confirmation' | 'Arrived/Delivered' | 'Disputed';
  mt_confirmed_at?: string;
  mt_disputed_at?: string;
  // Hospital Admission & Discharge
  admission_notes?: string;
  admission_date?: string;
  discharge_notes?: string;
  discharge_date?: string;
  admission_status?: 'admitted' | 'discharged';
  // Procedure files
  procedure_files?: { path: string; name: string; mime: string; url: string }[];
  notes?: string;
}

// ─── Lab test catalog ─────────────────────────────────────────────────────────

const LAB_CATALOG: Record<string, string[]> = {
  Haematology: [
    'Full Blood Count (FBC)', 'Haemoglobin (Hb)', 'Packed Cell Volume (PCV)',
    'White Blood Cell Count (WBC)', 'Differential White Cell Count', 'Platelet Count',
    'Erythrocyte Sedimentation Rate (ESR)', 'Peripheral Blood Film', 'Reticulocyte Count',
    'Prothrombin Time (PT)', 'Activated Partial Thromboplastin Time (APTT)',
    'International Normalised Ratio (INR)', 'D-Dimer', 'Fibrinogen',
    'Blood Group & Rhesus Factor', 'Cross-Match', 'Coombs Test (Direct & Indirect)',
    'Sickle Cell Test', 'Haemoglobin Electrophoresis', 'Glucose-6-Phosphate Dehydrogenase (G6PD)',
  ],
  Parasitology: [
    'Malaria Rapid Diagnostic Test (RDT)', 'Malaria Microscopy (Thick & Thin Film)',
    'Stool Microscopy (Ova & Cysts)', 'Stool Culture', 'Occult Blood in Stool',
    'Urine Microscopy (M/C/S)', 'Urinalysis (Dipstick)', 'Filarial Blood Film',
    'Skin Snip (Onchocerciasis)', 'Trypanosomiasis Screen',
    'Schistosomiasis Serology', 'Toxoplasmosis IgG/IgM', 'Giardia Antigen (Stool)',
    'Cryptosporidium Antigen (Stool)', 'Leishmania RDT',
  ],
  'Clinical Chemistry': [
    'Fasting Blood Glucose (FBG)', 'Random Blood Glucose (RBG)', 'HbA1c',
    'Oral Glucose Tolerance Test (OGTT)', 'Serum Electrolytes (Na, K, Cl, HCO3)',
    'Urea & Electrolytes (U&E)', 'Serum Creatinine', 'Blood Urea Nitrogen (BUN)',
    'eGFR (estimated GFR)', 'Uric Acid', 'Liver Function Tests (LFTs)',
    'Alanine Aminotransferase (ALT)', 'Aspartate Aminotransferase (AST)',
    'Alkaline Phosphatase (ALP)', 'Gamma-Glutamyl Transferase (GGT)',
    'Total Bilirubin', 'Direct Bilirubin', 'Total Protein', 'Albumin',
    'Serum Amylase', 'Serum Lipase', 'Serum Calcium', 'Serum Phosphate',
    'Serum Magnesium', 'Serum Iron', 'Total Iron Binding Capacity (TIBC)',
    'Serum Ferritin', 'Lipid Profile (Total Cholesterol, HDL, LDL, Triglycerides)',
    'Total Cholesterol', 'HDL Cholesterol', 'LDL Cholesterol', 'Triglycerides',
    'C-Reactive Protein (CRP)', 'Procalcitonin',
    'Thyroid Function Tests (TFTs)', 'TSH', 'Free T3', 'Free T4',
    'Serum Cortisol', 'ACTH', 'Growth Hormone', 'Prolactin',
    'FSH', 'LH', 'Testosterone', 'Oestradiol', 'Progesterone',
    'Beta-HCG (Pregnancy Test)', 'Serum PSA', 'CEA', 'AFP', 'CA-125', 'CA 19-9',
    'Troponin I / Troponin T', 'CK-MB', 'BNP / NT-proBNP', 'Myoglobin',
    'Lactate', 'Arterial Blood Gas (ABG)', 'Venous Blood Gas (VBG)',
    'Serum Lactate Dehydrogenase (LDH)', 'Serum Protein Electrophoresis',
    'Serum Vitamin B12', 'Serum Folate', 'Serum Vitamin D (25-OH)',
  ],
  Virology: [
    'HIV 1 & 2 Antibody (RDT)', 'HIV PCR (Viral Load)', 'HIV CD4 Count',
    'Hepatitis B Surface Antigen (HBsAg)', 'Hepatitis B Surface Antibody (Anti-HBs)',
    'Hepatitis B Core Antibody (Anti-HBc)', 'Hepatitis B e-Antigen (HBeAg)',
    'Hepatitis B Viral Load (HBV DNA PCR)', 'Hepatitis C Antibody (Anti-HCV)',
    'Hepatitis C Viral Load (HCV RNA PCR)', 'Hepatitis A IgM/IgG',
    'Hepatitis E IgM/IgG', 'SARS-CoV-2 Antigen (RDT)', 'SARS-CoV-2 PCR',
    'Influenza A & B (RDT)', 'Influenza A & B PCR', 'RSV Antigen/PCR',
    'Dengue NS1 Antigen', 'Dengue IgM/IgG', 'Yellow Fever IgM',
    'Lassa Fever PCR', 'Ebola PCR', 'Monkeypox PCR',
    'CMV IgM/IgG', 'EBV (Monospot / VCA IgM)', 'HSV 1 & 2 IgM/IgG',
    'Varicella Zoster IgM/IgG', 'Rubella IgM/IgG', 'Measles IgM',
    'Mumps IgM/IgG', 'HPV PCR', 'HTLV I & II',
  ],
  Bacteriology: [
    'Blood Culture & Sensitivity', 'Urine Culture & Sensitivity (C&S)',
    'Sputum Culture & Sensitivity', 'Wound Swab Culture & Sensitivity',
    'HVS (High Vaginal Swab) Culture', 'Urethral Swab Culture',
    'Stool Culture & Sensitivity', 'CSF Culture & Sensitivity',
    'Throat Swab Culture', 'Ear Swab Culture', 'Eye Swab Culture',
    'Sputum AFB Smear (Ziehl-Neelsen)', 'Sputum AFB Culture (TB)',
    'GeneXpert MTB/RIF (TB PCR)', 'Tuberculin Skin Test (Mantoux)',
    'H. pylori Stool Antigen', 'H. pylori Urea Breath Test',
    'H. pylori IgG Serology', 'MRSA Nasal Swab Screen',
    'Clostridium difficile Toxin', 'Brucella Serology',
    'Widal Test (Typhoid Serology)', 'Salmonella Culture',
    'Gonorrhoea NAAT / PCR', 'Chlamydia NAAT / PCR',
    'Syphilis TPHA / RPR', 'Syphilis FTA-ABS',
    'Listeria PCR', 'Legionella Urinary Antigen', 'Pneumococcal Urinary Antigen',
  ],
  Serology: [
    'Antinuclear Antibody (ANA)', 'Anti-dsDNA Antibody', 'Anti-Smith Antibody',
    'Anti-Ro (SSA) / Anti-La (SSB)', 'Anti-Scl-70', 'Anti-Jo-1',
    'Rheumatoid Factor (RF)', 'Anti-CCP Antibody', 'ANCA (P-ANCA / C-ANCA)',
    'Complement C3 & C4', 'Anti-Phospholipid Antibodies (APLA)',
    'Anti-Cardiolipin IgG/IgM', 'Lupus Anticoagulant',
    'Anti-Thyroid Peroxidase (Anti-TPO)', 'Anti-Thyroglobulin',
    'Anti-TSH Receptor (TRAB)', 'Anti-Mitochondrial Antibody (AMA)',
    'Anti-Smooth Muscle Antibody (ASMA)', 'Anti-LKM Antibody',
    'Immunoglobulins (IgG, IgA, IgM)', 'Total IgE', 'Specific IgE (Allergy Panel)',
    'ASO Titre (Antistreptolysin O)', 'C-ANCA / PR3',
    'Cryoglobulins', 'Protein C / Protein S',
    'Factor V Leiden', 'Anti-thrombin III',
    'Folate Receptor Antibody Test',
  ],
  Histology: [
    'Fine Needle Aspiration Cytology (FNAC)', 'Trucut Biopsy — Histopathology',
    'Excision Biopsy — Histopathology', 'Endoscopic Biopsy — Histopathology',
    'Bone Marrow Biopsy', 'Bone Marrow Aspirate', 'Liver Biopsy',
    'Renal Biopsy', 'Skin Biopsy', 'Cervical Biopsy', 'Cervical Smear (Pap Smear)',
    'Cervical Liquid-Based Cytology (LBC)', 'Bronchial Biopsy',
    'Colonic Biopsy', 'Gastric Biopsy', 'Pleural Biopsy',
    'Lymph Node Biopsy', 'Prostate Biopsy', 'Placenta Histology',
  ],
  Microbiology: [
    'Nasal Swab (General)', 'Conjunctival Swab', 'Peritoneal Fluid C&S',
    'Pleural Fluid C&S', 'Synovial Fluid C&S', 'Ascitic Fluid C&S',
    'Fungal Culture (Skin / Nails / Hair)', 'Candida Culture',
    'Aspergillus Galactomannan', 'Beta-D-Glucan', 'Cryptococcal Antigen',
    'Malassezia Microscopy', 'KOH Preparation (Fungal Elements)',
  ],
  'Immunology / Point-of-Care': [
    'Rapid Plasma Reagin (RPR) — Syphilis Screen',
    'VDRL', 'Rapid Strep A Test', 'Rapid Malaria Combo (Pf/Pan)',
    'Rapid HIV Combo Ag/Ab', 'Rapid HBsAg', 'Rapid HCV',
    'COVID-19 Rapid Ag', 'Urine Pregnancy Test (hCG)',
    'Ferritin Rapid Test', 'Troponin Rapid Test',
    'CRP Rapid Test', 'D-Dimer Rapid Test',
  ],
  Endocrinology: [
    'Fasting Insulin', 'C-Peptide', 'HOMA-IR',
    'Adrenal Androgens (DHEA-S)', '17-OH Progesterone',
    'Parathyroid Hormone (PTH)', 'Calcitonin',
    'Renin & Aldosterone', 'Cortisol (AM / PM)', 'Low-Dose Dexamethasone Suppression Test',
    'ACTH Stimulation Test', 'IGF-1',
  ],
  'Urine & Fluid Analysis': [
    'Urinalysis — Full (Dipstick + Microscopy)', 'Urine Protein:Creatinine Ratio',
    'Urine Albumin:Creatinine Ratio (ACR)', '24-Hour Urine Protein',
    '24-Hour Urine Creatinine Clearance', 'Urine Microalbumin',
    'Urine Sodium / Potassium', 'Urine Uric Acid',
    'CSF Analysis (Glucose, Protein, Cells, Culture)',
    'Pleural Fluid Analysis', 'Ascitic Fluid Analysis', 'Synovial Fluid Analysis',
    'Semen Analysis', 'Amniotic Fluid Analysis',
  ],
};

interface WorkflowService {
  id: string;
  name: string;
  status: 'pending' | 'done';
  depends_on: string[];
  data: ServiceData;
  // Care plan fields per service
  goal?: string;
  due_date?: string;
  follow_up_date?: string;
  additional_notes?: string;
  care_plan_status?: 'not_started' | 'in_progress' | 'completed' | 'cancelled';
  completed_at?: string;
}

interface PatientWorkflow {
  id: string;
  patient_id: string;
  provider_id: string;
  visit_type: string;
  status: string;
  priority: string;
  chief_complaint: string;
  vital_signs: Record<string, string>;
  symptoms: string;
  diagnosis: string;
  treatment_plan: string;
  medications_prescribed: string;
  lab_tests_ordered: string;
  follow_up_date: string;
  notes: string;
  services: WorkflowService[];
  created_at: string;
  updated_at: string;
  care_plan_id: string | null;
  profiles: { full_name: string };
  providers?: { full_name: string };
}

interface PatientOption { id: string; full_name: string; }

// ─── Constants ────────────────────────────────────────────────────────────────

const VISIT_TYPES = ['Consultation','General Checkup','Follow-up','Emergency','Specialist','Lab Test','Procedure'] as const;

const SERVICE_CATALOG = [
  'Check Vital Signs','Initial Consultation','Order Laboratory Tests','Collect Samples',
  'Medical Transport','Prescribe Medications','Procedure',
  'Hospital Admission and Discharge','Follow-up Consultation',
] as const;

const PRIORITY_LEVELS = ['low','medium','high'] as const;

const CARE_PLAN_STATUSES = ['not_started','in_progress','completed','cancelled'] as const;

const DEFAULT_FORM = {
  patient_id: '', visit_type: '', priority: 'medium' as typeof PRIORITY_LEVELS[number],
  services: [] as WorkflowService[],
};

function uid() { return Math.random().toString(36).slice(2,10); }

// ─── Patient combobox ─────────────────────────────────────────────────────────

function PatientCombobox({ patients, value, onChange }: { patients: PatientOption[]; value: string; onChange: (id: string) => void; }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = patients.find(p => p.id === value);
  const filtered = query ? patients.filter(p => p.full_name.toLowerCase().includes(query.toLowerCase())) : patients;

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div ref={ref} className="relative">
      <div className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm flex items-center gap-2 cursor-pointer focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 bg-white" onClick={() => setOpen(o => !o)}>
        <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
        <input type="text" className="flex-1 outline-none bg-transparent placeholder-gray-400"
          placeholder={selected ? selected.full_name : 'Search client...'}
          value={open ? query : (selected ? selected.full_name : '')}
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => { setQuery(''); setOpen(true); }} />
        {value && <button type="button" onClick={e => { e.stopPropagation(); onChange(''); setQuery(''); }} className="text-gray-400 hover:text-gray-600"><X className="w-3.5 h-3.5" /></button>}
      </div>
      {open && (
        <div className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-52 overflow-y-auto">
          {filtered.length === 0
            ? <p className="px-4 py-3 text-sm text-gray-400">No clients found</p>
            : filtered.map(p => (
                <button key={p.id} type="button"
                  className={`w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 transition-colors ${value === p.id ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-800'}`}
                  onClick={() => { onChange(p.id); setOpen(false); setQuery(''); }}>
                  {p.full_name}
                </button>
              ))
          }
        </div>
      )}
    </div>
  );
}

// ─── Lab Test Form ────────────────────────────────────────────────────────────

const ALL_LAB_TESTS = Object.entries(LAB_CATALOG).flatMap(([cat, tests]) =>
  tests.map(name => ({ category: cat, name }))
);

function LabTestForm({
  data,
  onChange,
  onSaveResults,
}: {
  data: ServiceData;
  onChange: (patch: Partial<ServiceData>) => void;
  onSaveResults: () => void;
}) {
  const requests: LabTestRequest[] = data.lab_requests ?? [];
  const [search, setSearch] = useState('');
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);

  const filtered = search.trim().length > 1
    ? ALL_LAB_TESTS.filter(t =>
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.category.toLowerCase().includes(search.toLowerCase())
      )
    : ALL_LAB_TESTS;

  const alreadyAdded = (name: string) => requests.some(r => r.name === name && r.status !== 'cancelled');

  const addTest = (category: string, name: string) => {
    const newReq: LabTestRequest = { id: uid(), category, name, status: 'pending' };
    onChange({ lab_requests: [...requests, newReq] });
    setSearch('');
  };

  const cancelTest = (id: string) => {
    onChange({ lab_requests: requests.map(r => r.id === id ? { ...r, status: 'cancelled' } : r) });
    if (expandedId === id) setExpandedId(null);
  };

  const updateResult = (id: string, patch: Partial<LabTestRequest>) => {
    onChange({
      lab_requests: requests.map(r => r.id === id
        ? { ...r, ...patch, status: patch.result_value !== undefined ? 'resulted' : r.status }
        : r
      ),
    });
  };

  const active = requests.filter(r => r.status !== 'cancelled');
  const cancelled = requests.filter(r => r.status === 'cancelled');
  const resulted = active.filter(r => r.status === 'resulted').length;

  const catGroups: Record<string, typeof filtered> = {};
  for (const t of filtered) {
    if (!catGroups[t.category]) catGroups[t.category] = [];
    catGroups[t.category].push(t);
  }

  return (
    <div className="space-y-4">
      {/* Add from catalog */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Test Requests</p>
          <button
            type="button"
            onClick={() => { setCatalogOpen(o => !o); setTimeout(() => searchRef.current?.focus(), 50); }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Lab Test
          </button>
        </div>

        {/* Catalog dropdown */}
        {catalogOpen && (
          <div className="mb-3 border border-blue-200 rounded-xl bg-white shadow-lg overflow-hidden">
            <div className="p-3 border-b border-gray-100 bg-gray-50 flex items-center gap-2">
              <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search test name or category..."
                className="flex-1 text-sm outline-none bg-transparent placeholder-gray-400"
              />
              <button type="button" onClick={() => { setCatalogOpen(false); setSearch(''); }}>
                <X className="w-4 h-4 text-gray-400 hover:text-gray-600" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto">
              {Object.entries(catGroups).map(([cat, tests]) => (
                <div key={cat}>
                  <p className="px-3 py-1.5 text-xs font-semibold text-gray-500 bg-gray-50 sticky top-0 border-b border-gray-100 uppercase tracking-wide">{cat}</p>
                  {tests.map(t => {
                    const added = alreadyAdded(t.name);
                    return (
                      <button
                        key={t.name}
                        type="button"
                        disabled={added}
                        onClick={() => !added && addTest(t.category, t.name)}
                        className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between gap-2 transition-colors ${added ? 'text-gray-300 cursor-default bg-white' : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'}`}
                      >
                        <span>{t.name}</span>
                        {added && <span className="text-xs text-gray-300">Added</span>}
                        {!added && <Plus className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ))}
              {Object.keys(catGroups).length === 0 && (
                <p className="text-sm text-gray-400 text-center py-6">No tests match your search.</p>
              )}
            </div>
          </div>
        )}

        {/* Active test request list */}
        {active.length === 0 ? (
          <div className="border-2 border-dashed border-gray-200 rounded-xl py-6 text-center">
            <p className="text-sm text-gray-400">No tests requested yet. Click <strong>Add Lab Test</strong> to begin.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Progress summary */}
            <div className="flex items-center gap-3 text-xs text-gray-500 mb-1">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
                {resulted} resulted
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-yellow-400 inline-block" />
                {active.length - resulted} pending
              </span>
            </div>

            {active.map(req => {
              const isExpanded = expandedId === req.id;
              const isResulted = req.status === 'resulted';
              return (
                <div key={req.id} className={`rounded-xl border transition-all ${isResulted ? 'border-green-200 bg-green-50/40' : isExpanded ? 'border-blue-200 bg-blue-50/30' : 'border-gray-200 bg-white'}`}>
                  {/* Row */}
                  <div className="flex items-center gap-2.5 px-3 py-2.5">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isResulted ? 'bg-green-500' : 'bg-yellow-400'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 leading-tight">{req.name}</p>
                      <p className="text-xs text-gray-400">{req.category}</p>
                    </div>
                    {isResulted && req.result_value && (
                      <span className="text-xs font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full truncate max-w-[100px]">{req.result_value}</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : req.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      title={isResulted ? 'Edit result' : 'Enter result'}
                    >
                      <ChevronExpand className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelTest(req.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      title="Cancel this test"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Result entry form */}
                  {isExpanded && (
                    <div className="px-3 pb-3 border-t border-gray-100 pt-3 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Result Value</label>
                          <input
                            type="text"
                            value={req.result_value ?? ''}
                            onChange={e => updateResult(req.id, { result_value: e.target.value })}
                            placeholder="e.g. 14.2 g/dL, Positive, Normal"
                            className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Reference Range <span className="text-gray-400 font-normal">(optional)</span></label>
                          <input
                            type="text"
                            value={req.reference_range ?? ''}
                            onChange={e => updateResult(req.id, { reference_range: e.target.value })}
                            placeholder="e.g. 12.0–16.0 g/dL"
                            className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-gray-600 mb-1">Result Notes <span className="text-gray-400 font-normal">(optional)</span></label>
                          <input
                            type="text"
                            value={req.result_notes ?? ''}
                            onChange={e => updateResult(req.id, { result_notes: e.target.value })}
                            placeholder="Interpretation, flags, or lab comments..."
                            className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => { setExpandedId(null); onSaveResults(); }}
                          disabled={!req.result_value?.trim()}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          <Save className="w-3 h-3" />
                          Save Result
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Cancelled tests (collapsed) */}
        {cancelled.length > 0 && (
          <details className="mt-2">
            <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600 select-none">
              {cancelled.length} cancelled test{cancelled.length > 1 ? 's' : ''}
            </summary>
            <div className="mt-1 space-y-1 pl-2">
              {cancelled.map(r => (
                <div key={r.id} className="flex items-center gap-2 text-xs text-gray-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-300 flex-shrink-0" />
                  <span className="line-through">{r.name}</span>
                  <span className="text-gray-300">({r.category})</span>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>

      {/* Global lab notes */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Lab Order Notes <span className="text-gray-400 font-normal">(clinical indication, fasting requirements, etc.)</span></label>
        <div className="flex items-start gap-1.5">
          <textarea
            rows={2}
            value={data.lab_notes ?? ''}
            onChange={e => onChange({ lab_notes: e.target.value })}
            placeholder="Clinical indication or special instructions for the laboratory..."
            className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none bg-gray-50"
          />
          <MicButton
            value={data.lab_notes ?? ''}
            onChange={v => onChange({ lab_notes: v })}
            className="mt-1"
          />
        </div>
      </div>
    </div>
  );
}

// ─── Medical Transport Form ───────────────────────────────────────────────────

interface TransporterOption { id: string; full_name: string; phone?: string; email?: string; }

function MedicalTransportForm({
  data,
  onChange,
  onSave,
  isCustomerView = false,
  workflowId = '',
}: {
  data: ServiceData;
  onChange: (patch: Partial<ServiceData>) => void;
  onSave?: () => void;
  isCustomerView?: boolean;
  workflowId?: string;
}) {
  const set = (patch: Partial<ServiceData>) => onChange({ ...data, ...patch });

  const [transporters, setTransporters] = useState<TransporterOption[]>([]);
  const [transporterQuery, setTransporterQuery] = useState('');
  const [transporterOpen, setTransporterOpen] = useState(false);
  const transporterRef = useRef<HTMLDivElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [disputing, setDisputing] = useState(false);

  // Set tracking ID on first render if missing
  useEffect(() => {
    if (!data.mt_tracking_id) {
      const id = 'MT-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2,6).toUpperCase();
      set({ mt_tracking_id: id });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-confirm after 15 days in Pending Confirmation state
  useEffect(() => {
    if (data.mt_status === 'Pending Confirmation' && data.mt_arrival_date) {
      const saved = new Date(data.mt_arrival_date);
      const diff = (Date.now() - saved.getTime()) / (1000 * 60 * 60 * 24);
      if (diff >= 15) {
        set({ mt_status: 'Arrived/Delivered', mt_confirmed_at: new Date().toISOString() });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.mt_status, data.mt_arrival_date]);

  // Close transporter dropdown on outside click
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (transporterRef.current && !transporterRef.current.contains(e.target as Node)) setTransporterOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Fetch medical transportation providers with phone + email
  useEffect(() => {
    supabase
      .from('profiles')
      .select(`
        id, full_name, professional_email,
        phone_numbers(phone_number, is_primary)
      `)
      .eq('role', 'healthcare')
      .then(({ data: rows }) => {
        if (!rows) return;
        const all: TransporterOption[] = (rows as any[]).map(r => {
          const primaryPhone = (r.phone_numbers as any[] ?? []).find((p: any) => p.is_primary)?.phone_number
            ?? (r.phone_numbers as any[] ?? [])[0]?.phone_number ?? '';
          return { id: r.id, full_name: r.full_name, phone: primaryPhone, email: r.professional_email ?? '' };
        });
        setTransporters(all);
      });
  }, []);

  const filteredTransporters = transporterQuery
    ? transporters.filter(t => t.full_name.toLowerCase().includes(transporterQuery.toLowerCase()))
    : transporters;

  const selectedTransporter = transporters.find(t => t.id === data.mt_transporter_id);

  // Core fields that determine In-progress status — computed BEFORE deriving mt_status
  const coreFieldsFilled =
    !!data.mt_priority &&
    !!data.mt_transporter_name &&
    !!data.mt_departure_point &&
    !!data.mt_destination_name;

  // Derive the effective status: never show In-progress unless core fields are actually filled.
  // This guards against stale 'In-progress' values written by earlier code before the save button existed.
  const storedStatus = data.mt_status ?? 'Not Started';
  const mt_status: NonNullable<ServiceData['mt_status']> = (
    storedStatus === 'In-progress' && !coreFieldsFilled ? 'Not Started' : storedStatus
  ) as NonNullable<ServiceData['mt_status']>;

  // Determine status color
  const statusColor: Record<string, string> = {
    'Not Started': 'bg-gray-100 text-gray-500',
    'In-progress': 'bg-blue-100 text-blue-700',
    'Cancelled': 'bg-gray-200 text-gray-500',
    'Pending Confirmation': 'bg-amber-100 text-amber-700',
    'Arrived/Delivered': 'bg-green-100 text-green-700',
    'Disputed': 'bg-red-100 text-red-700',
  };

  const iField = (label: string, key: keyof ServiceData, placeholder: string, type: React.HTMLInputTypeAttribute = 'text', required = false) => (
    <div key={key as string}>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}{required && <span className="text-red-400 ml-0.5">*</span>}</label>
      <div className="flex gap-1.5 items-center">
        <input type={type} value={(data[key] as string) ?? ''} onChange={e => set({ [key]: e.target.value })}
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
        {type === 'text' || type === 'tel' || type === 'email'
          ? <MicButton value={(data[key] as string) ?? ''} onChange={v => set({ [key]: v })} />
          : null}
      </div>
    </div>
  );

  const handleConfirm = async () => {
    setConfirming(true);
    set({ mt_status: 'Arrived/Delivered', mt_confirmed_at: new Date().toISOString() });
    setConfirming(false);
    toast.success('Transport confirmed as Arrived/Delivered');
  };

  const handleDispute = () => {
    set({ mt_status: 'Disputed', mt_disputed_at: new Date().toISOString() });
    toast.info('Redirecting to File a Regulatory Complaint...');
    // Navigate to self-care regulatory complaints with MT tracking ID pre-filled as reference
    window.location.href = `/self-care?tab=regulatory-complaints&ref=${encodeURIComponent(data.mt_tracking_id || '')}&transporter=${encodeURIComponent(data.mt_transporter_name || '')}&wf=${encodeURIComponent(workflowId || '')}&svc=${encodeURIComponent('medical-transport')}`;
  };

  const handleSave = () => {
    // Upgrade to In-progress only if core fields are filled
    const newStatus = (mt_status === 'Not Started' && coreFieldsFilled) ? 'In-progress' : mt_status;
    onChange({ ...data, mt_status: newStatus });
    onSave?.();
    toast.success('Transport details saved');
  };

  const canSetPending = !!(data.mt_arrival_date && data.mt_arrival_time && data.mt_arrival_condition) &&
    mt_status === 'In-progress';

  const handleSaveArrival = () => {
    onChange({ ...data, mt_status: 'Pending Confirmation' });
    onSave?.();
    toast.success('Arrival details saved — status set to Pending Confirmation');
  };

  return (
    <div className="space-y-4 mt-3">
      {/* Status badge */}
      <div className="flex items-center justify-between">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor[mt_status] ?? 'bg-gray-100 text-gray-500'}`}>
          {mt_status}
        </span>
        {data.mt_tracking_id && (
          <span className="text-xs text-gray-400 font-mono">ID: {data.mt_tracking_id}</span>
        )}
      </div>

      {/* Provider & Priority section */}
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Priority & Transporter</p>

      {/* Priority */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Priority</label>
        <div className="flex gap-3">
          {(['Emergency', 'Non-emergency'] as const).map(p => (
            <button key={p} type="button"
              onClick={() => set({ mt_priority: p })}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${data.mt_priority === p
                ? p === 'Emergency' ? 'bg-red-600 border-red-600 text-white' : 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Transporter search/select */}
      <div ref={transporterRef} className="relative">
        <label className="block text-xs font-medium text-gray-600 mb-1">Transporter Name</label>
        <div className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm flex items-center gap-2 cursor-pointer focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 bg-gray-50"
          onClick={() => setTransporterOpen(o => !o)}>
          <Search className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
          <input type="text" className="flex-1 outline-none bg-transparent placeholder-gray-400 text-sm"
            placeholder={selectedTransporter ? selectedTransporter.full_name : 'Search medical transport provider...'}
            value={transporterOpen ? transporterQuery : (selectedTransporter ? selectedTransporter.full_name : '')}
            onChange={e => { setTransporterQuery(e.target.value); setTransporterOpen(true); }}
            onFocus={() => { setTransporterQuery(''); setTransporterOpen(true); }} />
          {data.mt_transporter_id && (
            <button type="button" onClick={e => { e.stopPropagation(); set({ mt_transporter_id: '', mt_transporter_name: '', mt_transporter_phone: '', mt_transporter_email: '' }); }}
              className="text-gray-400 hover:text-gray-600"><X className="w-3.5 h-3.5" /></button>
          )}
        </div>
        {transporterOpen && (
          <div className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
            {filteredTransporters.length === 0
              ? <p className="px-4 py-3 text-sm text-gray-400">No medical transport providers found</p>
              : filteredTransporters.map(t => (
                  <button key={t.id} type="button"
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 transition-colors ${data.mt_transporter_id === t.id ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-800'}`}
                    onClick={() => {
                      set({ mt_transporter_id: t.id, mt_transporter_name: t.full_name, mt_transporter_phone: t.phone ?? data.mt_transporter_phone, mt_transporter_email: t.email ?? data.mt_transporter_email });
                      setTransporterOpen(false);
                      setTransporterQuery('');
                    }}>
                    {t.full_name}
                  </button>
                ))
            }
          </div>
        )}
      </div>

      {/* Transporter contact */}
      <div className="grid grid-cols-2 gap-3">
        {iField('Transporter Phone', 'mt_transporter_phone', 'e.g. +234 800 000 0000', 'tel')}
        {iField('Transporter Email', 'mt_transporter_email', 'e.g. transport@provider.com', 'email')}
      </div>

      {/* Departure */}
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide pt-1">Departure</p>
      {iField('Departure Point', 'mt_departure_point', 'Ward, room, facility, or address')}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Departure Date</label>
          <input type="date" value={data.mt_departure_date ?? ''} onChange={e => set({ mt_departure_date: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Departure Time</label>
          <input type="time" value={data.mt_departure_time ?? ''} onChange={e => set({ mt_departure_time: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
        </div>
      </div>
      {iField('Vehicle Information', 'mt_vehicle_info', 'e.g. Toyota Ambulance, plate LSD-123-AB')}

      {/* Destination */}
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide pt-1">Destination</p>
      {iField('Destination Name', 'mt_destination_name', 'Name of facility, lab, or patient address')}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Destination Type</label>
        <div className="flex gap-3">
          {(['Drop-off', 'Pick-up'] as const).map(t => (
            <button key={t} type="button"
              onClick={() => set({ mt_destination_type: t })}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${data.mt_destination_type === t
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Expected End Date</label>
          <input type="date" value={data.mt_duration_end_date ?? ''} onChange={e => set({ mt_duration_end_date: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Expected End Time</label>
          <input type="time" value={data.mt_duration_end_time ?? ''} onChange={e => set({ mt_duration_end_time: e.target.value })}
            className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
        </div>
      </div>

      {/* Receiver */}
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide pt-1">Receiver</p>
      {iField('Receiver Name', 'mt_receiver_name', 'Name of person accepting the delivery')}
      <div className="grid grid-cols-2 gap-3">
        {iField('Receiver Phone', 'mt_receiver_phone', 'e.g. +234 800 000 0000', 'tel')}
        {iField('Receiver Email', 'mt_receiver_email', 'e.g. receiver@facility.com', 'email')}
      </div>

      {/* What is transported */}
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide pt-1">What is Transported <span className="text-gray-400 font-normal normal-case">(optional)</span></p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(['Sample', 'Patient', 'Medication/Medical Supplies', 'Health Food'] as const).map(opt => (
          <button key={opt} type="button"
            onClick={() => set({ mt_what_transported: data.mt_what_transported === opt ? '' : opt })}
            className={`py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors ${data.mt_what_transported === opt
              ? 'bg-teal-600 border-teal-600 text-white'
              : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}>
            {opt}
          </button>
        ))}
      </div>
      {data.mt_what_transported && (
        <div className="border border-gray-200 rounded-xl p-3 space-y-3 bg-gray-50/60">
          <p className="text-xs font-semibold text-gray-500">Other Details — {data.mt_what_transported}</p>
          {iField(
            data.mt_what_transported === 'Patient' ? 'Patient Name' :
            data.mt_what_transported === 'Sample' ? 'Sample Type / Name' :
            data.mt_what_transported === 'Medication/Medical Supplies' ? 'Medication / Supply Name' : 'Health Food Name',
            'mt_item_name', 'Enter name or description'
          )}
          <div className="grid grid-cols-2 gap-3">
            {iField('Temperature', 'mt_item_temp', 'e.g. 4°C, room temp, frozen')}
            {data.mt_what_transported !== 'Patient' && iField('Quantity (vol / weight / count)', 'mt_item_quantity', 'e.g. 5 mL, 10 g, 2 units')}
          </div>
          {data.mt_what_transported !== 'Patient' && (
            <div className="grid grid-cols-2 gap-3">
              {iField('Container Type', 'mt_item_container', 'e.g. EDTA tube, bottle, swab')}
              {iField('Preservative / Anticoagulant', 'mt_item_preservative', 'e.g. EDTA, heparin, none')}
            </div>
          )}
        </div>
      )}

      {/* Save button */}
      {!isCustomerView && (mt_status === 'Not Started' || mt_status === 'In-progress') && (
        <div className="flex justify-end pt-1 border-t border-gray-100">
          <button type="button" onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm">
            <Save className="w-3 h-3" />
            {mt_status === 'Not Started' && coreFieldsFilled ? 'Save & Start Transport' : 'Save Details'}
          </button>
        </div>
      )}

      {/* Arrival details — only active when In-progress; locked before Save Details is clicked */}
      {!isCustomerView && (
        <>
          <p className={`text-xs font-semibold uppercase tracking-wide pt-1 ${mt_status === 'In-progress' ? 'text-gray-500' : 'text-gray-300'}`}>
            Arrival Details
            {mt_status !== 'In-progress' && mt_status !== 'Pending Confirmation' && mt_status !== 'Arrived/Delivered' && (
              <span className="ml-2 text-gray-400 font-normal normal-case">(available after Save Details)</span>
            )}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`block text-xs font-medium mb-1 ${mt_status === 'In-progress' ? 'text-gray-600' : 'text-gray-300'}`}>Arrival Date</label>
              <input type="date" value={data.mt_arrival_date ?? ''}
                disabled={mt_status !== 'In-progress'}
                onChange={e => set({ mt_arrival_date: e.target.value })}
                className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none ${mt_status === 'In-progress' ? 'border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 bg-gray-50' : 'border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed'}`} />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1 ${mt_status === 'In-progress' ? 'text-gray-600' : 'text-gray-300'}`}>Arrival Time</label>
              <input type="time" value={data.mt_arrival_time ?? ''}
                disabled={mt_status !== 'In-progress'}
                onChange={e => set({ mt_arrival_time: e.target.value })}
                className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none ${mt_status === 'In-progress' ? 'border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 bg-gray-50' : 'border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed'}`} />
            </div>
          </div>
          <div>
            <label className={`block text-xs font-medium mb-1 ${mt_status === 'In-progress' ? 'text-gray-600' : 'text-gray-300'}`}>Arrival Condition</label>
            <div className="flex gap-3">
              {(['Satisfactory/Accepted', 'Unsatisfactory/Rejected'] as const).map(c => (
                <button key={c} type="button"
                  disabled={mt_status !== 'In-progress'}
                  onClick={() => mt_status === 'In-progress' && set({ mt_arrival_condition: c })}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${mt_status !== 'In-progress' ? 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed' : data.mt_arrival_condition === c
                    ? c === 'Satisfactory/Accepted' ? 'bg-green-600 border-green-600 text-white' : 'bg-red-600 border-red-600 text-white'
                    : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Notes */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
        <div className="flex gap-1.5 items-start">
          <textarea rows={2} value={data.notes ?? ''} onChange={e => set({ notes: e.target.value })}
            placeholder="Additional details, chain of custody, special handling..."
            className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none bg-gray-50" />
          <MicButton value={data.notes ?? ''} onChange={v => set({ notes: v })} className="mt-1" />
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2 pt-1">
        {/* Provider: save arrival → Pending Confirmation */}
        {!isCustomerView && canSetPending && (
          <button type="button" onClick={handleSaveArrival}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors">
            <Save className="w-3 h-3" />
            Save Arrival & Set Pending Confirmation
          </button>
        )}
        {/* Provider: cancel */}
        {!isCustomerView && (mt_status === 'In-progress' || mt_status === 'Pending Confirmation') && (
          <button type="button"
            onClick={() => { set({ mt_status: 'Cancelled' }); toast.success('Transport cancelled'); }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 hover:bg-red-100 rounded-lg transition-colors">
            <XCircle className="w-3 h-3" />
            Cancel Transport
          </button>
        )}
        {/* Customer: confirm arrival */}
        {isCustomerView && mt_status === 'Pending Confirmation' && (
          <button type="button" onClick={handleConfirm} disabled={confirming}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg disabled:opacity-50 transition-colors">
            <CheckCircle className="w-3.5 h-3.5" />
            Confirm Arrival / Delivery
          </button>
        )}
        {/* Customer: dispute */}
        {isCustomerView && (mt_status === 'Pending Confirmation' || mt_status === 'Arrived/Delivered') && (
          <button type="button" onClick={handleDispute} disabled={disputing}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 hover:bg-red-100 rounded-lg disabled:opacity-50 transition-colors">
            <AlertCircle className="w-3.5 h-3.5" />
            Open Dispute
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Per-service inline form ──────────────────────────────────────────────────

const FREQUENCIES = [
  { value: 'once_daily', label: 'Once Daily' },
  { value: 'twice_daily', label: 'Twice Daily' },
  { value: 'three_times_daily', label: 'Three Times Daily' },
  { value: 'four_times_daily', label: 'Four Times Daily' },
  { value: 'every_other_day', label: 'Every Other Day' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'as_needed', label: 'As Needed' },
] as const;

const ROUTES = [
  { value: 'oral', label: 'Oral' },
  { value: 'sublingual', label: 'Sublingual' },
  { value: 'topical', label: 'Topical' },
  { value: 'injection', label: 'Injection (IM/IV/SC)' },
  { value: 'inhalation', label: 'Inhalation' },
  { value: 'rectal', label: 'Rectal' },
  { value: 'ophthalmic', label: 'Ophthalmic' },
  { value: 'otic', label: 'Otic' },
] as const;

const BLANK_RX: Omit<PrescriptionItem, 'id' | 'status'> = {
  name: '', dosage: '', frequency: 'once_daily', route: 'oral',
  start_date: new Date().toISOString().split('T')[0],
  end_date: '', prescribed_by: '', refills_remaining: 0, notes: '',
};

function PrescriptionForm({
  data,
  onChange,
  onCollect,
  patientId,
}: {
  data: ServiceData;
  onChange: (patch: Partial<ServiceData>) => void;
  onCollect: (cpStatus: 'not_started' | 'in_progress' | 'completed') => void;
  patientId: string;
}) {
  const items: PrescriptionItem[] = data.prescription_items ?? [];
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addingNew, setAddingNew] = useState(false);
  const [draft, setDraft] = useState<Omit<PrescriptionItem, 'id' | 'status'>>({ ...BLANK_RX });
  const [collecting, setCollecting] = useState<string | null>(null);

  const setItems = (next: PrescriptionItem[]) => onChange({ prescription_items: next });

  const addItem = () => {
    if (!draft.name.trim() || !draft.dosage.trim()) {
      toast.error('Medication name and dosage are required');
      return;
    }
    const newItem: PrescriptionItem = { ...draft, id: uid(), status: 'pending' };
    setItems([...items, newItem]);
    setDraft({ ...BLANK_RX });
    setAddingNew(false);
  };

  const updateItem = (id: string, patch: Partial<PrescriptionItem>) => {
    setItems(items.map(i => i.id === id ? { ...i, ...patch } : i));
  };

  const cancelItem = (id: string) => updateItem(id, { status: 'cancelled' });

  const collectItem = async (item: PrescriptionItem) => {
    if (!patientId) { toast.error('No patient linked to this workflow'); return; }
    setCollecting(item.id);
    try {
      const { data: medicationId, error } = await supabase.rpc('insert_patient_medication', {
        p_patient_id:        patientId,
        p_name:              item.name,
        p_dosage:            item.dosage,
        p_frequency:         item.frequency,
        p_route:             item.route,
        p_start_date:        item.start_date,
        p_end_date:          item.end_date   || null,
        p_prescribed_by:     item.prescribed_by  || null,
        p_refills_remaining: item.refills_remaining ?? 0,
        p_instructions:      item.notes || null,
      });
      if (error) throw error;

      const next = items.map(i => i.id === item.id
        ? { ...i, status: 'collected' as const, collected_at: new Date().toISOString(), medication_id: medicationId as string }
        : i
      );
      // Compute care_plan_status from the authoritative next array — no state batching dependency
      const active = next.filter(i => i.status !== 'cancelled');
      const collected = next.filter(i => i.status === 'collected');
      const cpStatus: 'not_started' | 'in_progress' | 'completed' =
        active.length > 0 && collected.length === active.length ? 'completed'
        : collected.length > 0 ? 'in_progress'
        : 'not_started';
      setItems(next);
      onCollect(cpStatus);
      toast.success(`${item.name} added to medication log`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to collect medication');
    } finally {
      setCollecting(null);
    }
  };

  const active = items.filter(i => i.status !== 'cancelled');
  const cancelled = items.filter(i => i.status === 'cancelled');

  const statusBadge = (status: PrescriptionItem['status']) => {
    if (status === 'collected') return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">Collected</span>;
    if (status === 'cancelled') return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500 line-through">Cancelled</span>;
    return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">Pending</span>;
  };

  return (
    <div className="space-y-3 mt-3">

      {/* Prescription items list */}
      {active.length > 0 && (
        <div className="space-y-2">
          {active.map(item => (
            <div key={item.id} className="border border-gray-200 rounded-lg overflow-hidden">
              {/* Row header */}
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50">
                <button
                  type="button"
                  onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                  className="flex-1 flex items-center gap-2 text-left min-w-0"
                >
                  <ChevronDown className={`w-3.5 h-3.5 text-gray-400 flex-shrink-0 transition-transform ${expandedId === item.id ? 'rotate-180' : ''}`} />
                  <span className="text-sm font-medium text-gray-800 truncate">{item.name}</span>
                  <span className="text-xs text-gray-500 flex-shrink-0">{item.dosage}</span>
                  <span className="text-xs text-gray-400 flex-shrink-0">{FREQUENCIES.find(f => f.value === item.frequency)?.label ?? item.frequency}</span>
                </button>
                {statusBadge(item.status)}
                {item.status === 'pending' && (
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => collectItem(item)}
                      disabled={collecting === item.id}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg disabled:opacity-50 transition-colors"
                    >
                      {collecting === item.id ? (
                        <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin inline-block" />
                      ) : (
                        <CheckCircle className="w-3 h-3" />
                      )}
                      Collected
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelItem(item.id)}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                    >
                      <X className="w-3 h-3" />
                      Cancel
                    </button>
                  </div>
                )}
                {item.status === 'collected' && item.collected_at && (
                  <span className="text-xs text-gray-400 flex-shrink-0">
                    {new Date(item.collected_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>

              {/* Expanded detail / edit */}
              {expandedId === item.id && item.status === 'pending' && (
                <div className="p-3 border-t border-gray-100 bg-white space-y-2">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Medication Name *</label>
                    <input type="text" value={item.name}
                      onChange={e => updateItem(item.id, { name: e.target.value })}
                      className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Dosage *</label>
                      <input type="text" value={item.dosage}
                        onChange={e => updateItem(item.id, { dosage: e.target.value })}
                        placeholder="e.g., 500mg"
                        className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Frequency</label>
                      <select value={item.frequency} onChange={e => updateItem(item.id, { frequency: e.target.value })}
                        className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50">
                        {FREQUENCIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Route</label>
                      <select value={item.route} onChange={e => updateItem(item.id, { route: e.target.value })}
                        className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50">
                        {ROUTES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Refills Remaining</label>
                      <input type="number" min={0} value={item.refills_remaining ?? 0}
                        onChange={e => updateItem(item.id, { refills_remaining: parseInt(e.target.value) || 0 })}
                        className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Start Date</label>
                      <input type="date" value={item.start_date}
                        onChange={e => updateItem(item.id, { start_date: e.target.value })}
                        className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">End Date (optional)</label>
                      <input type="date" value={item.end_date ?? ''}
                        onChange={e => updateItem(item.id, { end_date: e.target.value })}
                        className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Prescribed By (optional)</label>
                    <input type="text" value={item.prescribed_by ?? ''}
                      onChange={e => updateItem(item.id, { prescribed_by: e.target.value })}
                      placeholder="Dr. Smith"
                      className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Notes (optional)</label>
                    <div className="flex items-start gap-1.5">
                      <textarea rows={2} value={item.notes ?? ''}
                        onChange={e => updateItem(item.id, { notes: e.target.value })}
                        placeholder="Special instructions..."
                        className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none bg-gray-50" />
                      <MicButton value={item.notes ?? ''} onChange={v => updateItem(item.id, { notes: v })} className="mt-1" />
                    </div>
                  </div>
                </div>
              )}
              {/* Read-only expanded for collected */}
              {expandedId === item.id && item.status === 'collected' && (
                <div className="p-3 border-t border-gray-100 bg-green-50 text-xs text-gray-600 space-y-1">
                  <p><span className="font-medium">Dosage:</span> {item.dosage} &nbsp;|&nbsp; <span className="font-medium">Route:</span> {ROUTES.find(r => r.value === item.route)?.label ?? item.route}</p>
                  <p><span className="font-medium">Start:</span> {item.start_date}{item.end_date ? ` → ${item.end_date}` : ''}</p>
                  {item.prescribed_by && <p><span className="font-medium">Prescribed by:</span> {item.prescribed_by}</p>}
                  {item.notes && <p><span className="font-medium">Notes:</span> {item.notes}</p>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {active.length === 0 && !addingNew && (
        <p className="text-xs text-gray-400 italic py-2">No medications prescribed yet. Use the button below to add medications.</p>
      )}

      {/* Add new medication inline form */}
      {addingNew && (
        <div className="border border-blue-200 rounded-lg p-3 bg-blue-50 space-y-2">
          <p className="text-xs font-semibold text-blue-700">New Medication</p>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Medication Name *</label>
            <input autoFocus type="text" value={draft.name}
              onChange={e => setDraft(d => ({ ...d, name: e.target.value }))}
              placeholder="e.g., Metformin"
              className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Dosage *</label>
              <input type="text" value={draft.dosage}
                onChange={e => setDraft(d => ({ ...d, dosage: e.target.value }))}
                placeholder="e.g., 500mg"
                className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Frequency</label>
              <select value={draft.frequency} onChange={e => setDraft(d => ({ ...d, frequency: e.target.value }))}
                className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white">
                {FREQUENCIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Route</label>
              <select value={draft.route} onChange={e => setDraft(d => ({ ...d, route: e.target.value }))}
                className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white">
                {ROUTES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Refills Remaining</label>
              <input type="number" min={0} value={draft.refills_remaining ?? 0}
                onChange={e => setDraft(d => ({ ...d, refills_remaining: parseInt(e.target.value) || 0 }))}
                className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Start Date</label>
              <input type="date" value={draft.start_date}
                onChange={e => setDraft(d => ({ ...d, start_date: e.target.value }))}
                className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">End Date (optional)</label>
              <input type="date" value={draft.end_date ?? ''}
                onChange={e => setDraft(d => ({ ...d, end_date: e.target.value }))}
                className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Prescribed By (optional)</label>
            <input type="text" value={draft.prescribed_by ?? ''}
              onChange={e => setDraft(d => ({ ...d, prescribed_by: e.target.value }))}
              placeholder="Dr. Smith"
              className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Notes (optional)</label>
            <div className="flex items-start gap-1.5">
              <textarea rows={2} value={draft.notes ?? ''}
                onChange={e => setDraft(d => ({ ...d, notes: e.target.value }))}
                placeholder="Special instructions..."
                className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none bg-white" />
              <MicButton value={draft.notes ?? ''} onChange={v => setDraft(d => ({ ...d, notes: v }))} className="mt-1" />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={addItem}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors">
              <Plus className="w-3.5 h-3.5" />
              Add to Prescription
            </button>
            <button type="button" onClick={() => { setAddingNew(false); setDraft({ ...BLANK_RX }); }}
              className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-800 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors">
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Add medication button */}
      {!addingNew && (
        <button type="button" onClick={() => setAddingNew(true)}
          className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 py-1 transition-colors">
          <Plus className="w-3.5 h-3.5" />
          Add Medication
        </button>
      )}

      {/* Cancelled items */}
      {cancelled.length > 0 && (
        <details className="mt-1">
          <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600 select-none">
            {cancelled.length} cancelled medication{cancelled.length > 1 ? 's' : ''}
          </summary>
          <div className="mt-1 space-y-1 pl-2">
            {cancelled.map(item => (
              <div key={item.id} className="flex items-center gap-2 text-xs text-gray-400">
                <span className="w-1.5 h-1.5 rounded-full bg-gray-300 flex-shrink-0" />
                <span className="line-through">{item.name}</span>
                <span className="text-gray-300">{item.dosage}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Prescription-level notes */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Prescription Notes <span className="text-gray-400 font-normal">(counselling, warnings, interactions)</span></label>
        <div className="flex items-start gap-1.5">
          <textarea rows={2} value={data.prescription_notes ?? ''}
            onChange={e => onChange({ prescription_notes: e.target.value })}
            placeholder="Counselling points, drug interactions, precautions..."
            className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none bg-gray-50" />
          <MicButton value={data.prescription_notes ?? ''} onChange={v => onChange({ prescription_notes: v })} className="mt-1" />
        </div>
      </div>
    </div>
  );
}



// ─── Procedure form (with file upload) ───────────────────────────────────────

type ProcedureFile = { path: string; name: string; mime: string; url: string };

function ProcedureForm({ service, onChange }: { service: WorkflowService; onChange: (data: ServiceData) => void }) {
  const set = (patch: Partial<ServiceData>) => onChange({ ...service.data, ...patch });
  const files: ProcedureFile[] = service.data.procedure_files ?? [];
  const [uploading, setUploading] = useState(false);
  const [lightbox, setLightbox] = useState<ProcedureFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (selected: FileList | null) => {
    if (!selected || selected.length === 0) return;
    setUploading(true);
    const newFiles: ProcedureFile[] = [];
    for (const file of Array.from(selected)) {
      const ext = file.name.split('.').pop();
      const path = `procedures/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('clinical-files').upload(path, file, { upsert: false });
      if (error) { toast.error(`Failed to upload ${file.name}`); continue; }
      const { data: signed } = await supabase.storage.from('clinical-files').createSignedUrl(path, 60 * 60 * 24 * 365);
      if (!signed) continue;
      newFiles.push({ path, name: file.name, mime: file.type, url: signed.signedUrl });
    }
    set({ procedure_files: [...files, ...newFiles] });
    setUploading(false);
  };

  const removeFile = async (idx: number) => {
    const f = files[idx];
    await supabase.storage.from('clinical-files').remove([f.path]);
    set({ procedure_files: files.filter((_, i) => i !== idx) });
  };

  const isImage = (mime: string) => mime.startsWith('image/');

  return (
    <div className="space-y-3 mt-3">
      {/* Procedure Name */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Procedure Name</label>
        <div className="flex items-center gap-1.5">
          <input type="text" value={service.data.procedure_name ?? ''} onChange={e => set({ procedure_name: e.target.value })}
            placeholder="e.g. Wound debridement, IV cannulation..."
            className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
          <MicButton value={service.data.procedure_name ?? ''} onChange={v => set({ procedure_name: v })} />
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
        <div className="flex items-start gap-1.5">
          <textarea rows={3} value={service.data.notes ?? ''} onChange={e => set({ notes: e.target.value })}
            placeholder="Technique, findings, or post-procedure instructions..."
            className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none bg-gray-50" />
          <MicButton value={service.data.notes ?? ''} onChange={v => set({ notes: v })} className="mt-1" />
        </div>
      </div>

      {/* File upload */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-medium text-gray-600">Attachments <span className="text-gray-400 font-normal">(images, PDFs)</span></label>
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50">
            <Upload className="w-3 h-3" />
            {uploading ? 'Uploading…' : 'Upload File'}
          </button>
          <input ref={fileInputRef} type="file" multiple accept="image/*,application/pdf" className="hidden"
            onChange={e => handleFiles(e.target.files)} />
        </div>

        {files.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {files.map((f, i) => (
              <div key={f.path} className="relative group rounded-lg border border-gray-200 bg-gray-50 overflow-hidden">
                {isImage(f.mime) ? (
                  <button type="button" onClick={() => setLightbox(f)} className="w-full">
                    <img src={f.url} alt={f.name} className="w-full h-24 object-cover" />
                  </button>
                ) : (
                  <a href={f.url} target="_blank" rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center h-24 gap-2 hover:bg-gray-100 transition-colors">
                    <FileText className="w-8 h-8 text-red-500" />
                    <span className="text-xs text-gray-500 px-2 text-center truncate w-full">{f.name}</span>
                  </a>
                )}
                <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {isImage(f.mime) && (
                    <button type="button" onClick={() => setLightbox(f)}
                      className="p-1 bg-black/50 rounded text-white hover:bg-black/70">
                      <Eye className="w-3 h-3" />
                    </button>
                  )}
                  <button type="button" onClick={() => removeFile(i)}
                    className="p-1 bg-black/50 rounded text-white hover:bg-red-600/80">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-xs text-gray-500 truncate px-2 py-1 border-t border-gray-200 bg-white">{f.name}</p>
              </div>
            ))}
          </div>
        )}

        {files.length === 0 && (
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}
            className="w-full border-2 border-dashed border-gray-200 rounded-lg p-4 flex flex-col items-center gap-2 text-gray-400 hover:border-blue-300 hover:text-blue-500 transition-colors disabled:opacity-50">
            <ImageIcon className="w-6 h-6" />
            <span className="text-xs">Click to upload images or PDFs</span>
          </button>
        )}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
          <div className="relative max-w-4xl max-h-full" onClick={e => e.stopPropagation()}>
            <button type="button" onClick={() => setLightbox(null)}
              className="absolute -top-3 -right-3 z-10 p-1.5 bg-white rounded-full shadow-lg text-gray-700 hover:text-red-600">
              <X className="w-4 h-4" />
            </button>
            <img src={lightbox.url} alt={lightbox.name} className="max-w-full max-h-[85vh] rounded-lg object-contain" />
            <p className="text-white text-sm text-center mt-2">{lightbox.name}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function ServiceForm({ service, onChange, onSaveResults, patientId = '' }: { service: WorkflowService; onChange: (data: ServiceData) => void; onSaveResults?: (cpStatus?: 'not_started' | 'in_progress' | 'completed') => void; patientId?: string; }) {
  const set = (patch: Partial<ServiceData>) => onChange({ ...service.data, ...patch });

  const field = (label: string, key: keyof ServiceData, placeholder: string, type: 'input'|'textarea' = 'input') => (
    <div key={key}>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <div className={`flex gap-1.5 ${type === 'textarea' ? 'items-start' : 'items-center'}`}>
        {type === 'textarea'
          ? <textarea rows={2} value={(service.data[key] as string) ?? ''} onChange={e => set({ [key]: e.target.value })} placeholder={placeholder}
              className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none bg-gray-50" />
          : <input type="text" value={(service.data[key] as string) ?? ''} onChange={e => set({ [key]: e.target.value })} placeholder={placeholder}
              className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
        }
        <MicButton
          value={(service.data[key] as string) ?? ''}
          onChange={v => set({ [key]: v })}
          className={type === 'textarea' ? 'mt-1' : ''}
        />
      </div>
    </div>
  );

  switch (service.name) {
    case 'Check Vital Signs':
      return (
        <div className="grid grid-cols-3 gap-3 mt-3">
          {[{k:'bp',l:'BP (mmHg)',p:'120/80'},{k:'pulse',l:'Pulse (bpm)',p:'72'},{k:'temp',l:'Temp (°C)',p:'36.6'},{k:'spo2',l:'SpO2 (%)',p:'98'},{k:'weight',l:'Weight (kg)',p:'70'},{k:'height',l:'Height (cm)',p:'170'}]
            .map(({k,l,p}) => (
              <div key={k}>
                <label className="block text-xs font-medium text-gray-600 mb-1">{l}</label>
                <input type="text" value={(service.data[k as keyof ServiceData] as string) ?? ''} onChange={e => set({ [k]: e.target.value })} placeholder={p}
                  className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50" />
              </div>
            ))}
        </div>
      );
    case 'Initial Consultation':
    case 'Follow-up Consultation':
      return <div className="space-y-3 mt-3">{field('Chief Complaint','chief_complaint','Primary reason for visit...')}{field('Symptoms','symptoms','Describe symptoms...','textarea')}{field('Diagnosis','diagnosis','Initial or confirmed diagnosis...')}{field('Notes','notes','Additional consultation notes...','textarea')}</div>;
    case 'Order Laboratory Tests':
      return (
        <div className="mt-3">
          <LabTestForm
            data={service.data}
            onChange={patch => set(patch as Partial<ServiceData>)}
            onSaveResults={onSaveResults ?? (() => {})}
          />
        </div>
      );
    case 'Prescribe Medications':
      return (
        <div className="mt-3">
          <PrescriptionForm
            data={service.data}
            onChange={patch => set(patch as Partial<ServiceData>)}
            onCollect={onSaveResults ? (cpStatus) => onSaveResults(cpStatus) : () => {}}
            patientId={patientId}
          />
        </div>
      );
    case 'Collect Samples':
      return (
        <div className="space-y-3 mt-3">
          {/* Row 1: date / time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Collection Date</label>
              <input
                type="date"
                value={service.data.collection_date ?? ''}
                onChange={e => set({ collection_date: e.target.value })}
                className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Collection Time</label>
              <input
                type="time"
                value={service.data.collection_time ?? ''}
                onChange={e => set({ collection_time: e.target.value })}
                className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-gray-50"
              />
            </div>
          </div>
          {/* Row 2: sample type / collection site */}
          <div className="grid grid-cols-2 gap-3">
            {field('Sample Type', 'sample_type', 'e.g. Blood, Urine, Sputum, Swab')}
            {field('Collection Site', 'collection_site', 'e.g. Left antecubital vein')}
          </div>
          {/* Row 3: container type / preservative */}
          <div className="grid grid-cols-2 gap-3">
            {field('Container Type', 'container_type', 'e.g. EDTA tube, plain bottle, swab, urine cup')}
            {field('Preservative / Anticoagulant', 'preservative', 'e.g. EDTA, heparin, SST, none')}
          </div>
          {/* Row 4: collection quantity */}
          {field('Collection Volume / Weight / Count', 'collection_quantity', 'e.g. 5 mL, 10 g, 2 swabs')}
          {/* Row 5: notes */}
          {field('Notes', 'notes', 'Collection conditions, patient state, complications...', 'textarea')}
        </div>
      );
    case 'Medical Transport':
      return (
        <MedicalTransportForm
          data={service.data}
          onChange={patch => onChange({ ...service.data, ...patch })}
          onSave={onSaveResults}
        />
      );
    case 'Procedure':
      return <ProcedureForm service={service} onChange={onChange} />;
    case 'Hospital Admission and Discharge': {
      const isAdmitted = service.data.admission_status === 'admitted' || service.data.admission_status === 'discharged';
      const isDischargeActive = isAdmitted;
      return (
        <div className="space-y-4 mt-3">
          {/* Admission Notes */}
          <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-4 space-y-3">
            <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Admission Notes</p>
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Date Admitted</label>
                <input
                  type="date"
                  value={service.data.admission_date ?? ''}
                  onChange={e => set({ admission_date: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Admission Notes</label>
                <div className="flex items-start gap-1.5">
                  <textarea
                    rows={3}
                    value={service.data.admission_notes ?? ''}
                    onChange={e => set({ admission_notes: e.target.value })}
                    placeholder="Ward, bed number, reason for admission, presenting condition..."
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none bg-white"
                  />
                  <MicButton value={service.data.admission_notes ?? ''} onChange={v => set({ admission_notes: v })} className="mt-1" />
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={isAdmitted}
                onClick={() => {
                  const newData: Partial<ServiceData> = {
                    admission_status: 'admitted',
                    admission_date: service.data.admission_date || new Date().toISOString().split('T')[0],
                  };
                  set(newData);
                  onSaveResults?.('in_progress');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  isAdmitted
                    ? 'bg-blue-100 text-blue-400 cursor-default border border-blue-200'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {isAdmitted ? 'Admission Saved' : 'Save Admission'}
              </button>
            </div>
          </div>

          {/* Discharge Notes */}
          <div className={`rounded-lg border p-4 space-y-3 transition-opacity ${isDischargeActive ? 'border-green-200 bg-green-50/40' : 'border-gray-200 bg-gray-50/60 opacity-60'}`}>
            <p className={`text-xs font-semibold uppercase tracking-wide ${isDischargeActive ? 'text-green-700' : 'text-gray-400'}`}>
              Discharge Notes {!isDischargeActive && <span className="text-gray-400 font-normal normal-case">(available after admission is saved)</span>}
            </p>
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Date Discharged</label>
                <input
                  type="date"
                  value={service.data.discharge_date ?? ''}
                  onChange={e => isDischargeActive && set({ discharge_date: e.target.value })}
                  disabled={!isDischargeActive}
                  className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Discharge Notes</label>
                <div className="flex items-start gap-1.5">
                  <textarea
                    rows={3}
                    value={service.data.discharge_notes ?? ''}
                    onChange={e => isDischargeActive && set({ discharge_notes: e.target.value })}
                    disabled={!isDischargeActive}
                    placeholder="Condition at discharge, follow-up plan, instructions given..."
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none resize-none bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                  {isDischargeActive && <MicButton value={service.data.discharge_notes ?? ''} onChange={v => set({ discharge_notes: v })} className="mt-1" />}
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={!isDischargeActive}
                onClick={() => {
                  const newData: Partial<ServiceData> = {
                    admission_status: 'discharged',
                    discharge_date: service.data.discharge_date || new Date().toISOString().split('T')[0],
                  };
                  set(newData);
                  onSaveResults?.('completed');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  !isDischargeActive
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-200'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                Save Discharge &amp; Complete
              </button>
            </div>
          </div>
        </div>
      );
    }
    default:
      return <div className="space-y-3 mt-3">{field('Notes','notes','Details for this service...','textarea')}</div>;
  }
}

// ─── Hospital Admission read-only summary ────────────────────────────────────

function HospitalAdmissionReadOnly({ service }: { service: WorkflowService }) {
  const d = service.data;
  const fmt = (iso?: string) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-4 space-y-2">
        <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Admission Notes</p>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-500 min-w-[110px]">Date Admitted:</span>
          <span className="font-medium text-gray-900">{fmt(d.admission_date)}</span>
        </div>
        {d.admission_notes && (
          <div className="text-sm">
            <span className="text-gray-500 block mb-1">Notes:</span>
            <p className="text-gray-900 bg-white rounded p-2 border border-blue-100 whitespace-pre-wrap">{d.admission_notes}</p>
          </div>
        )}
      </div>
      <div className="rounded-lg border border-green-200 bg-green-50/40 p-4 space-y-2">
        <p className="text-xs font-semibold text-green-700 uppercase tracking-wide">Discharge Notes</p>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-500 min-w-[110px]">Date Discharged:</span>
          <span className="font-medium text-gray-900">{fmt(d.discharge_date)}</span>
        </div>
        {d.discharge_notes && (
          <div className="text-sm">
            <span className="text-gray-500 block mb-1">Notes:</span>
            <p className="text-gray-900 bg-white rounded p-2 border border-green-100 whitespace-pre-wrap">{d.discharge_notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Service data read-only display ──────────────────────────────────────────

function ServiceDataDisplay({ service }: { service: WorkflowService }) {
  const d = service.data;
  const rows: { label: string; value: string }[] = [];

  if (service.name === 'Check Vital Signs') {
    if (d.bp) rows.push({ label: 'BP', value: d.bp + ' mmHg' });
    if (d.pulse) rows.push({ label: 'Pulse', value: d.pulse + ' bpm' });
    if (d.temp) rows.push({ label: 'Temp', value: d.temp + ' °C' });
    if (d.spo2) rows.push({ label: 'SpO2', value: d.spo2 + '%' });
    if (d.weight) rows.push({ label: 'Weight', value: d.weight + ' kg' });
    if (d.height) rows.push({ label: 'Height', value: d.height + ' cm' });
  } else if (service.name === 'Medical Transport') {
    if (d.mt_tracking_id) rows.push({ label: 'Tracking ID', value: d.mt_tracking_id });
    if (d.mt_status) rows.push({ label: 'Status', value: d.mt_status });
    if (d.mt_priority) rows.push({ label: 'Priority', value: d.mt_priority });
    if (d.mt_transporter_name) rows.push({ label: 'Transporter', value: d.mt_transporter_name });
    if (d.mt_transporter_phone) rows.push({ label: 'Transporter Phone', value: d.mt_transporter_phone });
    if (d.mt_transporter_email) rows.push({ label: 'Transporter Email', value: d.mt_transporter_email });
    if (d.mt_vehicle_info) rows.push({ label: 'Vehicle', value: d.mt_vehicle_info });
    if (d.mt_departure_point) rows.push({ label: 'Departure', value: d.mt_departure_point });
    if (d.mt_departure_date || d.mt_departure_time) rows.push({ label: 'Departure Date/Time', value: [d.mt_departure_date, d.mt_departure_time].filter(Boolean).join(' at ') });
    if (d.mt_destination_name) rows.push({ label: 'Destination', value: d.mt_destination_name + (d.mt_destination_type ? ` (${d.mt_destination_type})` : '') });
    if (d.mt_duration_end_date || d.mt_duration_end_time) rows.push({ label: 'Expected End', value: [d.mt_duration_end_date, d.mt_duration_end_time].filter(Boolean).join(' at ') });
    if (d.mt_receiver_name) rows.push({ label: 'Receiver', value: d.mt_receiver_name });
    if (d.mt_what_transported) rows.push({ label: 'Transported', value: d.mt_what_transported });
    if (d.mt_item_name) rows.push({ label: 'Item', value: d.mt_item_name });
    if (d.mt_item_temp) rows.push({ label: 'Item Temperature', value: d.mt_item_temp });
    if (d.mt_item_quantity) rows.push({ label: 'Quantity', value: d.mt_item_quantity });
    if (d.mt_item_container) rows.push({ label: 'Container', value: d.mt_item_container });
    if (d.mt_item_preservative) rows.push({ label: 'Preservative', value: d.mt_item_preservative });
    if (d.mt_arrival_date || d.mt_arrival_time) rows.push({ label: 'Arrival Date/Time', value: [d.mt_arrival_date, d.mt_arrival_time].filter(Boolean).join(' at ') });
    if (d.mt_arrival_condition) rows.push({ label: 'Arrival Condition', value: d.mt_arrival_condition });
    if (d.notes) rows.push({ label: 'Notes', value: d.notes });
  } else if (service.name === 'Order Laboratory Tests') {
    // Lab requests rendered separately below
  } else if (service.name === 'Prescribe Medications') {
    // prescription items rendered separately below
  } else {
    if (d.chief_complaint) rows.push({ label: 'Chief Complaint', value: d.chief_complaint });
    if (d.symptoms) rows.push({ label: 'Symptoms', value: d.symptoms });
    if (d.diagnosis) rows.push({ label: 'Diagnosis', value: d.diagnosis });
    if (d.lab_tests) rows.push({ label: 'Lab Tests', value: d.lab_tests });
    if (d.medications) rows.push({ label: 'Medications', value: d.medications });
    if (d.procedure_name) rows.push({ label: 'Procedure', value: d.procedure_name });
    if (d.sample_type) rows.push({ label: 'Sample Type', value: d.sample_type + (d.collection_site ? ' — ' + d.collection_site : '') });
    if (d.collection_date || d.collection_time) rows.push({ label: 'Collection Date/Time', value: [d.collection_date, d.collection_time].filter(Boolean).join(' at ') });
    if (d.container_type) rows.push({ label: 'Container Type', value: d.container_type });
    if (d.preservative) rows.push({ label: 'Preservative / Anticoagulant', value: d.preservative });
    if (d.collection_quantity) rows.push({ label: 'Volume / Weight / Count', value: d.collection_quantity });
    if (d.sample_count) rows.push({ label: 'Sample Count', value: d.sample_count });
    if (d.destination) rows.push({ label: 'Destination', value: d.destination });
    if (d.notes) rows.push({ label: 'Notes', value: d.notes });
  }

  const labRequests = d.lab_requests ?? [];
  const activeLabRequests = labRequests.filter(r => r.status !== 'cancelled');
  const hasLabData = service.name === 'Order Laboratory Tests' && (activeLabRequests.length > 0 || d.lab_notes);

  const rxItems: PrescriptionItem[] = d.prescription_items ?? [];
  const activeRx = rxItems.filter(r => r.status !== 'cancelled');
  const hasRxData = service.name === 'Prescribe Medications' && (activeRx.length > 0 || d.prescription_notes);

  if (rows.length === 0 && !hasLabData && !hasRxData) return <p className="text-xs text-gray-400 italic">No details recorded.</p>;

  return (
    <div className="space-y-3">
      {rows.length > 0 && (
        <dl className="space-y-1.5">
          {rows.map(r => (
            <div key={r.label} className="flex gap-2">
              <dt className="text-xs font-semibold text-gray-500 whitespace-nowrap min-w-[90px]">{r.label}:</dt>
              <dd className="text-xs text-gray-800 leading-relaxed">{r.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {hasLabData && (
        <div className="space-y-2">
          {d.lab_notes && (
            <p className="text-xs text-gray-600"><span className="font-semibold text-gray-700">Lab Notes:</span> {d.lab_notes}</p>
          )}
          {activeLabRequests.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Test Results</p>
              {activeLabRequests.map(req => (
                <div key={req.id} className={`rounded-lg border px-3 py-2 ${req.status === 'resulted' ? 'border-green-200 bg-green-50' : req.status === 'cancelled' ? 'border-gray-100 bg-gray-50' : 'border-yellow-200 bg-yellow-50/50'}`}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${req.status === 'resulted' ? 'bg-green-500' : 'bg-yellow-400'}`} />
                    <span className="text-xs font-medium text-gray-800">{req.name}</span>
                    <span className="text-xs text-gray-400">({req.category})</span>
                    {req.status === 'resulted' && req.result_value && (
                      <span className="text-xs font-semibold text-green-700 ml-auto">{req.result_value}</span>
                    )}
                    {req.status === 'pending' && (
                      <span className="text-xs text-yellow-600 ml-auto">Pending</span>
                    )}
                  </div>
                  {req.reference_range && (
                    <p className="text-xs text-gray-500 mt-0.5 ml-4">Ref: {req.reference_range}</p>
                  )}
                  {req.result_notes && (
                    <p className="text-xs text-gray-500 mt-0.5 ml-4 italic">{req.result_notes}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {hasRxData && (
        <div className="space-y-2">
          {d.prescription_notes && (
            <p className="text-xs text-gray-600"><span className="font-semibold text-gray-700">Notes:</span> {d.prescription_notes}</p>
          )}
          {activeRx.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Prescribed Medications</p>
              {activeRx.map(item => (
                <div key={item.id} className={`rounded-lg border px-3 py-2 ${item.status === 'collected' ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50/50'}`}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${item.status === 'collected' ? 'bg-green-500' : 'bg-amber-400'}`} />
                    <span className="text-xs font-medium text-gray-800">{item.name}</span>
                    <span className="text-xs text-gray-500">{item.dosage}</span>
                    <span className="text-xs text-gray-400">{FREQUENCIES.find(f => f.value === item.frequency)?.label ?? item.frequency}</span>
                    <span className="text-xs text-gray-400">via {ROUTES.find(r => r.value === item.route)?.label ?? item.route}</span>
                    <span className={`text-xs ml-auto font-semibold ${item.status === 'collected' ? 'text-green-700' : 'text-amber-600'}`}>
                      {item.status === 'collected' ? 'Collected' : 'Pending'}
                    </span>
                  </div>
                  {(item.prescribed_by || item.refills_remaining != null) && (
                    <p className="text-xs text-gray-500 mt-0.5 ml-4">
                      {item.prescribed_by && `By: ${item.prescribed_by}`}
                      {item.prescribed_by && item.refills_remaining != null ? ' · ' : ''}
                      {item.refills_remaining != null && `${item.refills_remaining} refill${item.refills_remaining !== 1 ? 's' : ''}`}
                    </p>
                  )}
                  {(item.start_date || item.end_date) && (
                    <p className="text-xs text-gray-500 mt-0.5 ml-4">
                      {item.start_date && `Start: ${item.start_date}`}
                      {item.start_date && item.end_date ? ' → ' : ''}
                      {item.end_date && `End: ${item.end_date}`}
                    </p>
                  )}
                  {item.notes && <p className="text-xs text-gray-500 mt-0.5 ml-4 italic">{item.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {service.name === 'Procedure' && (d.procedure_files ?? []).length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Attachments</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(d.procedure_files ?? []).map((f: ProcedureFile) => (
              <div key={f.path} className="rounded-lg border border-gray-200 overflow-hidden bg-gray-50">
                {f.mime.startsWith('image/') ? (
                  <a href={f.url} target="_blank" rel="noopener noreferrer">
                    <img src={f.url} alt={f.name} className="w-full h-20 object-cover hover:opacity-90 transition-opacity" />
                  </a>
                ) : (
                  <a href={f.url} target="_blank" rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center h-20 gap-1 hover:bg-gray-100 transition-colors">
                    <FileText className="w-7 h-7 text-red-500" />
                    <span className="text-xs text-gray-500 px-2 truncate w-full text-center">{f.name}</span>
                  </a>
                )}
                <p className="text-xs text-gray-500 truncate px-2 py-1 border-t border-gray-200 bg-white">{f.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Pre-add service form (used in both create modal and care plan panel) ───────

interface PreAddForm {
  name: string;
  goal: string;
  due_date: string;
  follow_up_date: string;
  additional_notes: string;
}

const EMPTY_PRE_ADD: PreAddForm = { name: '', goal: '', due_date: '', follow_up_date: '', additional_notes: '' };

function ServicePreAddForm({
  name,
  onConfirm,
  onCancel,
}: {
  name: string;
  onConfirm: (form: PreAddForm) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<PreAddForm>({ ...EMPTY_PRE_ADD, name });
  const set = (k: keyof PreAddForm, v: string) => setForm(f => ({ ...f, [k]: v }));
  const valid = form.goal.trim() && form.due_date;

  return (
    <div className="border border-blue-200 bg-blue-50/40 rounded-xl p-4 space-y-3">
      <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Service Plan — {name}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Purpose of Service <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center gap-1.5">
            <input
              autoFocus
              type="text"
              value={form.goal}
              onChange={e => set('goal', e.target.value)}
              placeholder="Why is this service being ordered?"
              className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white"
            />
            <MicButton value={form.goal} onChange={v => set('goal', v)} />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Due Date <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            value={form.due_date}
            onChange={e => set('due_date', e.target.value)}
            className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Follow-up Date <span className="text-gray-400 font-normal">(optional)</span></label>
          <input
            type="date"
            value={form.follow_up_date}
            onChange={e => set('follow_up_date', e.target.value)}
            className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-gray-700 mb-1">Additional Notes <span className="text-gray-400 font-normal">(optional)</span></label>
          <div className="flex items-start gap-1.5">
            <textarea
              rows={2}
              value={form.additional_notes}
              onChange={e => set('additional_notes', e.target.value)}
              placeholder="Any extra notes for this service..."
              className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none resize-none bg-white"
            />
            <MicButton value={form.additional_notes} onChange={v => set('additional_notes', v)} className="mt-1" />
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 pt-1">
        <button type="button" onClick={onCancel}
          className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
          Cancel
        </button>
        <button type="button" onClick={() => valid && onConfirm(form)} disabled={!valid}
          className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          Add Service
        </button>
      </div>
    </div>
  );
}

// ─── Services list for create modal (add + reorder only, no completion) ───────

function ServicesAddList({
  services,
  onChange,
}: {
  services: WorkflowService[];
  onChange: (s: WorkflowService[]) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [preAddName, setPreAddName] = useState<string | null>(null);
  const [depPickerFor, setDepPickerFor] = useState<string | null>(null);
  const available = SERVICE_CATALOG.filter(name => !services.find(s => s.name === name));

  const handleSelectName = (name: string) => {
    setAddOpen(false);
    setPreAddName(name);
  };

  const confirmAdd = (form: PreAddForm) => {
    onChange([...services, {
      id: uid(), name: form.name, status: 'pending', depends_on: [], data: {},
      care_plan_status: 'not_started',
      goal: form.goal, due_date: form.due_date,
      follow_up_date: form.follow_up_date || undefined,
      additional_notes: form.additional_notes || undefined,
    }]);
    setPreAddName(null);
  };

  const remove = (id: string) => {
    onChange(services.filter(s => s.id !== id).map(s => ({ ...s, depends_on: s.depends_on.filter(d => d !== id) })));
  };

  const move = (idx: number, dir: -1 | 1) => {
    const arr = [...services];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    onChange(arr);
  };

  const toggleDep = (serviceId: string, depId: string) => {
    onChange(services.map(s => {
      if (s.id !== serviceId) return s;
      const has = s.depends_on.includes(depId);
      return { ...s, depends_on: has ? s.depends_on.filter(d => d !== depId) : [...s.depends_on, depId] };
    }));
  };

  return (
    <div className="space-y-2">
      {services.length === 0 && !preAddName && (
        <p className="text-sm text-gray-400 text-center py-4 border-2 border-dashed border-gray-200 rounded-lg">
          No services added yet. Add at least one to create a visit.
        </p>
      )}

      {services.map((svc, idx) => (
        <div key={svc.id} className="rounded-xl border border-gray-200 bg-white">
          <div className="flex items-center gap-2 px-3 py-2.5">
            <div className="flex flex-col gap-0.5 flex-shrink-0">
              <button type="button" onClick={() => move(idx, -1)} disabled={idx === 0} className="p-0.5 rounded text-gray-400 hover:text-gray-700 disabled:opacity-20"><ChevronUp className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => move(idx, 1)} disabled={idx === services.length - 1} className="p-0.5 rounded text-gray-400 hover:text-gray-700 disabled:opacity-20"><ChevronDown className="w-3.5 h-3.5" /></button>
            </div>
            <span className="w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center flex-shrink-0 bg-gray-100 text-gray-600">{idx + 1}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800">{svc.name}</p>
              {svc.goal && <p className="text-xs text-gray-500 truncate">Purpose: {svc.goal}</p>}
              <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap mt-0.5">
                {svc.due_date && <span>Due: {new Date(svc.due_date).toLocaleDateString()}</span>}
                {svc.follow_up_date && <span>Follow-up: {new Date(svc.follow_up_date).toLocaleDateString()}</span>}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" title="Set dependencies"
                onClick={() => setDepPickerFor(depPickerFor === svc.id ? null : svc.id)}
                className={`p-1.5 rounded-lg transition-colors ${svc.depends_on.length > 0 ? 'text-blue-600 bg-blue-100' : 'text-gray-400 hover:text-blue-500 hover:bg-blue-50'}`}>
                <Link className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => remove(svc.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"><X className="w-3.5 h-3.5" /></button>
            </div>
          </div>
          {depPickerFor === svc.id && (
            <div className="mx-3 mb-2 p-3 bg-white border border-gray-200 rounded-lg shadow-sm">
              <p className="text-xs font-medium text-gray-500 mb-2">Must be completed before this step:</p>
              <div className="flex flex-wrap gap-1.5">
                {services.filter(s => s.id !== svc.id).map(s => (
                  <button key={s.id} type="button" onClick={() => toggleDep(svc.id, s.id)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${svc.depends_on.includes(s.id) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'}`}>
                    {s.name}
                  </button>
                ))}
                {services.filter(s => s.id !== svc.id).length === 0 && (
                  <p className="text-xs text-gray-400">No other services to depend on</p>
                )}
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Pre-add form inline */}
      {preAddName && (
        <ServicePreAddForm
          name={preAddName}
          onConfirm={confirmAdd}
          onCancel={() => setPreAddName(null)}
        />
      )}

      {!preAddName && (
        <div className="relative">
          <button type="button" onClick={() => setAddOpen(o => !o)} disabled={available.length === 0}
            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed mt-1">
            <Plus className="w-4 h-4" />
            Add Service
          </button>
          {addOpen && (
            <div className="absolute z-50 left-0 bottom-full mb-1 bg-white border border-gray-200 rounded-lg shadow-xl w-64 max-h-72 overflow-y-auto">
              {available.map(name => (
                <button key={name} type="button" onClick={() => handleSelectName(name)}
                  className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors">
                  {name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Care Plan Panel (provider) — always visible, live updating ───────────────

function CarePlanPanel({
  workflow,
  onSaved,
}: {
  workflow: PatientWorkflow;
  onSaved: (updated: PatientWorkflow) => void;
}) {
  const [services, setServices] = useState<WorkflowService[]>(workflow.services || []);
  const [globalFollowUp, setGlobalFollowUp] = useState(workflow.follow_up_date ? workflow.follow_up_date.split('T')[0] : '');
  const [globalNotes, setGlobalNotes] = useState(workflow.notes || '');
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [preAddName, setPreAddName] = useState<string | null>(null);
  const [depPickerFor, setDepPickerFor] = useState<string | null>(null);
  const [showCancelled, setShowCancelled] = useState(false);

  // Sync only when the workflow identity changes (not on every save),
  // so unsaved newly-added services aren't wiped when the panel stays open.
  const lastSavedServicesRef = useRef<string>(JSON.stringify(workflow.services || []));
  useEffect(() => {
    setServices(workflow.services || []);
    setGlobalFollowUp(workflow.follow_up_date ? workflow.follow_up_date.split('T')[0] : '');
    setGlobalNotes(workflow.notes || '');
    lastSavedServicesRef.current = JSON.stringify(workflow.services || []);
  }, [workflow.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync services when an external update arrives for the same workflow
  // (e.g. customer confirms arrival while provider has care plan open).
  useEffect(() => {
    const incoming = JSON.stringify(workflow.services || []);
    if (incoming !== lastSavedServicesRef.current) {
      lastSavedServicesRef.current = incoming;
      setServices(workflow.services || []);
    }
  }, [workflow.services]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-save: whenever services change (items added, edited, cancelled, collected),
  // persist to DB so the customer view reflects the update without requiring an explicit save.
  const autoSaveRef = useRef<ReturnType<typeof setTimeout>>();
  const didMountRef = useRef(false);
  useEffect(() => {
    if (!didMountRef.current) { didMountRef.current = true; return; }
    clearTimeout(autoSaveRef.current);
    autoSaveRef.current = setTimeout(() => saveServices(services), 600);
    return () => clearTimeout(autoSaveRef.current);
  }, [services]); // eslint-disable-line react-hooks/exhaustive-deps

  // Full catalog always available — services can be repeated in a visit
  const available = [...SERVICE_CATALOG];

  const handleSelectService = (name: string) => {
    setAddOpen(false);
    setPreAddName(name);
  };

  const confirmAddService = (form: PreAddForm) => {
    const newSvc: WorkflowService = {
      id: uid(), name: form.name, status: 'pending', depends_on: [], data: {},
      care_plan_status: 'not_started',
      goal: form.goal, due_date: form.due_date,
      follow_up_date: form.follow_up_date || undefined,
      additional_notes: form.additional_notes || undefined,
    };
    const updated = [...services, newSvc];
    setServices(updated);
    setPreAddName(null);
    saveServices(updated);
  };

  const moveService = (idx: number, dir: -1 | 1) => {
    setServices(prev => {
      const arr = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= arr.length) return arr;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return arr;
    });
  };

  const canRun = (svc: WorkflowService) =>
    svc.depends_on.every(depId => services.find(d => d.id === depId)?.status === 'done');

  const markDone = async (id: string) => {
    const now = new Date().toISOString();
    const updated = services.map(s => s.id === id ? { ...s, status: 'done' as const, care_plan_status: 'completed' as const, completed_at: s.completed_at ?? now } : s);
    setServices(updated);
    setExpandedId(null);
    await saveServices(updated);
  };

  const resetService = async (id: string) => {
    const updated = services.map(s => s.id === id ? { ...s, status: 'pending' as const, care_plan_status: 'in_progress' as const } : s);
    setServices(updated);
    await saveServices(updated);
  };

  const updateServiceData = (id: string, data: ServiceData) => {
    setServices(prev => prev.map(s => s.id === id ? { ...s, data } : s));
  };

  const updateServicePlan = (id: string, patch: Partial<WorkflowService>) => {
    setServices(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s));
  };

  const toggleDep = (serviceId: string, depId: string) => {
    setServices(prev => {
      const updated = prev.map(s => {
        if (s.id !== serviceId) return s;
        const has = s.depends_on.includes(depId);
        return { ...s, depends_on: has ? s.depends_on.filter(d => d !== depId) : [...s.depends_on, depId] };
      });
      saveServices(updated);
      return updated;
    });
  };

  const liftServiceData = (svcs: WorkflowService[]) => {
    const result: Record<string, unknown> = {};
    for (const svc of svcs) {
      if (svc.status !== 'done') continue;
      const d = svc.data;
      if (svc.name === 'Check Vital Signs') {
        const vs: Record<string, string> = {};
        if (d.bp) vs.bp = d.bp; if (d.pulse) vs.pulse = d.pulse; if (d.temp) vs.temp = d.temp;
        if (d.spo2) vs.spo2 = d.spo2; if (d.weight) vs.weight = d.weight; if (d.height) vs.height = d.height;
        if (Object.keys(vs).length) result.vital_signs = vs;
      }
      if (svc.name === 'Initial Consultation' || svc.name === 'Follow-up Consultation') {
        if (d.chief_complaint) result.chief_complaint = d.chief_complaint;
        if (d.symptoms) result.symptoms = d.symptoms;
        if (d.diagnosis) result.diagnosis = d.diagnosis;
      }
      if (svc.name === 'Order Laboratory Tests') {
        const reqs = d.lab_requests ?? [];
        const active = reqs.filter(r => r.status !== 'cancelled');
        if (active.length > 0) {
          result.lab_tests_ordered = active.map(r =>
            r.status === 'resulted' && r.result_value
              ? `${r.name}: ${r.result_value}${r.reference_range ? ` (Ref: ${r.reference_range})` : ''}`
              : `${r.name} [pending]`
          ).join('; ');
        } else if (d.lab_tests) {
          result.lab_tests_ordered = d.lab_tests;
        }
      }
      if (svc.name === 'Prescribe Medications') {
        const rxItems = d.prescription_items ?? [];
        const collected = rxItems.filter(r => r.status === 'collected');
        const pending = rxItems.filter(r => r.status === 'pending');
        const allItems = [...collected, ...pending];
        if (allItems.length > 0) {
          result.medications_prescribed = allItems
            .map(r => `${r.name} ${r.dosage} ${FREQUENCIES.find(f => f.value === r.frequency)?.label ?? r.frequency} via ${r.route}${r.status === 'collected' ? ' [collected]' : ' [pending]'}`)
            .join('; ');
        } else if (d.medications) {
          result.medications_prescribed = d.medications;
        }
      }
    }
    return result;
  };

  const saveServices = async (svcs: WorkflowService[]) => {
    try {
      const lifted = liftServiceData(svcs);
      const allDone = svcs.length > 0 && svcs.every(s => s.status === 'done');
      const { data, error } = await supabase.from('clinical_workflows').update({
        services: svcs,
        vital_signs: ((lifted.vital_signs as Record<string, string>) ?? workflow.vital_signs) ?? {},
        chief_complaint: (lifted.chief_complaint as string) ?? workflow.chief_complaint,
        symptoms: (lifted.symptoms as string) ?? workflow.symptoms ?? null,
        diagnosis: (lifted.diagnosis as string) ?? workflow.diagnosis ?? null,
        lab_tests_ordered: (lifted.lab_tests_ordered as string) ?? workflow.lab_tests_ordered ?? null,
        medications_prescribed: (lifted.medications_prescribed as string) ?? workflow.medications_prescribed ?? null,
        follow_up_date: globalFollowUp || workflow.follow_up_date || null,
        notes: globalNotes || workflow.notes || null,
        status: allDone ? 'active' : workflow.status,
      }).eq('id', workflow.id).select('*, profiles:patient_id(full_name)').single();
      if (error) throw error;
      lastSavedServicesRef.current = JSON.stringify(svcs);
      if (data) onSaved(data as PatientWorkflow);
    } catch (err: any) {
      toast.error(err.message || 'Failed to save');
    }
  };

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      await saveServices(services);
      toast.success('Care plan updated');
    } finally {
      setSaving(false);
    }
  };

  const cpStatusColor = (s?: string) => ({
    not_started: 'bg-gray-100 text-gray-600',
    in_progress: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  } as Record<string,string>)[s ?? 'not_started'] ?? 'bg-gray-100 text-gray-600';

  const cpStatusLabel = (s?: string) => ({
    not_started: 'Not Started',
    in_progress: 'In Progress',
    completed: 'Completed',
    cancelled: 'Cancelled',
  } as Record<string,string>)[s ?? 'not_started'] ?? 'Not Started';

  const doneCount = services.filter(s => s.status === 'done').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-teal-600" />
          <h3 className="text-base font-semibold text-gray-900">Care Plan</h3>
          <span className="text-xs font-medium text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full">Live</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500">{doneCount}/{services.length} services done</span>
          <button onClick={handleSaveAll} disabled={saving}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors disabled:opacity-50">
            {saving ? <span className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent" /> : <Save className="w-3 h-3" />}
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {/* Chief complaint (auto-populated) */}
      {workflow.chief_complaint && (
        <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-0.5">Chief Complaint</p>
          <p className="text-sm text-blue-900">{workflow.chief_complaint}</p>
        </div>
      )}

      {/* Services — each as a care plan item */}
      <div className="space-y-3">
        {services.filter(s => s.care_plan_status !== 'cancelled').length === 0 && services.filter(s => s.care_plan_status === 'cancelled').length === 0 && (
          <p className="text-sm text-gray-400 text-center py-6 border-2 border-dashed border-gray-200 rounded-xl">
            No services yet.
          </p>
        )}

        {services.filter(s => s.care_plan_status !== 'cancelled').map((svc, idx) => {
          const blockedBy = svc.depends_on
            .map(id => services.find(s => s.id === id))
            .filter((s): s is WorkflowService => !!s && s.status !== 'done');
          const runnable = canRun(svc) && svc.status === 'pending';
          const isDone = svc.status === 'done';
          const isExpanded = expandedId === svc.id;

          // Compute care_plan_status from actual item states so stale DB values never mislead
          const rxItems = svc.name === 'Prescribe Medications'
            ? (svc.data?.prescription_items ?? []).filter(i => i.status !== 'cancelled')
            : [];
          const labItems = svc.name === 'Order Laboratory Tests'
            ? (svc.data?.lab_requests ?? []).filter(r => r.status !== 'cancelled')
            : [];
          const computedCpStatus: WorkflowService['care_plan_status'] = isDone ? 'completed' : (() => {
            if (svc.name === 'Prescribe Medications' && rxItems.length > 0) {
              const col = rxItems.filter(i => i.status === 'collected');
              return col.length === rxItems.length ? 'completed' : col.length > 0 ? 'in_progress' : 'not_started';
            }
            if (svc.name === 'Order Laboratory Tests' && labItems.length > 0) {
              const res = labItems.filter(r => r.status === 'resulted');
              return res.length === labItems.length ? 'completed' : res.length > 0 ? 'in_progress' : 'not_started';
            }
            if (svc.name === 'Medical Transport') {
              const mtStatus = svc.data?.mt_status;
              const coreSet = !!(svc.data?.mt_priority || svc.data?.mt_transporter_name || svc.data?.mt_departure_point || svc.data?.mt_destination_name);
              if (mtStatus === 'Arrived/Delivered') return 'completed';
              if (mtStatus === 'Cancelled') return 'cancelled';
              if (mtStatus === 'Disputed') return 'in_progress';
              if (mtStatus === 'Pending Confirmation') return 'in_progress';
              if (mtStatus === 'In-progress') return 'in_progress';
              if (coreSet) return 'in_progress';
              return 'not_started';
            }
            return svc.care_plan_status ?? 'not_started';
          })();

          return (
            <div key={svc.id} className={`rounded-xl border transition-all ${isDone ? 'border-green-200 bg-green-50/60' : isExpanded ? 'border-blue-300 bg-blue-50/30 shadow-sm' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
              {/* Service header row */}
              <div className="flex items-center gap-2.5 px-4 py-3">
                <div className="flex flex-col gap-0.5 flex-shrink-0">
                  <button type="button" onClick={() => moveService(idx, -1)} disabled={idx === 0} className="p-0.5 rounded text-gray-400 hover:text-gray-700 disabled:opacity-20"><ChevronUp className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => moveService(idx, 1)} disabled={idx === services.length - 1} className="p-0.5 rounded text-gray-400 hover:text-gray-700 disabled:opacity-20"><ChevronDown className="w-3.5 h-3.5" /></button>
                </div>
                <span className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center flex-shrink-0 ${isDone ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                  {isDone ? <CheckCircle className="w-3.5 h-3.5" /> : idx + 1}
                </span>

                {/* Click name to expand form */}
                <button type="button"
                  className={`flex-1 text-sm font-medium text-left flex items-center gap-1.5 transition-colors ${isDone ? 'text-gray-500' : 'text-gray-900 hover:text-blue-700'}`}
                  onClick={() => setExpandedId(prev => prev === svc.id ? null : svc.id)}>
                  {svc.name}
                  <ChevronExpand className={`w-3.5 h-3.5 text-gray-400 transition-transform flex-shrink-0 ${isExpanded ? 'rotate-180' : ''}`} />
                </button>

                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cpStatusColor(computedCpStatus)}`}>
                  {svc.name === 'Hospital Admission and Discharge' && svc.data?.admission_status === 'admitted' && computedCpStatus === 'in_progress'
                    ? 'Admitted'
                    : svc.name === 'Hospital Admission and Discharge' && svc.data?.admission_status === 'discharged'
                    ? 'Admitted / Discharged'
                    : cpStatusLabel(computedCpStatus)}
                </span>

                {blockedBy.length > 0 && !isDone && (
                  <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full whitespace-nowrap">Waiting</span>
                )}

                <div className="flex items-center gap-1 flex-shrink-0">
                  <button type="button" title="Set dependencies"
                    onClick={() => setDepPickerFor(depPickerFor === svc.id ? null : svc.id)}
                    className={`p-1.5 rounded-lg transition-colors ${svc.depends_on.length > 0 ? 'text-blue-600 bg-blue-100' : 'text-gray-400 hover:text-blue-500 hover:bg-blue-50'}`}>
                    <Link className="w-3.5 h-3.5" />
                  </button>
                  {isDone ? (
                    <button type="button" title="Reset to pending" onClick={() => resetService(svc.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-colors">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  ) : svc.name !== 'Medical Transport' && svc.name !== 'Hospital Admission and Discharge' && (
                    <button type="button"
                      title={runnable ? 'Mark as done' : blockedBy.length > 0 ? `Waiting for: ${blockedBy.map(b => b.name).join(', ')}` : 'Fill the form and mark done'}
                      onClick={() => runnable && markDone(svc.id)} disabled={!runnable}
                      className={`p-1.5 rounded-lg transition-colors ${runnable ? 'text-green-600 hover:bg-green-50' : 'text-gray-300 cursor-not-allowed'}`}>
                      <Play className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Dependency picker */}
              {depPickerFor === svc.id && (
                <div className="mx-4 mb-2 p-3 bg-white border border-gray-200 rounded-lg shadow-sm">
                  <p className="text-xs font-medium text-gray-500 mb-2">Must complete before this step:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {services.filter(s => s.id !== svc.id).map(s => (
                      <button key={s.id} type="button" onClick={() => toggleDep(svc.id, s.id)}
                        className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${svc.depends_on.includes(s.id) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'}`}>
                        {s.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Expanded panel — service report only */}
              {isExpanded && (
                <div className="px-4 pb-4 space-y-4 border-t border-gray-100 pt-3">
                  {/* Care plan fields — always editable, no status picker */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Care Plan Details</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">Purpose of Service</label>
                        <div className="flex items-center gap-1.5">
                          <input type="text" value={svc.goal ?? ''} onChange={e => updateServicePlan(svc.id, { goal: e.target.value })} placeholder="Why is this service being ordered?"
                            className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none bg-gray-50" />
                          <MicButton value={svc.goal ?? ''} onChange={v => updateServicePlan(svc.id, { goal: v })} />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Due Date</label>
                        <input type="date" value={svc.due_date ?? ''} onChange={e => updateServicePlan(svc.id, { due_date: e.target.value })}
                          className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none bg-gray-50" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Follow-up Date <span className="text-gray-400 font-normal">(optional)</span></label>
                        <input type="date" value={svc.follow_up_date ?? ''} onChange={e => updateServicePlan(svc.id, { follow_up_date: e.target.value })}
                          className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none bg-gray-50" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">Additional Notes <span className="text-gray-400 font-normal">(optional)</span></label>
                        <div className="flex items-start gap-1.5">
                          <textarea rows={2} value={svc.additional_notes ?? ''} onChange={e => updateServicePlan(svc.id, { additional_notes: e.target.value })} placeholder="Extra notes for this service..."
                            className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none resize-none bg-gray-50" />
                          <MicButton value={svc.additional_notes ?? ''} onChange={v => updateServicePlan(svc.id, { additional_notes: v })} className="mt-1" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Service report — only if not done yet (fill on execution), except Hospital Admission which shows its own read-only view */}
                  {(!isDone || svc.name === 'Hospital Admission and Discharge') && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Service Report</p>
                      <div className="bg-white rounded-lg border border-gray-200 p-3">
                        {isDone && svc.name === 'Hospital Admission and Discharge' ? (
                          <HospitalAdmissionReadOnly service={svc} />
                        ) : (
                          <ServiceForm
                          service={svc}
                          onChange={data => updateServiceData(svc.id, data)}
                          patientId={workflow.patient_id}
                          onSaveResults={(cpStatus) => {
                            // cpStatus is computed from the authoritative item list in PrescriptionForm
                            // (or from lab results in LabTestForm). No state-batching dependency.
                            setServices(prev => {
                              const updated = prev.map(s => {
                                if (s.id !== svc.id) return s;
                                let resolvedStatus = s.care_plan_status ?? 'not_started';
                                if (cpStatus !== undefined) {
                                  resolvedStatus = cpStatus;
                                } else {
                                  // Fallback: compute from current state (for lab result saves)
                                  const labReqs: LabTestRequest[] = (s.data?.lab_requests ?? []).filter(r => r.status !== 'cancelled');
                                  if (s.name === 'Order Laboratory Tests' && labReqs.length > 0) {
                                    const resulted = labReqs.filter(r => r.status === 'resulted');
                                    resolvedStatus = resulted.length === labReqs.length ? 'completed'
                                      : resulted.length > 0 ? 'in_progress'
                                      : 'not_started';
                                  }
                                }
                                // Hospital Admission: completing discharge marks service done
                                const isDischarged = s.name === 'Hospital Admission and Discharge' && cpStatus === 'completed';
                                return {
                                  ...s,
                                  care_plan_status: resolvedStatus as WorkflowService['care_plan_status'],
                                  ...(isDischarged ? { status: 'done' as const } : {}),
                                };
                              });
                              saveServices(updated);
                              return updated;
                            });
                          }}
                        />
                        )}
                      </div>
                    </div>
                  )}

                  {/* Completed report (read-only summary, except Hospital Admission which is handled above) */}
                  {isDone && svc.name !== 'Hospital Admission and Discharge' && Object.keys(svc.data).some(k => (svc.data as Record<string,string>)[k]) && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Service Report</p>
                      <div className="bg-gray-50 rounded-lg border border-gray-200 p-3">
                        <ServiceDataDisplay service={svc} />
                      </div>
                    </div>
                  )}

                  {/* Action row */}
                  <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                    {blockedBy.length > 0
                      ? <p className="text-xs text-amber-600">Waiting for: {blockedBy.map(b => b.name).join(', ')}</p>
                      : isDone
                        ? <p className="text-xs text-green-600 font-medium">Service completed.</p>
                        : svc.name === 'Hospital Admission and Discharge'
                          ? <p className="text-xs text-gray-400">Save admission notes to admit, then save discharge notes to complete.</p>
                          : <p className="text-xs text-gray-400">Fill the service report above, then mark as done.</p>
                    }
                    <div className="flex items-center gap-2">
                      {!isDone && (
                        <button type="button" onClick={() => {
                          const updated = services.map(s => s.id === svc.id ? { ...s, status: 'pending' as const, care_plan_status: 'cancelled' as const } : s);
                          setServices(updated);
                          setExpandedId(null);
                          saveServices(updated);
                        }}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 border border-red-200 bg-red-50 rounded-lg hover:bg-red-100 transition-colors">
                          <X className="w-3 h-3" />
                          Cancel Service
                        </button>
                      )}
                      {isDone ? (
                        <button type="button" onClick={() => resetService(svc.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-700 border border-amber-200 bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors">
                          <RotateCcw className="w-3 h-3" />
                          Reset
                        </button>
                      ) : svc.name !== 'Medical Transport' && svc.name !== 'Hospital Admission and Discharge' && (
                        <button type="button" onClick={() => runnable && markDone(svc.id)} disabled={!runnable}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                          <Play className="w-3 h-3" />
                          Mark Done
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Cancelled services — collapsed summary */}
        {(() => {
          const cancelled = services.filter(s => s.care_plan_status === 'cancelled');
          if (cancelled.length === 0) return null;
          return (
            <div className="border border-dashed border-red-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowCancelled(v => !v)}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-red-500 hover:bg-red-50/50 transition-colors"
              >
                <XCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="flex-1 text-left">{cancelled.length} cancelled service{cancelled.length !== 1 ? 's' : ''}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showCancelled ? 'rotate-180' : ''}`} />
              </button>
              {showCancelled && (
                <div className="border-t border-dashed border-red-200 divide-y divide-red-100">
                  {cancelled.map(svc => (
                    <div key={svc.id} className="flex items-center gap-3 px-4 py-2.5 bg-red-50/30">
                      <XCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <span className="text-sm text-gray-500 line-through">{svc.name}</span>
                        {svc.goal && <span className="text-xs text-gray-400 ml-2">— {svc.goal}</span>}
                      </div>
                      <span className="text-xs font-medium text-red-500 bg-red-100 px-2 py-0.5 rounded-full whitespace-nowrap">Cancelled</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </div>
      {preAddName ? (
        <ServicePreAddForm
          name={preAddName}
          onConfirm={confirmAddService}
          onCancel={() => setPreAddName(null)}
        />
      ) : (
        <div className="relative">
          <button type="button" onClick={() => setAddOpen(o => !o)}
            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium">
            <Plus className="w-4 h-4" />
            Add Service
          </button>
          {addOpen && (
            <div className="absolute z-50 left-0 bottom-full mb-1 bg-white border border-gray-200 rounded-lg shadow-xl w-64 max-h-80 overflow-y-auto">
              {available.map(name => (
                <button key={name} type="button" onClick={() => handleSelectService(name)}
                  className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors">
                  {name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Global visit fields */}
      <div className="border-t border-gray-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Follow-up Date (Visit)</label>
          <input type="date" value={globalFollowUp} onChange={e => setGlobalFollowUp(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Additional Notes (Visit)</label>
          <div className="flex items-start gap-1.5">
            <textarea rows={2} value={globalNotes} onChange={e => setGlobalNotes(e.target.value)} placeholder="Any additional notes for this visit..."
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none resize-none" />
            <MicButton value={globalNotes} onChange={v => setGlobalNotes(v)} className="mt-1" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Customer service detail modal ────────────────────────────────────────────

function CustomerServiceDetailModal({ service, workflow, onClose, onServiceUpdated }: { service: WorkflowService; workflow: PatientWorkflow; onClose: () => void; onServiceUpdated?: (updated: WorkflowService) => void; }) {
  const rxItems = service.name === 'Prescribe Medications'
    ? (service.data?.prescription_items ?? []).filter(i => i.status !== 'cancelled') : [];
  const labItems = service.name === 'Order Laboratory Tests'
    ? (service.data?.lab_requests ?? []).filter(r => r.status !== 'cancelled') : [];
  const cpStatus: WorkflowService['care_plan_status'] = service.status === 'done' ? 'completed' : (() => {
    if (service.name === 'Prescribe Medications' && rxItems.length > 0) {
      const col = rxItems.filter(i => i.status === 'collected');
      return col.length === rxItems.length ? 'completed' : col.length > 0 ? 'in_progress' : 'not_started';
    }
    if (service.name === 'Order Laboratory Tests' && labItems.length > 0) {
      const res = labItems.filter(r => r.status === 'resulted');
      return res.length === labItems.length ? 'completed' : res.length > 0 ? 'in_progress' : 'not_started';
    }
    return service.care_plan_status ?? 'not_started';
  })();
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 py-8">
        <div className="fixed inset-0 bg-gray-900/60" onClick={onClose} />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-semibold text-gray-900">{service.name}</h2>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
          </div>
          <div className="p-5 space-y-4">
            {/* Status */}
            <div className="flex items-center gap-2">
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${service.status === 'done' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                {service.status === 'done' ? 'Completed' : 'Pending'}
              </span>
              {cpStatus && cpStatus !== 'not_started' && (
                <span className="text-xs text-gray-500 capitalize">{cpStatus.replace('_',' ')}</span>
              )}
            </div>

            {/* Care plan fields */}
            {service.goal && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Purpose</p>
                <p className="text-sm text-gray-800">{service.goal}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              {service.due_date && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Due Date</p>
                  <p className="text-sm text-gray-800">{new Date(service.due_date).toLocaleDateString()}</p>
                </div>
              )}
              {service.follow_up_date && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Follow-up</p>
                  <p className="text-sm text-gray-800">{new Date(service.follow_up_date).toLocaleDateString()}</p>
                </div>
              )}
            </div>
            {service.additional_notes && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Notes</p>
                <p className="text-sm text-gray-800 leading-relaxed">{service.additional_notes}</p>
              </div>
            )}

            {/* Service clinical data (if completed) */}
            {service.status === 'done' && Object.keys(service.data).length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Clinical Data</p>
                <div className="bg-gray-50 rounded-lg border border-gray-200 p-3">
                  <ServiceDataDisplay service={service} />
                </div>
              </div>
            )}

            {/* Lab results — show regardless of service completion status */}
            {(() => {
              const labReqs = (service.data?.lab_requests ?? []).filter(r => r.status !== 'cancelled');
              if (labReqs.length === 0 && !service.data?.lab_notes) return null;
              return (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Test Results</p>
                  <div className="space-y-1.5">
                    {service.data?.lab_notes && (
                      <p className="text-xs text-gray-600"><span className="font-medium">Lab Notes:</span> {service.data.lab_notes}</p>
                    )}
                    {labReqs.map(req => (
                      <div key={req.id} className={`rounded-lg px-3 py-2 border text-xs ${req.status === 'resulted' ? 'border-green-200 bg-green-50' : 'border-yellow-200 bg-yellow-50/50'}`}>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${req.status === 'resulted' ? 'bg-green-500' : 'bg-yellow-400'}`} />
                          <span className="font-medium text-gray-800">{req.name}</span>
                          <span className="text-gray-400">({req.category})</span>
                          {req.result_value
                            ? <span className="ml-auto font-semibold text-green-700">{req.result_value}</span>
                            : <span className="ml-auto text-yellow-600">Awaiting result</span>}
                        </div>
                        {req.reference_range && <p className="text-gray-500 mt-0.5 ml-3.5">Ref: {req.reference_range}</p>}
                        {req.result_notes && <p className="text-gray-500 mt-0.5 ml-3.5 italic">{req.result_notes}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Prescribed medications — show regardless of service completion status */}
            {(() => {
              const rxItems = (service.data?.prescription_items ?? []).filter(i => i.status !== 'cancelled');
              if (rxItems.length === 0 && !service.data?.prescription_notes) return null;
              return (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Prescribed Medications</p>
                  <div className="space-y-1.5">
                    {service.data?.prescription_notes && (
                      <p className="text-xs text-gray-600"><span className="font-medium">Notes:</span> {service.data.prescription_notes}</p>
                    )}
                    {rxItems.map(item => (
                      <div key={item.id} className={`rounded-lg px-3 py-2 border text-xs ${item.status === 'collected' ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50/40'}`}>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${item.status === 'collected' ? 'bg-green-500' : 'bg-amber-400'}`} />
                          <span className="font-medium text-gray-800">{item.name}</span>
                          <span className="text-gray-500">{item.dosage}</span>
                          <span className="text-gray-400">{FREQUENCIES.find(f => f.value === item.frequency)?.label ?? item.frequency}</span>
                          <span className="text-gray-400">via {ROUTES.find(r => r.value === item.route)?.label ?? item.route}</span>
                          <span className={`ml-auto font-semibold ${item.status === 'collected' ? 'text-green-700' : 'text-amber-600'}`}>
                            {item.status === 'collected' ? 'Dispensed' : 'Pending'}
                          </span>
                        </div>
                        {item.prescribed_by && <p className="text-gray-500 mt-0.5 ml-3.5">By: {item.prescribed_by}</p>}
                        {(item.start_date || item.end_date) && (
                          <p className="text-gray-500 mt-0.5 ml-3.5">
                            {item.start_date && `Started: ${new Date(item.start_date).toLocaleDateString()}`}
                            {item.start_date && item.end_date ? ' · ' : ''}
                            {item.end_date && `Ends: ${new Date(item.end_date).toLocaleDateString()}`}
                          </p>
                        )}
                        {item.notes && <p className="text-gray-500 mt-0.5 ml-3.5 italic">{item.notes}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
            {/* Medical Transport — show regardless of service completion status */}
            {service.name === 'Medical Transport' && (() => {
              const d = service.data ?? {};
              const coreSet = !!(d.mt_priority || d.mt_transporter_name || d.mt_departure_point || d.mt_destination_name);
              const mtStatus = (!coreSet && (!d.mt_status || d.mt_status === 'In-progress')) ? 'Not Started' : (d.mt_status ?? 'Not Started');
              const hasMtData = coreSet || !!d.mt_tracking_id || !!d.mt_what_transported || !!d.mt_arrival_condition;
              if (!hasMtData) return null;
              const arrivalVisible = mtStatus === 'Pending Confirmation' || mtStatus === 'Arrived/Delivered' || mtStatus === 'Disputed';
              const mtStatusColor: Record<string, string> = {
                'Not Started': 'bg-gray-100 text-gray-500',
                'In-progress': 'bg-blue-100 text-blue-700',
                'Cancelled': 'bg-gray-200 text-gray-500',
                'Pending Confirmation': 'bg-amber-100 text-amber-700',
                'Arrived/Delivered': 'bg-green-100 text-green-700',
                'Disputed': 'bg-red-100 text-red-700',
              };
              return (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Transport Details</p>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${mtStatusColor[mtStatus] ?? 'bg-gray-100 text-gray-500'}`}>{mtStatus}</span>
                    {d.mt_tracking_id && <span className="text-xs text-gray-400 font-mono ml-auto">ID: {d.mt_tracking_id}</span>}
                  </div>
                  <div className="space-y-1.5 text-xs bg-gray-50 rounded-lg border border-gray-200 px-3 py-2.5">
                    {d.mt_priority && (
                      <p><span className={`font-semibold px-1.5 py-0.5 rounded ${d.mt_priority === 'Emergency' ? 'bg-red-100 text-red-700' : 'bg-blue-50 text-blue-700'}`}>{d.mt_priority}</span></p>
                    )}
                    {d.mt_transporter_name && (
                      <p className="text-gray-700"><span className="font-medium text-gray-500">Transporter:</span> {d.mt_transporter_name}</p>
                    )}
                    {d.mt_transporter_phone && (
                      <p className="text-gray-700"><span className="font-medium text-gray-500">Phone:</span> {d.mt_transporter_phone}</p>
                    )}
                    {d.mt_transporter_email && (
                      <p className="text-gray-700"><span className="font-medium text-gray-500">Email:</span> {d.mt_transporter_email}</p>
                    )}
                    {d.mt_vehicle_info && (
                      <p className="text-gray-700"><span className="font-medium text-gray-500">Vehicle:</span> {d.mt_vehicle_info}</p>
                    )}
                    {d.mt_departure_point && (
                      <p className="text-gray-700"><span className="font-medium text-gray-500">Departure:</span> {d.mt_departure_point}{(d.mt_departure_date || d.mt_departure_time) ? ` · ${[d.mt_departure_date ? new Date(d.mt_departure_date).toLocaleDateString() : '', d.mt_departure_time ?? ''].filter(Boolean).join(' at ')}` : ''}</p>
                    )}
                    {d.mt_destination_name && (
                      <p className="text-gray-700"><span className="font-medium text-gray-500">Destination:</span> {d.mt_destination_name}{d.mt_destination_type ? ` (${d.mt_destination_type})` : ''}</p>
                    )}
                    {(d.mt_duration_end_date || d.mt_duration_end_time) && (
                      <p className="text-gray-700"><span className="font-medium text-gray-500">Expected:</span> {[d.mt_duration_end_date ? new Date(d.mt_duration_end_date).toLocaleDateString() : '', d.mt_duration_end_time ?? ''].filter(Boolean).join(' at ')}</p>
                    )}
                    {d.mt_receiver_name && (
                      <p className="text-gray-700"><span className="font-medium text-gray-500">Receiver:</span> {d.mt_receiver_name}{d.mt_receiver_phone ? ` · ${d.mt_receiver_phone}` : ''}{d.mt_receiver_email ? ` · ${d.mt_receiver_email}` : ''}</p>
                    )}
                    {d.mt_what_transported && (
                      <p className="text-gray-700"><span className="font-medium text-gray-500">Transporting:</span> {d.mt_what_transported}{d.mt_item_name ? ` — ${d.mt_item_name}` : ''}{d.mt_item_quantity ? ` (${d.mt_item_quantity})` : ''}</p>
                    )}
                    {d.mt_item_temp && (
                      <p className="text-gray-700"><span className="font-medium text-gray-500">Temperature:</span> {d.mt_item_temp}</p>
                    )}
                    {d.mt_item_container && (
                      <p className="text-gray-700"><span className="font-medium text-gray-500">Container:</span> {d.mt_item_container}{d.mt_item_preservative ? ` · Preservative: ${d.mt_item_preservative}` : ''}</p>
                    )}
                    {/* Arrival details — only shown after Save Arrival (Pending Confirmation or later) */}
                    {arrivalVisible && d.mt_arrival_condition && (
                      <div className="border-t border-gray-200 pt-1.5 mt-1.5 space-y-0.5">
                        <p className={`font-semibold ${d.mt_arrival_condition === 'Satisfactory/Accepted' ? 'text-green-700' : 'text-red-600'}`}>
                          Arrived: {d.mt_arrival_condition}
                          {d.mt_arrival_date ? ` on ${new Date(d.mt_arrival_date).toLocaleDateString()}` : ''}
                          {d.mt_arrival_time ? ` at ${d.mt_arrival_time}` : ''}
                        </p>
                      </div>
                    )}
                    {d.notes && <p className="text-gray-500 italic border-t border-gray-100 pt-1.5 mt-1">{d.notes}</p>}
                  </div>
                  {/* Customer confirm / dispute actions */}
                  {mtStatus === 'Pending Confirmation' && (
                    <div className="flex gap-2 mt-3">
                      <button type="button"
                        onClick={async () => {
                          const newData = { ...d, mt_status: 'Arrived/Delivered', mt_confirmed_at: new Date().toISOString() };
                          const updatedSvc = { ...service, data: newData, status: 'done' as const, care_plan_status: 'completed' as const };
                          const updatedServices = workflow.services.map(s => s.id === service.id ? updatedSvc : s);
                          const { error } = await supabase.from('clinical_workflows').update({ services: updatedServices }).eq('id', workflow.id);
                          if (error) { toast.error('Failed to confirm: ' + error.message); return; }
                          onServiceUpdated?.(updatedSvc);
                          toast.success('Transport confirmed — service marked as done');
                          onClose();
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors">
                        <CheckCircle className="w-3.5 h-3.5" />
                        Confirm Arrival / Delivery
                      </button>
                      <button type="button"
                        onClick={async () => {
                          const newData = { ...d, mt_status: 'Disputed', mt_disputed_at: new Date().toISOString() };
                          const updatedSvc = { ...service, data: newData };
                          const updatedServices = workflow.services.map(s => s.id === service.id ? updatedSvc : s);
                          const { error } = await supabase.from('clinical_workflows').update({ services: updatedServices }).eq('id', workflow.id);
                          if (error) { toast.error('Failed to open dispute: ' + error.message); return; }
                          onServiceUpdated?.(updatedSvc);
                          toast.info('Redirecting to File a Regulatory Complaint...');
                          const params = new URLSearchParams({
                            tab: 'regulatory-complaints',
                            ref: d.mt_tracking_id || '',
                            transporter: d.mt_transporter_name || '',
                            wf: workflow.id,
                            svc: service.id,
                          });
                          window.location.href = `/self-care?${params.toString()}`;
                          onClose();
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 hover:bg-red-100 rounded-lg transition-colors">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Open Dispute
                      </button>
                    </div>
                  )}
                  {mtStatus === 'Arrived/Delivered' && (
                    <div className="flex gap-2 mt-3">
                      <button type="button"
                        onClick={async () => {
                          const newData = { ...d, mt_status: 'Disputed', mt_disputed_at: new Date().toISOString() };
                          const updatedSvc = { ...service, data: newData };
                          const updatedServices = workflow.services.map(s => s.id === service.id ? updatedSvc : s);
                          const { error } = await supabase.from('clinical_workflows').update({ services: updatedServices }).eq('id', workflow.id);
                          if (error) { toast.error('Failed to open dispute: ' + error.message); return; }
                          onServiceUpdated?.(updatedSvc);
                          toast.info('Redirecting to File a Regulatory Complaint...');
                          const params = new URLSearchParams({
                            tab: 'regulatory-complaints',
                            ref: d.mt_tracking_id || '',
                            transporter: d.mt_transporter_name || '',
                            wf: workflow.id,
                            svc: service.id,
                          });
                          window.location.href = `/self-care?${params.toString()}`;
                          onClose();
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 hover:bg-red-100 rounded-lg transition-colors">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Open Dispute
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Customer services view ───────────────────────────────────────────────────

function CustomerServicesView({ workflow, onWorkflowUpdate }: { workflow: PatientWorkflow; onWorkflowUpdate?: (updated: PatientWorkflow) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [viewingService, setViewingService] = useState<WorkflowService | null>(null);
  const [showCancelledCustomer, setShowCancelledCustomer] = useState(false);
  const [localServices, setLocalServices] = useState<WorkflowService[]>(workflow.services || []);

  // Keep local copy in sync when parent workflow changes
  useEffect(() => { setLocalServices(workflow.services || []); }, [workflow.services]);

  const services = localServices;
  const activeServices = services.filter(s => s.care_plan_status !== 'cancelled');
  const cancelledServices = services.filter(s => s.care_plan_status === 'cancelled');

  const handleServiceUpdated = (updated: WorkflowService) => {
    const updatedServices = localServices.map(s => s.id === updated.id ? updated : s);
    setLocalServices(updatedServices);
    setViewingService(updated);
    onWorkflowUpdate?.({ ...workflow, services: updatedServices });
  };

  const getDepNames = (svc: WorkflowService) =>
    svc.depends_on.map(id => services.find(s => s.id === id)?.name).filter(Boolean);

  const cpStatusColor = (s?: string) => ({
    not_started: 'bg-gray-100 text-gray-500',
    in_progress: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  } as Record<string,string>)[s ?? 'not_started'] ?? 'bg-gray-100 text-gray-500';

  return (
    <>
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors mt-2"
      >
        <ChevronExpand className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        {expanded ? 'Hide' : 'View'} Services ({activeServices.length}{cancelledServices.length > 0 ? ` + ${cancelledServices.length} cancelled` : ''})
      </button>

      {expanded && (
        <div className="mt-3 space-y-2">
          {activeServices.length === 0 && cancelledServices.length === 0 && <p className="text-sm text-gray-400">No services scheduled.</p>}
          {activeServices.map((svc, idx) => {
            const deps = getDepNames(svc);
            const isDone = svc.status === 'done';
            const labReqs = svc.name === 'Order Laboratory Tests'
              ? (svc.data?.lab_requests ?? []).filter(r => r.status !== 'cancelled')
              : [];
            const hasLab = labReqs.length > 0 || !!svc.data?.lab_notes;
            const rxItems = svc.name === 'Prescribe Medications'
              ? (svc.data?.prescription_items ?? []).filter(r => r.status !== 'cancelled')
              : [];
            const hasRx = rxItems.length > 0 || !!svc.data?.prescription_notes;

            // Compute care_plan_status dynamically so stale stored values don't mislead
            const computedCpStatus: WorkflowService['care_plan_status'] = (() => {
              if (svc.name === 'Prescribe Medications' && rxItems.length > 0) {
                const collected = rxItems.filter(i => i.status === 'collected');
                if (collected.length === rxItems.length) return 'completed';
                if (collected.length > 0) return 'in_progress';
                return 'not_started';
              }
              if (svc.name === 'Order Laboratory Tests' && labReqs.length > 0) {
                const resulted = labReqs.filter(r => r.status === 'resulted');
                if (resulted.length === labReqs.length) return 'completed';
                if (resulted.length > 0) return 'in_progress';
                return 'not_started';
              }
              if (svc.name === 'Medical Transport') {
                const mtStatus = svc.data?.mt_status;
                const coreSet = !!svc.data?.mt_priority && !!svc.data?.mt_transporter_name && !!svc.data?.mt_departure_point && !!svc.data?.mt_destination_name;
                if (mtStatus === 'Arrived/Delivered') return 'completed';
                if (mtStatus === 'Cancelled') return 'cancelled';
                if (mtStatus === 'In-progress' || mtStatus === 'Pending Confirmation' || mtStatus === 'Disputed') return 'in_progress';
                if (coreSet) return 'in_progress';
                return 'not_started';
              }
              return svc.care_plan_status ?? 'not_started';
            })();
            return (
              <div key={svc.id} className={`rounded-xl border px-4 py-3 ${isDone ? 'border-green-200 bg-green-50/60' : 'border-gray-200 bg-white'}`}>
                <div className="flex items-start gap-3">
                  <span className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center flex-shrink-0 mt-0.5 ${isDone ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                    {isDone ? <CheckCircle className="w-3.5 h-3.5" /> : idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-gray-900">{svc.name}</span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cpStatusColor(computedCpStatus)}`}>
                        {svc.name === 'Hospital Admission and Discharge' && svc.data?.admission_status === 'admitted' && computedCpStatus === 'in_progress'
                          ? 'Admitted'
                          : svc.name === 'Hospital Admission and Discharge' && svc.data?.admission_status === 'discharged'
                          ? 'Admitted / Discharged'
                          : (computedCpStatus ?? 'not_started').replace('_',' ').replace(/\b\w/g,c=>c.toUpperCase())}
                      </span>
                    </div>
                    {svc.goal && <p className="text-xs text-gray-500 mt-0.5">Purpose: {svc.goal}</p>}
                    {deps.length > 0 && (
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        <ArrowRight className="w-3 h-3 text-gray-400" />
                        <span className="text-xs text-gray-400">Depends on:</span>
                        {deps.map(d => <span key={d} className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">{d}</span>)}
                      </div>
                    )}
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      {svc.due_date && <span className="text-xs text-gray-400">Due: {new Date(svc.due_date).toLocaleDateString()}</span>}
                      {svc.follow_up_date && <span className="text-xs text-gray-400">Follow-up: {new Date(svc.follow_up_date).toLocaleDateString()}</span>}
                    </div>

                    {/* Lab test results — visible as results come in, not gated on service completion */}
                    {hasLab && (
                      <div className="mt-2 pt-2 border-t border-gray-100 space-y-1.5">
                        {svc.data?.lab_notes && (
                          <p className="text-xs text-gray-600"><span className="font-semibold">Lab Notes:</span> {svc.data.lab_notes}</p>
                        )}
                        {labReqs.length > 0 && (
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Test Results</p>
                            {labReqs.map(req => (
                              <div key={req.id} className={`rounded-lg border px-3 py-1.5 text-xs ${req.status === 'resulted' ? 'border-green-200 bg-green-50' : 'border-yellow-200 bg-yellow-50/40'}`}>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${req.status === 'resulted' ? 'bg-green-500' : 'bg-yellow-400'}`} />
                                  <span className="font-medium text-gray-800">{req.name}</span>
                                  <span className="text-gray-400">({req.category})</span>
                                  {req.result_value
                                    ? <span className="ml-auto font-semibold text-green-700">{req.result_value}</span>
                                    : <span className="ml-auto text-yellow-600">Awaiting result</span>
                                  }
                                </div>
                                {req.reference_range && (
                                  <p className="text-gray-500 mt-0.5 ml-3.5">Ref: {req.reference_range}</p>
                                )}
                                {req.result_notes && (
                                  <p className="text-gray-500 mt-0.5 ml-3.5 italic">{req.result_notes}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Prescription items — visible as medications are collected, not gated on service completion */}
                    {hasRx && (
                      <div className="mt-2 pt-2 border-t border-gray-100 space-y-1.5">
                        {svc.data?.prescription_notes && (
                          <p className="text-xs text-gray-600"><span className="font-semibold">Notes:</span> {svc.data.prescription_notes}</p>
                        )}
                        {rxItems.length > 0 && (
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Prescribed Medications</p>
                            {rxItems.map(item => (
                              <div key={item.id} className={`rounded-lg border px-3 py-1.5 text-xs ${item.status === 'collected' ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50/40'}`}>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${item.status === 'collected' ? 'bg-green-500' : 'bg-amber-400'}`} />
                                  <span className="font-medium text-gray-800">{item.name}</span>
                                  <span className="text-gray-500">{item.dosage}</span>
                                  <span className="text-gray-400">{FREQUENCIES.find(f => f.value === item.frequency)?.label ?? item.frequency}</span>
                                  <span className="text-gray-400">via {ROUTES.find(r => r.value === item.route)?.label ?? item.route}</span>
                                  <span className={`ml-auto font-semibold ${item.status === 'collected' ? 'text-green-700' : 'text-amber-600'}`}>
                                    {item.status === 'collected' ? 'Collected' : 'Pending'}
                                  </span>
                                </div>
                                {item.prescribed_by && (
                                  <p className="text-gray-500 mt-0.5 ml-3.5">By: {item.prescribed_by}</p>
                                )}
                                {(item.start_date || item.end_date) && (
                                  <p className="text-gray-500 mt-0.5 ml-3.5">
                                    {item.start_date && `Started: ${new Date(item.start_date).toLocaleDateString()}`}
                                    {item.start_date && item.end_date ? ' · ' : ''}
                                    {item.end_date && `Ends: ${new Date(item.end_date).toLocaleDateString()}`}
                                  </p>
                                )}
                                {item.notes && (
                                  <p className="text-gray-500 mt-0.5 ml-3.5 italic">{item.notes}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {/* Medical Transport — visible as details are entered */}
                    {svc.name === 'Medical Transport' && (() => {
                      const d = svc.data ?? {};
                      const coreSet = !!(d.mt_priority || d.mt_transporter_name || d.mt_departure_point || d.mt_destination_name);
                      const mtStatus = (!coreSet && (!d.mt_status || d.mt_status === 'In-progress')) ? 'Not Started' : (d.mt_status ?? 'Not Started');
                      const hasMtData = coreSet || !!d.mt_tracking_id || !!d.mt_what_transported || !!d.mt_arrival_condition;
                      if (!hasMtData) return null;
                      const mtStatusColor: Record<string, string> = {
                        'Not Started': 'bg-gray-100 text-gray-500',
                        'In-progress': 'bg-blue-100 text-blue-700',
                        'Cancelled': 'bg-gray-200 text-gray-500',
                        'Pending Confirmation': 'bg-amber-100 text-amber-700',
                        'Arrived/Delivered': 'bg-green-100 text-green-700',
                        'Disputed': 'bg-red-100 text-red-700',
                      };
                      return (
                        <div className="mt-2 pt-2 border-t border-gray-100 space-y-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Transport Details</p>
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${mtStatusColor[mtStatus] ?? 'bg-gray-100 text-gray-500'}`}>{mtStatus}</span>
                            {d.mt_tracking_id && <span className="text-xs text-gray-400 font-mono ml-auto">ID: {d.mt_tracking_id}</span>}
                          </div>
                          <div className="rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-2.5 space-y-1.5 text-xs">
                            {d.mt_priority && (
                              <div className="flex gap-1.5">
                                <span className={`font-semibold px-1.5 py-0.5 rounded text-xs ${d.mt_priority === 'Emergency' ? 'bg-red-100 text-red-700' : 'bg-blue-50 text-blue-700'}`}>{d.mt_priority}</span>
                              </div>
                            )}
                            {d.mt_transporter_name && (
                              <p className="text-gray-700"><span className="font-medium text-gray-500">Transporter:</span> {d.mt_transporter_name}{d.mt_transporter_phone ? ` · ${d.mt_transporter_phone}` : ''}</p>
                            )}
                            {d.mt_vehicle_info && (
                              <p className="text-gray-700"><span className="font-medium text-gray-500">Vehicle:</span> {d.mt_vehicle_info}</p>
                            )}
                            {d.mt_departure_point && (
                              <p className="text-gray-700"><span className="font-medium text-gray-500">From:</span> {d.mt_departure_point}{(d.mt_departure_date || d.mt_departure_time) ? ` · ${[d.mt_departure_date ? new Date(d.mt_departure_date).toLocaleDateString() : '', d.mt_departure_time ?? ''].filter(Boolean).join(' at ')}` : ''}</p>
                            )}
                            {d.mt_destination_name && (
                              <p className="text-gray-700"><span className="font-medium text-gray-500">To:</span> {d.mt_destination_name}{d.mt_destination_type ? ` (${d.mt_destination_type})` : ''}{(d.mt_duration_end_date || d.mt_duration_end_time) ? ` · Expected ${[d.mt_duration_end_date ? new Date(d.mt_duration_end_date).toLocaleDateString() : '', d.mt_duration_end_time ?? ''].filter(Boolean).join(' at ')}` : ''}</p>
                            )}
                            {d.mt_what_transported && (
                              <p className="text-gray-700"><span className="font-medium text-gray-500">Transporting:</span> {d.mt_what_transported}{d.mt_item_name ? ` — ${d.mt_item_name}` : ''}</p>
                            )}
                            {d.mt_receiver_name && (
                              <p className="text-gray-700"><span className="font-medium text-gray-500">Receiver:</span> {d.mt_receiver_name}</p>
                            )}
                            {d.mt_item_temp && (
                              <p className="text-gray-700"><span className="font-medium text-gray-500">Temperature:</span> {d.mt_item_temp}</p>
                            )}
                            {d.mt_item_container && (
                              <p className="text-gray-700"><span className="font-medium text-gray-500">Container:</span> {d.mt_item_container}{d.mt_item_preservative ? ` · ${d.mt_item_preservative}` : ''}</p>
                            )}
                            {/* Arrival details only shown after Save Arrival (Pending Confirmation or later) */}
                            {(mtStatus === 'Pending Confirmation' || mtStatus === 'Arrived/Delivered' || mtStatus === 'Disputed') && d.mt_arrival_condition && (
                              <p className={`font-medium border-t border-gray-100 pt-1 mt-1 ${d.mt_arrival_condition === 'Satisfactory/Accepted' ? 'text-green-700' : 'text-red-600'}`}>
                                Arrived: {d.mt_arrival_condition}{d.mt_arrival_date ? ` on ${new Date(d.mt_arrival_date).toLocaleDateString()}` : ''}
                              </p>
                            )}
                            {d.notes && <p className="text-gray-500 italic">{d.notes}</p>}
                          </div>
                          {/* Customer confirm / dispute — opens detail modal which has MedicalTransportForm in customer mode */}
                          {mtStatus === 'Pending Confirmation' && (
                            <div className="flex gap-2">
                              <button type="button" onClick={() => setViewingService(svc)}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors">
                                <CheckCircle className="w-3 h-3" />
                                Confirm / Dispute
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Hospital Admission & Discharge — visible as details are entered */}
                    {svc.name === 'Hospital Admission and Discharge' && (() => {
                      const d = svc.data ?? {};
                      const admStatus = d.admission_status;
                      if (!admStatus && !d.admission_notes && !d.admission_date) return null;
                      const fmt = (iso?: string) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
                      return (
                        <div className="mt-2 pt-2 border-t border-gray-100 space-y-2">
                          {/* Admission block */}
                          {(d.admission_date || d.admission_notes) && (
                            <div className="rounded-lg border border-blue-200 bg-blue-50/40 px-3 py-2.5 space-y-1 text-xs">
                              <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Admission</p>
                              {d.admission_date && (
                                <p className="text-gray-700"><span className="font-medium text-gray-500">Date Admitted:</span> {fmt(d.admission_date)}</p>
                              )}
                              {d.admission_notes && (
                                <p className="text-gray-700 whitespace-pre-wrap"><span className="font-medium text-gray-500">Notes:</span> {d.admission_notes}</p>
                              )}
                            </div>
                          )}
                          {/* Discharge block — only once discharged */}
                          {admStatus === 'discharged' && (d.discharge_date || d.discharge_notes) && (
                            <div className="rounded-lg border border-green-200 bg-green-50/40 px-3 py-2.5 space-y-1 text-xs">
                              <p className="text-xs font-semibold text-green-700 uppercase tracking-wide">Discharge</p>
                              {d.discharge_date && (
                                <p className="text-gray-700"><span className="font-medium text-gray-500">Date Discharged:</span> {fmt(d.discharge_date)}</p>
                              )}
                              {d.discharge_notes && (
                                <p className="text-gray-700 whitespace-pre-wrap"><span className="font-medium text-gray-500">Notes:</span> {d.discharge_notes}</p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                  </div>
                  {(isDone || svc.name === 'Medical Transport' || svc.name === 'Hospital Admission and Discharge') && (
                    <button type="button" onClick={() => setViewingService(svc)}
                      className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium whitespace-nowrap mt-0.5 flex-shrink-0">
                      <Eye className="w-3.5 h-3.5" />
                      Details
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Cancelled services — collapsed summary */}
          {cancelledServices.length > 0 && (
            <div className="border border-dashed border-red-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowCancelledCustomer(v => !v)}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-red-500 hover:bg-red-50/50 transition-colors"
              >
                <XCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="flex-1 text-left">{cancelledServices.length} cancelled service{cancelledServices.length !== 1 ? 's' : ''}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showCancelledCustomer ? 'rotate-180' : ''}`} />
              </button>
              {showCancelledCustomer && (
                <div className="border-t border-dashed border-red-200 divide-y divide-red-100">
                  {cancelledServices.map(svc => (
                    <div key={svc.id} className="flex items-center gap-3 px-4 py-2.5 bg-red-50/30">
                      <XCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <span className="text-sm text-gray-500 line-through">{svc.name}</span>
                        {svc.goal && <span className="text-xs text-gray-400 ml-2">— {svc.goal}</span>}
                      </div>
                      <span className="text-xs font-medium text-red-500 bg-red-100 px-2 py-0.5 rounded-full whitespace-nowrap">Not available</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {viewingService && (
        <CustomerServiceDetailModal
          service={viewingService}
          workflow={{ ...workflow, services: localServices }}
          onClose={() => setViewingService(null)}
          onServiceUpdated={handleServiceUpdated}
        />
      )}
    </>
  );
}

// ─── Lift completed service data into workflow fields ─────────────────────────

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ClinicalWorkflowTracker() {
  const { user } = useAuthStore();
  const [workflows, setWorkflows] = useState<PatientWorkflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'pending' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [userRole, setUserRole] = useState<string>('');
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [createForm, setCreateForm] = useState(DEFAULT_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [completingPlan, setCompletingPlan] = useState<string | null>(null);
  const [expandedCarePlan, setExpandedCarePlan] = useState<string | null>(null);

  useEffect(() => { checkUserRole(); }, [user]);

  useEffect(() => {
    if (userRole) {
      fetchWorkflows();
      if (userRole === 'healthcare') fetchPatients();
    }
  }, [filter, userRole]);

  // Real-time subscription — customers see provider updates (prescriptions, lab results) instantly
  useEffect(() => {
    if (!user?.id || userRole !== 'customer') return;

    const channel = supabase
      .channel(`customer-workflows-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'clinical_workflows',
          filter: `patient_id=eq.${user.id}`,
        },
        (payload) => {
          const updated = payload.new as PatientWorkflow;
          setWorkflows(prev =>
            prev.map(w =>
              w.id === updated.id
                ? { ...w, ...updated, services: updated.services || w.services || [] }
                : w
            )
          );
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user?.id, userRole]);

  const checkUserRole = async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      if (error) throw error;
      setUserRole(data?.role || '');
    } catch (err) { console.error(err); }
  };

  const fetchPatients = async () => {
    const { data } = await supabase.from('profiles').select('id, full_name').eq('role', 'customer').order('full_name');
    setPatients((data || []).filter(p => p.full_name) as PatientOption[]);
  };

  const fetchWorkflows = async () => {
    if (!user?.id) { setLoading(false); return; }
    try {
      let query;
      if (userRole === 'healthcare') {
        query = supabase.from('clinical_workflows').select(`*, profiles:patient_id (full_name)`).eq('provider_id', user.id);
      } else if (userRole === 'customer') {
        query = supabase.from('clinical_workflows').select(`*, profiles:patient_id (full_name), providers:provider_id (full_name)`).eq('patient_id', user.id);
      } else { setWorkflows([]); setLoading(false); return; }
      query = query.order('created_at', { ascending: false });
      if (filter !== 'all') query = query.eq('status', filter);
      const { data, error } = await query;
      if (error) throw error;

      let workflows = (data || []).map(w => ({ ...w, services: w.services || [] }));

      // Auto-transition MT services based on time and complaint state
      if (userRole === 'customer') {
        const now = Date.now();
        const fifteenDays = 15 * 24 * 60 * 60 * 1000;

        // Fetch all complaints for this customer with their status
        const { data: allComplaints } = await supabase
          .from('regulatory_complaints')
          .select('title, status')
          .eq('customer_id', user.id);

        // Split into open vs closed/resolved tracking IDs
        const openTrackingIds = new Set<string>();
        const closedTrackingIds = new Set<string>();
        (allComplaints ?? []).forEach(c => {
          const match = c.title?.match(/MT-[A-Z0-9-]+/);
          if (!match) return;
          const tid = match[0];
          if (c.status === 'resolved' || c.status === 'closed') {
            closedTrackingIds.add(tid);
          } else {
            openTrackingIds.add(tid);
          }
        });

        const needsUpdate: { id: string; services: WorkflowService[] }[] = [];

        workflows = workflows.map(w => {
          let changed = false;
          const updatedServices = (w.services as WorkflowService[]).map(svc => {
            if (svc.name !== 'Medical Transport') return svc;
            const mtStatus = svc.data?.mt_status;
            const trackingId = svc.data?.mt_tracking_id ?? '';

            // Case 1: Disputed + complaint now closed → auto-complete
            if (mtStatus === 'Disputed' && trackingId && closedTrackingIds.has(trackingId) && !openTrackingIds.has(trackingId)) {
              changed = true;
              return {
                ...svc,
                status: 'done' as const,
                care_plan_status: 'completed' as const,
                data: { ...svc.data, mt_status: 'Arrived/Delivered', mt_auto_completed_at: new Date().toISOString() },
              };
            }

            // Case 2: Pending Confirmation for 15+ days
            if (mtStatus === 'Pending Confirmation' && svc.data?.mt_pending_at) {
              const pendingAt = new Date(svc.data.mt_pending_at).getTime();
              if (now - pendingAt >= fifteenDays) {
                const hasOpenDispute = trackingId && openTrackingIds.has(trackingId);
                if (hasOpenDispute) {
                  // Has open complaint → mark Disputed
                  changed = true;
                  return {
                    ...svc,
                    data: { ...svc.data, mt_status: 'Disputed', mt_disputed_at: svc.data.mt_disputed_at ?? new Date().toISOString() },
                  };
                } else {
                  // No open complaint → auto-complete
                  changed = true;
                  return {
                    ...svc,
                    status: 'done' as const,
                    care_plan_status: 'completed' as const,
                    data: { ...svc.data, mt_status: 'Arrived/Delivered', mt_auto_completed_at: new Date().toISOString() },
                  };
                }
              }
            }

            return svc;
          });
          if (changed) needsUpdate.push({ id: w.id, services: updatedServices });
          return changed ? { ...w, services: updatedServices } : w;
        });

        // Persist all transitions to DB
        await Promise.all(
          needsUpdate.map(({ id, services }) =>
            supabase.from('clinical_workflows').update({ services }).eq('id', id)
          )
        );
      }

      setWorkflows(workflows);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load workflows');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWorkflow = async () => {
    if (!createForm.patient_id || !createForm.visit_type) {
      toast.error('Please select a client and visit type');
      return;
    }
    if (createForm.services.length === 0) {
      toast.error('Add at least one service before creating a visit');
      return;
    }
    try {
      setSubmitting(true);
      const { error } = await supabase.from('clinical_workflows').insert({
        patient_id: createForm.patient_id,
        provider_id: user!.id,
        visit_type: createForm.visit_type,
        priority: createForm.priority,
        services: createForm.services,
        vital_signs: {},
        status: 'pending',
      });
      if (error) throw error;
      toast.success('Patient visit created and care plan auto-generated');
      setShowCreateModal(false);
      setCreateForm(DEFAULT_FORM);
      fetchWorkflows();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create visit');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkComplete = async (workflowId: string) => {
    try {
      setCompletingPlan(workflowId);
      const { error } = await supabase.from('clinical_workflows').update({ status: 'completed' }).eq('id', workflowId);
      if (error) throw error;
      toast.success('Visit marked as completed');
      fetchWorkflows();
    } catch (err: any) {
      toast.error(err.message || 'Failed');
    } finally {
      setCompletingPlan(null);
    }
  };

  const handleWorkflowSaved = (updated: PatientWorkflow) => {
    setWorkflows(prev => prev.map(w => w.id === updated.id ? { ...updated, services: updated.services || [] } : w));
  };

  const getStatusColor = (s: string) => ({ completed:'bg-green-100 text-green-800', active:'bg-blue-100 text-blue-800', pending:'bg-yellow-100 text-yellow-800' } as Record<string,string>)[s] ?? 'bg-gray-100 text-gray-800';
  const getPriorityColor = (p: string) => ({ high:'text-red-600', medium:'text-yellow-600', low:'text-green-600' } as Record<string,string>)[p] ?? 'text-gray-600';

  const filteredWorkflows = workflows.filter(w => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    if (userRole === 'customer') {
      return w.providers?.full_name?.toLowerCase().includes(q) || w.visit_type?.toLowerCase().includes(q) || w.chief_complaint?.toLowerCase().includes(q);
    }
    return w.profiles?.full_name?.toLowerCase().includes(q) || w.chief_complaint?.toLowerCase().includes(q) || w.diagnosis?.toLowerCase().includes(q) || w.visit_type?.toLowerCase().includes(q);
  });

  const stats = {
    total: workflows.length,
    active: workflows.filter(w => w.status === 'active').length,
    pending: workflows.filter(w => w.status === 'pending').length,
    completed: workflows.filter(w => w.status === 'completed').length,
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600" /></div>;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Clinical Workflow Tracker</h1>
            <p className="text-gray-600 mt-2">{userRole === 'healthcare' ? 'Manage patient care and track clinical workflows' : 'View your medical visits and care progress'}</p>
          </div>
          {userRole === 'healthcare' && (
            <button onClick={() => setShowCreateModal(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <Plus className="w-5 h-5" /> New Client Visit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[
            { label: userRole === 'healthcare' ? 'Total Patients' : 'Total Visits', value: stats.total, icon: <UserPlus className="w-10 h-10 text-blue-600" />, color: 'text-gray-900' },
            { label: 'Active Care', value: stats.active, icon: <Activity className="w-10 h-10 text-blue-600" />, color: 'text-blue-600' },
            { label: 'Pending', value: stats.pending, icon: <Clock className="w-10 h-10 text-yellow-600" />, color: 'text-yellow-600' },
            { label: 'Completed', value: stats.completed, icon: <CheckCircle className="w-10 h-10 text-green-600" />, color: 'text-green-600' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div><p className="text-sm text-gray-600">{s.label}</p><p className={`text-3xl font-bold mt-2 ${s.color}`}>{s.value}</p></div>
                {s.icon}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row gap-4 justify-between">
              <div className="flex gap-2 flex-wrap">
                {(['all','active','pending','completed'] as const).map(status => (
                  <button key={status} onClick={() => setFilter(status)}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors capitalize ${filter === status ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                    {status}
                  </button>
                ))}
              </div>
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input type="text"
                  placeholder={userRole === 'customer' ? 'Search healthcare provider...' : 'Search client...'}
                  value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
            </div>
          </div>

          <div className="p-6">
            {filteredWorkflows.length === 0 ? (
              <div className="text-center py-12">
                <ClipboardCheck className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">No workflows found</p>
                <p className="text-gray-400 text-sm mt-2">Create a new client visit to get started</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredWorkflows.map(workflow => {
                  const doneCount = (workflow.services || []).filter(s => s.status === 'done').length;
                  const totalSvcs = (workflow.services || []).length;
                  const isCarePlanOpen = expandedCarePlan === workflow.id;

                  return (
                    <div key={workflow.id} className="border border-gray-200 rounded-xl hover:shadow-md transition-shadow">
                      {/* Visit header */}
                      <div className="p-6">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                              <h3 className="text-lg font-semibold text-gray-900">
                                {userRole === 'customer'
                                  ? (workflow.providers?.full_name || 'Healthcare Provider')
                                  : (workflow.profiles?.full_name || 'Unknown Patient')}
                              </h3>
                              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(workflow.status)}`}>{workflow.status}</span>
                              <span className={`text-xs font-medium uppercase ${getPriorityColor(workflow.priority)}`}>{workflow.priority} priority</span>
                            </div>
                            <p className="text-sm text-gray-500">{workflow.visit_type} &middot; {new Date(workflow.created_at).toLocaleDateString()}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {workflow.status !== 'completed' && userRole === 'healthcare' && (
                              <button onClick={() => handleMarkComplete(workflow.id)} disabled={completingPlan === workflow.id}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-green-700 bg-green-50 hover:bg-green-100 rounded-lg transition-colors disabled:opacity-50">
                                {completingPlan === workflow.id ? <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-green-700 border-t-transparent" /> : <Flag className="w-3.5 h-3.5" />}
                                Mark as Completed
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Progress bar */}
                        {totalSvcs > 0 && (
                          <div className="mb-3 flex items-center gap-3">
                            <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${(doneCount / totalSvcs) * 100}%` }} />
                            </div>
                            <span className="text-xs text-gray-500 whitespace-nowrap">{doneCount}/{totalSvcs} services done</span>
                          </div>
                        )}

                        {workflow.chief_complaint && (
                          <div className="mb-3">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Chief Complaint</p>
                            <p className="text-sm text-gray-900">{workflow.chief_complaint}</p>
                          </div>
                        )}

                        {workflow.diagnosis && (
                          <div className="mb-3">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Diagnosis</p>
                            <p className="text-sm text-gray-900">{workflow.diagnosis}</p>
                          </div>
                        )}

                        {workflow.follow_up_date && (
                          <div className="flex items-center gap-2 text-sm text-blue-600">
                            <Calendar className="w-4 h-4" />
                            <span>Follow-up: {new Date(workflow.follow_up_date).toLocaleDateString()}</span>
                          </div>
                        )}

                        {/* Customer expandable services view */}
                        {userRole === 'customer' && (
                          <CustomerServicesView
                            workflow={workflow}
                            onWorkflowUpdate={(updated) => setWorkflows(prev => prev.map(w => w.id === updated.id ? updated : w))}
                          />
                        )}

                        {workflow.status === 'completed' && (
                          <div className="mt-3 flex items-center gap-2 text-sm text-green-600">
                            <CheckCircle className="w-4 h-4" />
                            <span>Visit completed</span>
                          </div>
                        )}

                        {/* Care plan toggle — provider, always visible */}
                        {userRole === 'healthcare' && (
                          <button
                            type="button"
                            onClick={() => setExpandedCarePlan(isCarePlanOpen ? null : workflow.id)}
                            className="flex items-center gap-2 text-sm font-medium text-teal-600 hover:text-teal-700 transition-colors mt-2"
                          >
                            <ChevronExpand className={`w-4 h-4 transition-transform ${isCarePlanOpen ? 'rotate-180' : ''}`} />
                            {isCarePlanOpen ? 'Hide' : 'View'} Care Plan ({(workflow.services || []).length} service{(workflow.services || []).length !== 1 ? 's' : ''})
                          </button>
                        )}
                      </div>

                      {/* Care Plan Panel (provider, inline, collapsible) */}
                      {isCarePlanOpen && userRole === 'healthcare' && (
                        <div className="border-t-2 border-teal-100 bg-teal-50/30 px-6 py-5">
                          <CarePlanPanel
                            workflow={workflow}
                            onSaved={handleWorkflowSaved}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── New Patient Visit Modal ─────────────────────────────────────────── */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-start justify-center min-h-screen px-4 py-8">
            <div className="fixed inset-0 bg-gray-900/60" onClick={() => setShowCreateModal(false)} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl z-10">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-blue-600" />
                  <h2 className="text-lg font-semibold text-gray-900">New Client Visit</h2>
                </div>
                <button onClick={() => { setShowCreateModal(false); setCreateForm(DEFAULT_FORM); }} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
              </div>

              <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
                <div className="bg-teal-50 border border-teal-200 rounded-lg px-4 py-3 flex items-start gap-2">
                  <ClipboardCheck className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-teal-800">A care plan will be automatically created for this visit. You can complete service details and update the care plan at any time.</p>
                </div>

                <section className="space-y-4">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Visit Details</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Client <span className="text-red-500">*</span></label>
                      <PatientCombobox patients={patients} value={createForm.patient_id} onChange={id => setCreateForm(f => ({ ...f, patient_id: id }))} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Visit Type <span className="text-red-500">*</span></label>
                      <select value={createForm.visit_type} onChange={e => setCreateForm(f => ({ ...f, visit_type: e.target.value }))}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none bg-white">
                        <option value="">Select type...</option>
                        {VISIT_TYPES.map(v => <option key={v} value={v}>{v}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                    <div className="flex gap-3">
                      {PRIORITY_LEVELS.map(p => (
                        <button key={p} type="button" onClick={() => setCreateForm(f => ({ ...f, priority: p }))}
                          className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-all capitalize ${
                            createForm.priority === p
                              ? p === 'high' ? 'bg-red-600 text-white border-red-600' : p === 'medium' ? 'bg-yellow-500 text-white border-yellow-500' : 'bg-green-600 text-white border-green-600'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                          }`}>{p}</button>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Services <span className="text-red-500">*</span></h3>
                    {createForm.services.length > 0 && <span className="text-xs text-gray-500">{createForm.services.length} service{createForm.services.length !== 1 ? 's' : ''} added</span>}
                  </div>
                  <p className="text-xs text-gray-400">Add services and set dependencies. Service reports are completed from the Care Plan panel after the visit is created.</p>
                  <ServicesAddList services={createForm.services} onChange={services => setCreateForm(f => ({ ...f, services }))} />
                </section>
              </div>

              <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
                <button onClick={() => { setShowCreateModal(false); setCreateForm(DEFAULT_FORM); }} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">Cancel</button>
                <button onClick={handleCreateWorkflow} disabled={submitting || createForm.services.length === 0}
                  className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  {submitting && <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />}
                  {submitting ? 'Creating...' : 'Create Visit'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
