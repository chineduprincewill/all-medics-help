import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import {
  AlertTriangle, CheckCircle, Activity, ChevronRight,
  Info, RefreshCw, Zap, Layers, ChevronDown,
  MessageCircle, Send, Bot, User, X, ChevronUp,
  Sparkles, Loader2, AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { subMonths, differenceInYears, parseISO } from 'date-fns';

interface HealthPrediction {
  category: string;
  riskLevel: 'low' | 'moderate' | 'high';
  prediction: string;
  factors: string[];
  recommendations: string[];
  confidence: number;
  dataPoints: number;
}

interface ConditionOption {
  id: string;
  label: string;
  description: string;
}

// ICD-11 Mortality & Morbidity condition groups
const CONDITIONS: ConditionOption[] = [
  { id: 'all',          label: 'All Conditions',                                                    description: 'Full predictive overview across all mortality and morbidity domains' },
  { id: 'infectious',   label: 'Infectious or Parasitic Diseases',                                  description: 'Fever, infection history, vaccination gaps and immune status' },
  { id: 'neoplasms',    label: 'Neoplasms',                                                         description: 'Cancer-related risk factors from symptoms, labs and demographics' },
  { id: 'blood',        label: 'Diseases of the Blood or Blood-Forming Organs',                     description: 'Anaemia, haematological lab abnormalities and bleeding risk' },
  { id: 'immune',       label: 'Diseases of the Immune System',                                     description: 'Allergy burden, immune deficiency indicators and autoimmune signals' },
  { id: 'endocrine',    label: 'Endocrine, Nutritional or Metabolic Diseases',                      description: 'Diabetes, thyroid, obesity, metabolic syndrome and nutritional status' },
  { id: 'mental',       label: 'Mental, Behavioural or Neurodevelopmental Disorders',               description: 'Mood, anxiety, behavioural and neurodevelopmental risk indicators' },
  { id: 'sleep',        label: 'Sleep-Wake Disorders',                                              description: 'Sleep quality, insomnia, fatigue and circadian disruption signals' },
  { id: 'nervous',      label: 'Diseases of the Nervous System',                                    description: 'Neurological symptoms, headaches and neuropathy indicators' },
  { id: 'visual',       label: 'Diseases of the Visual System',                                     description: 'Vision-related symptoms and risk factors for ocular disease' },
  { id: 'ear',          label: 'Diseases of the Ear or Mastoid Process',                            description: 'Hearing loss, ear infection and vestibular symptom patterns' },
  { id: 'circulatory',  label: 'Diseases of the Circulatory System',                                description: 'Blood pressure, heart rate, cardiac and vascular disease risk' },
  { id: 'respiratory',  label: 'Diseases of the Respiratory System',                                description: 'SpO₂, breathing patterns, allergy and lung health indicators' },
  { id: 'digestive',    label: 'Diseases of the Digestive System',                                  description: 'GI symptoms, nutritional intake and digestive health risk' },
  { id: 'skin',         label: 'Diseases of the Skin',                                              description: 'Skin-related symptoms, allergic reactions and dermatological risk' },
  { id: 'musculo',      label: 'Diseases of the Musculoskeletal System or Connective Tissue',       description: 'Joint, muscle, bone and connective tissue symptom indicators' },
  { id: 'genitourinary',label: 'Diseases of the Genitourinary System',                              description: 'Kidney, bladder and reproductive system risk indicators' },
  { id: 'sexual',       label: 'Conditions Related to Sexual Health',                               description: 'STI risk, sexual health indicators and related immunization status' },
  { id: 'pregnancy',    label: 'Pregnancy, Childbirth or Puerperium Related Disorders',             description: 'Obstetric risk factors relevant to reproductive health profile' },
  { id: 'perinatal',    label: 'Certain Conditions Originating in the Perinatal Period',            description: 'Perinatal health history and developmental risk factors' },
  { id: 'developmental',label: 'Developmental Anomalies',                                           description: 'Structural and functional developmental condition indicators' },
  { id: 'symptoms_nec', label: 'Symptoms, Signs or Clinical Findings, Not Elsewhere Classified',   description: 'Unclassified clinical findings, abnormal vitals and general symptoms' },
  { id: 'injury',       label: 'Injury, Poisoning or Certain Other Consequences of External Causes',description: 'Injury history, allergy-related risks and medication adverse effects' },
  { id: 'factors',      label: 'Factors Influencing Health Status or Contact with Health Services', description: 'Care plans, goals, immunization, preventive care and lifestyle factors' },
];

// ── Types ─────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  content: string;
  timestamp: Date;
}

// ── Suggested questions ────────────────────────────────────────────────────────

const SUGGESTED_QUESTIONS = [
  'What does my blood pressure trend look like?',
  'Which of my symptoms are currently unresolved?',
  'Do I have any overdue vaccinations?',
  'What medications am I currently taking?',
  'Are there any abnormal lab results I should be aware of?',
  'What health goals am I working on?',
  'Based on my records, what should I discuss with my doctor?',
  'How does my nutrition look based on my food logs?',
];

export default function PredictiveHealthAnalysis() {
  const [selectedCondition, setSelectedCondition] = useState<string>('all');
  const [predictions, setPredictions] = useState<HealthPrediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [runCount, setRunCount] = useState(0);

  // ── Chat state ───────────────────────────────────────────────────────────
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { loadHealthData(); }, []);

  useEffect(() => {
    if (chatOpen && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, chatOpen]);

  useEffect(() => {
    if (chatOpen) {
      setTimeout(() => chatInputRef.current?.focus(), 100);
      if (chatMessages.length === 0) {
        setChatMessages([{
          id: 'welcome',
          role: 'assistant',
          content: `Hello! I'm your personal health assistant. I have access to your complete health records — vitals, symptoms, medications, lab results, allergies, immunizations, care plans, and more.\n\nAsk me anything about your health data, and I'll give you grounded, personalised answers based on what's actually in your records.`,
          timestamp: new Date(),
        }]);
      }
    }
  }, [chatOpen]);

  const loadHealthData = async () => {
    try {
      setDataLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [
        profileRes, vitalsRes, symptomsRes, medsRes,
        goalsRes, foodLogsRes, allergiesRes, labsRes,
        notesRes, immunizationsRes, carePlansRes, workflowsRes,
      ] = await Promise.all([
        supabase.from('profiles').select('date_of_birth, gender, first_name, full_name').eq('id', user.id).maybeSingle(),
        supabase.from('vital_signs').select('*').eq('user_id', user.id)
          .gte('recorded_at', subMonths(new Date(), 6).toISOString()).order('recorded_at', { ascending: false }),
        supabase.from('symptoms').select('*').eq('user_id', user.id)
          .gte('onset_date', subMonths(new Date(), 6).toISOString()),
        supabase.from('medications').select('*').eq('user_id', user.id).eq('is_active', true),
        supabase.from('health_goals').select('*').eq('user_id', user.id),
        supabase.from('user_food_logs').select('*').eq('user_id', user.id)
          .gte('consumed_at', subMonths(new Date(), 1).toISOString()).order('consumed_at', { ascending: false }),
        supabase.from('allergies').select('*').eq('user_id', user.id).eq('is_active', true),
        supabase.from('lab_results').select('*').eq('user_id', user.id)
          .gte('test_date', subMonths(new Date(), 12).toISOString()).order('test_date', { ascending: false }),
        supabase.from('health_notes').select('*').eq('user_id', user.id)
          .gte('created_at', subMonths(new Date(), 3).toISOString()).order('created_at', { ascending: false }),
        supabase.from('immunizations').select('*').eq('user_id', user.id).order('date_administered', { ascending: false }),
        supabase.from('care_plans').select('*').eq('user_id', user.id),
        supabase.from('clinical_workflows').select('*').eq('patient_id', user.id).order('created_at', { ascending: false }),
      ]);

      setUserData({
        profile:       profileRes.data,
        vitals:        vitalsRes.data        || [],
        symptoms:      symptomsRes.data      || [],
        medications:   medsRes.data          || [],
        goals:         goalsRes.data         || [],
        foodLogs:      foodLogsRes.data      || [],
        allergies:     allergiesRes.data     || [],
        labs:          labsRes.data          || [],
        notes:         notesRes.data         || [],
        immunizations: immunizationsRes.data || [],
        carePlans:     carePlansRes.data     || [],
        workflows:     workflowsRes.data     || [],
      });
    } catch (err) {
      console.error(err);
      toast.error('Failed to load health data');
    } finally {
      setDataLoading(false);
    }
  };

  // ── Chat send ────────────────────────────────────────────────────────────

  const sendChatMessage = useCallback(async (messageText?: string) => {
    const text = (messageText ?? chatInput).trim();
    if (!text || chatLoading) return;
    if (!userData) { toast.error('Health data is still loading — please wait a moment'); return; }

    setChatInput('');
    setChatError(null);

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: text, timestamp: new Date() };
    setChatMessages(prev => [...prev, userMsg]);
    setChatLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/health-rag-chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token ?? import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            message: text,
            healthContext: userData,
            conversationHistory: chatMessages
              .filter(m => m.role !== 'error')
              .slice(-8)
              .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
          }),
        }
      );

      const json = await res.json();

      if (!res.ok || json.error) {
        const errMsg = json.message || 'Something went wrong. Please try again.';
        if (json.error === 'no_api_key') {
          setChatError(errMsg);
        } else {
          setChatMessages(prev => [...prev, {
            id: Date.now().toString() + '_err',
            role: 'error',
            content: errMsg,
            timestamp: new Date(),
          }]);
        }
        return;
      }

      setChatMessages(prev => [...prev, {
        id: Date.now().toString() + '_ai',
        role: 'assistant',
        content: json.reply,
        timestamp: new Date(),
      }]);
    } catch (e: any) {
      setChatMessages(prev => [...prev, {
        id: Date.now().toString() + '_err',
        role: 'error',
        content: 'Network error — please check your connection and try again.',
        timestamp: new Date(),
      }]);
    } finally {
      setChatLoading(false);
    }
  }, [chatInput, chatLoading, userData, chatMessages]);

  const handleChatKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChatMessage(); }
  };

  const runAnalysis = useCallback(async () => {
    if (!userData) return;
    setLoading(true);
    setHasRun(true);
    await new Promise(r => setTimeout(r, 700));
    try {
      setPredictions(generatePredictions(userData, selectedCondition));
      setRunCount(c => c + 1);
    } catch (err) {
      toast.error('Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [userData, selectedCondition]);

  // ── Utilities ──────────────────────────────────────────────────────────────

  const avg = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

  const demo = (profile: any) => {
    const age = profile?.date_of_birth ? differenceInYears(new Date(), parseISO(profile.date_of_birth)) : null;
    const sex = (profile?.gender || '').toLowerCase();
    return { age, sex };
  };

  const noData = (category: string): HealthPrediction => ({
    category, riskLevel: 'low',
    prediction: 'Insufficient data to generate a meaningful prediction for this domain.',
    factors: ['No relevant health data recorded yet for this area'],
    recommendations: ['Start logging health data in this area to enable personalised predictions'],
    confidence: 0, dataPoints: 0,
  });

  const summary = (level: 'low' | 'moderate' | 'high', domain: string) =>
    level === 'high'     ? `Elevated risk indicators detected — ${domain}` :
    level === 'moderate' ? `Some risk factors identified — ${domain} — monitor closely` :
                           `Indicators appear favourable based on available data — ${domain}`;

  const hasKeyword = (text: string, keys: string[]) => keys.some(k => text.toLowerCase().includes(k));
  const sympsByKeyword = (symptoms: any[], keys: string[]) =>
    symptoms.filter((s: any) => hasKeyword(s.symptom_name || '', keys));
  const labsByKeyword  = (labs: any[], keys: string[]) =>
    labs.filter((l: any) => hasKeyword(l.test_name || '', keys));
  const medsByKeyword  = (meds: any[], keys: string[]) =>
    meds.filter((m: any) => hasKeyword((m.name || '') + ' ' + (m.purpose || ''), keys));

  const elevateLow   = (r: 'low'|'moderate'|'high'): 'low'|'moderate'|'high' => r === 'low' ? 'moderate' : r;
  const escalate     = (r: 'low'|'moderate'|'high', count: number, threshold = 3): 'low'|'moderate'|'high' =>
    count >= threshold ? 'high' : elevateLow(r);

  // ── Analysis functions (one per ICD-11 chapter) ────────────────────────────

  const analyzeInfectious = (d: any): HealthPrediction => {
    const { age } = demo(d.profile);
    const vitals = d.vitals.slice(0, 15);
    const fevers = vitals.filter((v: any) => v.temperature && v.temperature > 37.8);
    const infxSymptoms = sympsByKeyword(d.symptoms, ['fever', 'chills', 'infection', 'sepsis', 'rash', 'abscess', 'diarrhoe', 'vomit', 'malaria', 'typhoid', 'tuberculosis', 'hiv', 'hepatitis']);
    const overdue = (d.immunizations || []).filter((i: any) => i.next_dose_date && parseISO(i.next_dose_date) < new Date());
    const infxLabs = labsByKeyword(d.labs, ['wbc', 'white blood', 'crp', 'esr', 'culture', 'pcr', 'hiv', 'hepatitis', 'malaria', 'widal', 'genotype']);
    const abnormalInfx = infxLabs.filter((l: any) => ['abnormal','high','critical','positive'].includes((l.status||'').toLowerCase()));
    const dataPoints = fevers.length + infxSymptoms.length + overdue.length + abnormalInfx.length;
    if (dataPoints === 0) return noData('Infectious or Parasitic Diseases');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (age !== null) factors.push(`Age: ${age} — ${age < 5 || age >= 65 ? 'higher vulnerability to infectious disease' : 'standard infectious risk profile'}`);
    if (fevers.length > 0) { risk = elevateLow(risk); factors.push(`${fevers.length} fever episode(s) recorded (temp >37.8°C)`); recs.push('Investigate recurrent fevers — may signal occult infection or inflammatory condition'); }
    if (infxSymptoms.length > 0) { risk = escalate(risk, infxSymptoms.length, 3); factors.push(`${infxSymptoms.length} infection-related symptom(s): ${infxSymptoms.slice(0,3).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Consult a physician for evaluation of ongoing infection-related symptoms'); }
    if (abnormalInfx.length > 0) { risk = 'high'; abnormalInfx.slice(0,3).forEach((l:any) => factors.push(`Abnormal: ${l.test_name} (${l.status})`)); recs.push('Abnormal infection markers require immediate medical follow-up'); }
    if (overdue.length > 0) { risk = elevateLow(risk); factors.push(`${overdue.length} overdue vaccination(s) — reduced herd protection`); recs.push('Schedule overdue vaccines promptly to restore protection against preventable infections'); }

    return { category: 'Infectious or Parasitic Diseases', riskLevel: risk, prediction: summary(risk, 'infectious disease risk'), factors, recommendations: recs, confidence: Math.min(85, 40 + dataPoints * 5), dataPoints };
  };

  const analyzeNeoplasms = (d: any): HealthPrediction => {
    const { age, sex } = demo(d.profile);
    const neoSymptoms = sympsByKeyword(d.symptoms, ['lump', 'mass', 'bleeding', 'unexplained weight', 'night sweat', 'fatigue', 'lymph', 'swelling']);
    const neoLabs = labsByKeyword(d.labs, ['psa', 'cea', 'ca-125', 'ca 125', 'afp', 'tumour marker', 'biopsy', 'malignant']);
    const abnormalNeo = neoLabs.filter((l: any) => ['abnormal','high','critical'].includes((l.status||'').toLowerCase()));
    const dataPoints = neoSymptoms.length + neoLabs.length;
    if (dataPoints === 0 && (age ?? 0) < 40) return noData('Neoplasms');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (age !== null) {
      factors.push(`Age: ${age}`);
      if (age >= 50) { risk = elevateLow(risk); factors.push('Age ≥50: routine cancer screening recommended'); recs.push('Ensure age-appropriate cancer screening is up to date (colonoscopy, mammogram, PSA, Pap smear)'); }
    }
    if (sex === 'female') { factors.push('Female sex: breast and cervical cancer screening relevant'); recs.push('Maintain regular cervical smear and breast examination schedule'); }
    if (sex === 'male' && (age ?? 0) >= 50) { factors.push('Male sex ≥50: prostate cancer screening relevant'); recs.push('Discuss PSA screening with your provider'); }
    if (neoSymptoms.length > 0) { risk = escalate(risk, neoSymptoms.length, 2); factors.push(`${neoSymptoms.length} symptom(s) potentially associated with neoplastic conditions`); recs.push('Unexplained lumps, bleeding or weight loss warrant prompt medical evaluation'); }
    if (abnormalNeo.length > 0) { risk = 'high'; abnormalNeo.forEach((l:any) => factors.push(`Abnormal tumour marker: ${l.test_name} (${l.status})`)); recs.push('Abnormal tumour markers require urgent oncology referral'); }

    return { category: 'Neoplasms', riskLevel: risk, prediction: summary(risk, 'neoplasm risk'), factors, recommendations: recs, confidence: Math.min(80, 35 + dataPoints * 6), dataPoints };
  };

  const analyzeBlood = (d: any): HealthPrediction => {
    const { age, sex } = demo(d.profile);
    const bloodLabs = labsByKeyword(d.labs, ['haemoglobin', 'hemoglobin', 'hematocrit', 'haematocrit', 'platelet', 'wbc', 'rbc', 'ferritin', 'iron', 'folate', 'b12', 'coagulation', 'inr', 'pt ', 'ptt']);
    const abnormalBlood = bloodLabs.filter((l: any) => ['abnormal','high','critical','low'].includes((l.status||'').toLowerCase()));
    const bloodSymptoms = sympsByKeyword(d.symptoms, ['fatigue', 'pallor', 'bleeding', 'bruising', 'shortness of breath', 'palpitation', 'dizziness', 'anaemia', 'anemia']);
    const dataPoints = bloodLabs.length + bloodSymptoms.length;
    if (dataPoints === 0) return noData('Diseases of the Blood or Blood-Forming Organs');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (sex === 'female' && (age ?? 0) <= 50) { factors.push('Premenopausal female: higher iron-deficiency anaemia risk'); }
    if (abnormalBlood.length > 0) { risk = escalate(risk, abnormalBlood.length, 2); abnormalBlood.slice(0,4).forEach((l:any) => factors.push(`Abnormal: ${l.test_name} = ${l.result_value ?? l.result_text} ${l.result_unit||''} (${l.status})`)); recs.push('Review abnormal blood count / coagulation results with your haematologist or GP'); }
    if (bloodSymptoms.length > 0) { risk = elevateLow(risk); factors.push(`${bloodSymptoms.length} haematological symptom(s): ${bloodSymptoms.slice(0,3).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Fatigue, pallor and unexplained bleeding should be investigated with a full blood count'); }
    if (risk === 'low' && dataPoints > 0) { factors.push('No significant haematological abnormalities detected'); recs.push('Continue balanced diet rich in iron, folate and B12 for healthy blood formation'); }

    return { category: 'Diseases of the Blood or Blood-Forming Organs', riskLevel: risk, prediction: summary(risk, 'haematological health'), factors, recommendations: recs, confidence: Math.min(88, 45 + dataPoints * 4), dataPoints };
  };

  const analyzeImmune = (d: any): HealthPrediction => {
    const allergies = d.allergies || [];
    const severe = allergies.filter((a: any) => ['severe','life-threatening'].includes((a.severity||'').toLowerCase()));
    const drugAllergy = allergies.filter((a: any) => ['drug','medication'].includes((a.category||'').toLowerCase()));
    const immuneLabs = labsByKeyword(d.labs, ['immunoglobulin', 'ige', 'ana', 'complement', 'autoantibody', 'anca', 'rheumatoid factor', 'crp', 'esr']);
    const abnImmune = immuneLabs.filter((l: any) => ['abnormal','high','critical'].includes((l.status||'').toLowerCase()));
    const immuneSymptoms = sympsByKeyword(d.symptoms, ['allergy', 'anaphylaxis', 'hive', 'urticaria', 'rash', 'autoimmune', 'lupus', 'swelling', 'itching']);
    const dataPoints = allergies.length + immuneLabs.length + immuneSymptoms.length;
    if (dataPoints === 0) return noData('Diseases of the Immune System');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    factors.push(`${allergies.length} active allerg${allergies.length===1?'y':'ies'} on record`);
    if (severe.length > 0) { risk = 'high'; factors.push(`${severe.length} severe/life-threatening allerg${severe.length===1?'y':'ies'}: ${severe.slice(0,3).map((a:any)=>a.allergen).join(', ')}`); recs.push('Carry an epinephrine auto-injector (EpiPen) — anaphylaxis risk is present'); recs.push('Wear a medical alert ID and ensure all providers have your allergy list'); }
    if (drugAllergy.length > 0) { risk = elevateLow(risk); factors.push(`Drug allergies: ${drugAllergy.slice(0,3).map((a:any)=>a.allergen).join(', ')}`); recs.push('Inform every prescriber and pharmacist of drug allergies before any new medication'); }
    if (abnImmune.length > 0) { risk = elevateLow(risk); abnImmune.slice(0,3).forEach((l:any) => factors.push(`Abnormal immune marker: ${l.test_name} (${l.status})`)); recs.push('Abnormal immunological markers should be reviewed by a rheumatologist or immunologist'); }
    if (immuneSymptoms.length > 0) { risk = elevateLow(risk); factors.push(`${immuneSymptoms.length} immune-related symptom(s)`); recs.push('Persistent allergic or autoimmune symptoms warrant specialist evaluation'); }

    return { category: 'Diseases of the Immune System', riskLevel: risk, prediction: summary(risk, 'immune health'), factors, recommendations: recs, confidence: Math.min(90, 50 + dataPoints * 4), dataPoints };
  };

  const analyzeEndocrine = (d: any): HealthPrediction => {
    const { age, sex } = demo(d.profile);
    const vitals = d.vitals.slice(0, 15);
    const glucoseR = vitals.filter((v: any) => v.blood_glucose);
    const weightR  = vitals.filter((v: any) => v.weight);
    const endoLabs = labsByKeyword(d.labs, ['glucose', 'hba1c', 'insulin', 'tsh', 'thyroid', 't3', 't4', 'cortisol', 'triglyceride', 'cholesterol', 'uric acid', 'calcium']);
    const abnEndo = endoLabs.filter((l: any) => ['abnormal','high','critical','low'].includes((l.status||'').toLowerCase()));
    const foodLogs = d.foodLogs || [];
    const daysLogged = new Set(foodLogs.map((l: any) => (l.consumed_at||'').split('T')[0])).size;
    const totalKcal = foodLogs.reduce((s: number, l: any) => s + (l.energy_kcal||0), 0);
    const avgKcal = daysLogged > 0 ? totalKcal / daysLogged : 0;
    const dataPoints = glucoseR.length + weightR.length + endoLabs.length + foodLogs.length;
    if (dataPoints === 0) return noData('Endocrine, Nutritional or Metabolic Diseases');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (age !== null) factors.push(`Age: ${age}${age>=45?' — metabolic risk increases with age':''}`);
    if (sex === 'female') factors.push('Female sex: higher risk for thyroid and autoimmune metabolic disorders');

    if (glucoseR.length > 0) {
      const avgG = avg(glucoseR.map((v: any) => v.blood_glucose));
      factors.push(`Avg blood glucose: ${Math.round(avgG)} mg/dL (${glucoseR.length} readings)`);
      if (avgG >= 126) { risk = 'high'; factors.push('Diabetic range fasting glucose (≥126 mg/dL)'); recs.push('Seek urgent HbA1c testing and diabetes management consultation'); }
      else if (avgG >= 100) { risk = elevateLow(risk); factors.push('Prediabetes range (100–125 mg/dL)'); recs.push('Adopt low-glycaemic diet; increase physical activity; schedule diabetes screening'); }
      else { factors.push('Fasting glucose normal (<100 mg/dL)'); }
    }
    if (weightR.length >= 2) {
      const delta = weightR[0].weight - weightR[weightR.length-1].weight;
      if (Math.abs(delta) > 5) { risk = elevateLow(risk); factors.push(`Weight ${delta>0?'gain':'loss'} of ${Math.abs(delta).toFixed(1)} kg over recorded period`); recs.push('Discuss significant weight changes with your provider'); }
    }
    if (abnEndo.length > 0) { risk = elevateLow(risk); abnEndo.slice(0,4).forEach((l:any) => factors.push(`Abnormal: ${l.test_name} = ${l.result_value??l.result_text} ${l.result_unit||''} (${l.status})`)); recs.push('Review abnormal endocrine/metabolic labs with your provider'); }
    if (avgKcal > 0) {
      const rdaKcal = sex==='male' ? ((age??30)>=51?2200:2500) : ((age??30)>=51?1800:2000);
      factors.push(`Avg daily energy intake: ${Math.round(avgKcal)} kcal (est. RDA: ~${rdaKcal} kcal)`);
      if (avgKcal > rdaKcal * 1.3) { risk = elevateLow(risk); factors.push('Energy intake significantly exceeds estimated daily requirements'); recs.push('Review portion sizes and reduce high-calorie food frequency'); }
      else if (avgKcal < 1200) { risk = elevateLow(risk); factors.push('Very low energy intake — under-nourishment risk'); recs.push('Consult a dietitian to ensure adequate caloric and micronutrient intake'); }
    }

    return { category: 'Endocrine, Nutritional or Metabolic Diseases', riskLevel: risk, prediction: summary(risk, 'endocrine and metabolic health'), factors, recommendations: recs, confidence: Math.min(90, 42 + dataPoints * 2), dataPoints };
  };

  const analyzeMental = (d: any): HealthPrediction => {
    const { age, sex } = demo(d.profile);
    const mentalS = sympsByKeyword(d.symptoms, ['anxiety', 'stress', 'depression', 'mood', 'panic', 'psychosis', 'hallucination', 'suicidal', 'mania', 'bipolar', 'schizophrenia', 'adhd', 'autism', 'cognitive', 'memory', 'dementia', 'confusion']);
    const mentalNotes = (d.notes||[]).filter((n: any) => hasKeyword((n.title||'')+(n.content||'')+(n.category||''), ['mental','anxiety','stress','depression','mood','emotional','psychiatric']));
    const psychMeds = medsByKeyword(d.medications, ['antidepressant','anxiolytic','ssri','snri','benzodiazepine','mood','antipsychotic','lithium','methylphenidate','ritalin']);
    const dataPoints = mentalS.length + mentalNotes.length + psychMeds.length;

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (age !== null) factors.push(`Age: ${age}`);
    if (sex === 'female') factors.push('Female sex: higher population prevalence of anxiety & depressive disorders');
    if (mentalS.length > 0) { risk = escalate(risk, mentalS.length, 4); factors.push(`${mentalS.length} mental health symptom(s): ${mentalS.slice(0,3).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Discuss mental health screening (PHQ-9, GAD-7) with your provider'); }
    if (psychMeds.length > 0) { risk = elevateLow(risk); factors.push(`${psychMeds.length} psychiatric medication(s) active`); recs.push('Maintain adherence and schedule regular psychiatry/psychology reviews'); }
    if (mentalNotes.length > 0) factors.push(`${mentalNotes.length} mental health-related health note(s)`);
    if (risk === 'low') { factors.push('No significant mental health red flags detected in current data'); recs.push('Maintain social connection, regular exercise and consistent sleep schedule'); }
    else { recs.push('Consider speaking with a mental health professional or counsellor'); recs.push('Evidence-based interventions: CBT, mindfulness, lifestyle modification'); }

    return { category: 'Mental, Behavioural or Neurodevelopmental Disorders', riskLevel: risk, prediction: summary(risk, 'mental & behavioural health'), factors, recommendations: recs, confidence: Math.min(75, 40 + dataPoints * 5), dataPoints };
  };

  const analyzeSleep = (d: any): HealthPrediction => {
    const sleepS = sympsByKeyword(d.symptoms, ['insomnia', 'sleep', 'fatigue', 'drowsy', 'somnolence', 'snoring', 'apnea', 'restless leg', 'nightmares', 'narcolepsy', 'circadian']);
    const sleepNotes = (d.notes||[]).filter((n: any) => hasKeyword((n.title||'')+(n.content||''), ['sleep','insomnia','fatigue','snor','apnea']));
    const sleepMeds = medsByKeyword(d.medications, ['melatonin','zolpidem','zopiclone','temazepam','sleep','sedative']);
    const dataPoints = sleepS.length + sleepNotes.length + sleepMeds.length;
    if (dataPoints === 0) return noData('Sleep-Wake Disorders');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (sleepS.length > 0) { risk = escalate(risk, sleepS.length, 3); factors.push(`${sleepS.length} sleep-related symptom(s): ${sleepS.slice(0,3).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Discuss persistent sleep difficulties with your provider; consider sleep study (polysomnography)'); }
    if (sleepMeds.length > 0) { risk = elevateLow(risk); factors.push(`${sleepMeds.length} sleep-related medication(s) currently prescribed`); recs.push('Review sleep medication use with your prescriber — long-term hypnotic use carries dependency risk'); }
    if (sleepNotes.length > 0) factors.push(`${sleepNotes.length} note(s) referencing sleep concerns`);
    recs.push('Maintain consistent sleep-wake times; avoid screens 1hr before bed; limit caffeine after noon');

    return { category: 'Sleep-Wake Disorders', riskLevel: risk, prediction: summary(risk, 'sleep health'), factors, recommendations: recs, confidence: Math.min(78, 40 + dataPoints * 5), dataPoints };
  };

  const analyzeNervous = (d: any): HealthPrediction => {
    const neuroS = sympsByKeyword(d.symptoms, ['headache', 'migraine', 'seizure', 'tremor', 'numbness', 'tingling', 'paralysis', 'stroke', 'vertigo', 'balance', 'weakness', 'neuropathy', 'memory', 'dementia', 'parkinson', 'multiple sclerosis', 'epilepsy']);
    const neuroLabs = labsByKeyword(d.labs, ['ct scan', 'mri', 'nerve conduction', 'csf', 'eeg', 'b12', 'folate', 'glucose']);
    const abnNeuro = neuroLabs.filter((l: any) => ['abnormal','critical'].includes((l.status||'').toLowerCase()));
    const { age } = demo(d.profile);
    const dataPoints = neuroS.length + neuroLabs.length;
    if (dataPoints === 0) return noData('Diseases of the Nervous System');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (age !== null && age >= 60) { risk = elevateLow(risk); factors.push(`Age ${age}: increased risk for neurodegenerative conditions`); }
    if (neuroS.length > 0) { risk = escalate(risk, neuroS.length, 3); factors.push(`${neuroS.length} neurological symptom(s): ${neuroS.slice(0,4).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Persistent neurological symptoms (headache, tremor, memory changes) warrant neurology referral'); }
    if (abnNeuro.length > 0) { risk = 'high'; abnNeuro.forEach((l:any) => factors.push(`Abnormal neuro lab: ${l.test_name} (${l.status})`)); recs.push('Abnormal neurological investigations require urgent follow-up'); }
    if (risk === 'low') { factors.push('No significant neurological red flags detected'); recs.push('Protect neurological health: avoid head trauma, manage hypertension, maintain cognitive activity'); }

    return { category: 'Diseases of the Nervous System', riskLevel: risk, prediction: summary(risk, 'neurological health'), factors, recommendations: recs, confidence: Math.min(80, 40 + dataPoints * 5), dataPoints };
  };

  const analyzeVisual = (d: any): HealthPrediction => {
    const visualS = sympsByKeyword(d.symptoms, ['vision', 'blurred', 'eye', 'blindness', 'floater', 'double vision', 'glaucoma', 'cataract', 'retina', 'light sensitivity']);
    const { age } = demo(d.profile);
    const diabetic = d.vitals.some((v: any) => v.blood_glucose >= 126);
    const dataPoints = visualS.length + (diabetic ? 1 : 0);
    if (dataPoints === 0 && (age ?? 0) < 50) return noData('Diseases of the Visual System');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (age !== null && age >= 50) { risk = elevateLow(risk); factors.push(`Age ${age}: age-related visual conditions (cataract, macular degeneration, glaucoma) become more prevalent`); recs.push('Schedule comprehensive dilated eye examination at least every 2 years'); }
    if (diabetic) { risk = elevateLow(risk); factors.push('Elevated blood glucose — diabetic retinopathy risk'); recs.push('Diabetic patients require annual retinal screening'); }
    if (visualS.length > 0) { risk = elevateLow(risk); factors.push(`${visualS.length} visual symptom(s): ${visualS.slice(0,3).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('New or worsening visual symptoms require prompt ophthalmology review'); }
    if (risk === 'low') { factors.push('No current visual risk flags in recorded data'); recs.push('Maintain eye health: UV protection, regular eye exams, manage blood glucose and blood pressure'); }

    return { category: 'Diseases of the Visual System', riskLevel: risk, prediction: summary(risk, 'visual health'), factors, recommendations: recs, confidence: Math.min(75, 35 + dataPoints * 6), dataPoints };
  };

  const analyzeEar = (d: any): HealthPrediction => {
    const earS = sympsByKeyword(d.symptoms, ['ear', 'hearing', 'tinnitus', 'deafness', 'otitis', 'vertigo', 'discharge from ear', 'ear pain', 'mastoid']);
    const dataPoints = earS.length;
    if (dataPoints === 0) return noData('Diseases of the Ear or Mastoid Process');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (earS.length > 0) { risk = escalate(risk, earS.length, 3); factors.push(`${earS.length} ear/hearing-related symptom(s): ${earS.slice(0,4).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Persistent ear symptoms warrant ENT (otolaryngology) evaluation'); recs.push('Avoid prolonged exposure to loud noise; protect hearing with appropriate PPE'); }
    if (risk === 'low') { factors.push('No ear or hearing symptoms detected in current records'); recs.push('Protect hearing: limit headphone volume, avoid extended noise exposure'); }

    return { category: 'Diseases of the Ear or Mastoid Process', riskLevel: risk, prediction: summary(risk, 'ear & hearing health'), factors, recommendations: recs, confidence: Math.min(78, 40 + dataPoints * 6), dataPoints };
  };

  const analyzeCirculatory = (d: any): HealthPrediction => {
    const { age, sex } = demo(d.profile);
    const vitals = d.vitals.slice(0, 15);
    const bpR = vitals.filter((v: any) => v.systolic_bp && v.diastolic_bp);
    const hrR = vitals.filter((v: any) => v.heart_rate);
    const cardioS = sympsByKeyword(d.symptoms, ['chest pain', 'palpitation', 'shortness of breath', 'swelling', 'oedema', 'syncope', 'fainting', 'claudication', 'varicose', 'deep vein', 'stroke', 'tia']);
    const cardioLabs = labsByKeyword(d.labs, ['cholesterol', 'ldl', 'hdl', 'triglyceride', 'bnp', 'troponin', 'ecg', 'echo']);
    const abnCardio = cardioLabs.filter((l: any) => ['abnormal','high','critical'].includes((l.status||'').toLowerCase()));
    const dataPoints = bpR.length + hrR.length + cardioS.length + cardioLabs.length;
    if (dataPoints === 0) return noData('Diseases of the Circulatory System');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (age !== null) { factors.push(`Age: ${age}`); if (age >= 65) { risk = elevateLow(risk); factors.push('Age ≥65: independent cardiovascular risk factor'); } }
    if (sex === 'male' && (age??0)>=45) { risk = elevateLow(risk); factors.push('Male ≥45: elevated baseline cardiac risk'); }
    if (sex === 'female' && (age??0)>=55) { risk = elevateLow(risk); factors.push('Female ≥55 (post-menopausal range): elevated cardiac risk'); }

    if (bpR.length > 0) {
      const avgSys = avg(bpR.map((v: any) => v.systolic_bp));
      const avgDia = avg(bpR.map((v: any) => v.diastolic_bp));
      factors.push(`Avg BP: ${Math.round(avgSys)}/${Math.round(avgDia)} mmHg`);
      if (avgSys >= 140 || avgDia >= 90) { risk = 'high'; factors.push('Stage 2 hypertension (≥140/90 mmHg)'); recs.push('Seek physician evaluation for hypertension; reduce sodium, follow DASH diet'); }
      else if (avgSys >= 130 || avgDia >= 80) { risk = elevateLow(risk); factors.push('Stage 1 hypertension / pre-hypertension'); recs.push('Monitor BP daily; increase physical activity to ≥150 min/week'); }
      else factors.push('Blood pressure within normal range');
    }
    if (hrR.length > 0) {
      const avgHR = avg(hrR.map((v: any) => v.heart_rate));
      factors.push(`Avg resting HR: ${Math.round(avgHR)} bpm`);
      if (avgHR > 100) { risk = elevateLow(risk); factors.push('Tachycardia >100 bpm'); recs.push('Evaluate tachycardia — assess thyroid, anaemia, arrhythmia'); }
    }
    if (cardioS.length > 0) { risk = escalate(risk, cardioS.length, 2); factors.push(`${cardioS.length} circulatory symptom(s): ${cardioS.slice(0,3).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Chest pain, palpitations or syncope require urgent cardiac evaluation'); }
    if (abnCardio.length > 0) { risk = elevateLow(risk); abnCardio.slice(0,3).forEach((l:any) => factors.push(`Abnormal: ${l.test_name} (${l.status})`)); recs.push('Abnormal cardiac or lipid labs require follow-up with a cardiologist'); }

    return { category: 'Diseases of the Circulatory System', riskLevel: risk, prediction: summary(risk, 'circulatory health'), factors, recommendations: recs, confidence: Math.min(92, 45 + dataPoints * 3), dataPoints };
  };

  const analyzeRespiratory = (d: any): HealthPrediction => {
    const vitals = d.vitals.slice(0, 15);
    const spo2R = vitals.filter((v: any) => v.oxygen_saturation);
    const rrR   = vitals.filter((v: any) => v.respiratory_rate);
    const tempR = vitals.filter((v: any) => v.temperature);
    const respS = sympsByKeyword(d.symptoms, ['cough', 'wheeze', 'dyspnoea', 'shortness of breath', 'sputum', 'haemoptysis', 'pleurisy', 'asthma', 'copd', 'bronchitis', 'pneumonia', 'tuberculosis']);
    const respAllergens = (d.allergies||[]).filter((a: any) => hasKeyword((a.allergen||'')+(a.category||''), ['pollen','dust','mold','pet','latex','environmental']));
    const dataPoints = spo2R.length + rrR.length + tempR.length + respS.length;
    if (dataPoints === 0) return noData('Diseases of the Respiratory System');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (spo2R.length > 0) {
      const avgSpo2 = avg(spo2R.map((v: any) => v.oxygen_saturation));
      factors.push(`Avg SpO₂: ${avgSpo2.toFixed(1)}%`);
      if (avgSpo2 < 90) { risk = 'high'; factors.push('Critically low SpO₂ — hypoxemia'); recs.push('Seek immediate medical evaluation for hypoxemia'); }
      else if (avgSpo2 < 95) { risk = elevateLow(risk); factors.push('Below-normal SpO₂ (90–94%)'); recs.push('Investigate COPD, asthma, or sleep apnea with your doctor'); }
      else factors.push('SpO₂ within healthy range (≥95%)');
    }
    if (rrR.length > 0) { const avgRR = avg(rrR.map((v: any) => v.respiratory_rate)); factors.push(`Avg respiratory rate: ${Math.round(avgRR)} breaths/min`); if (avgRR > 20 || avgRR < 12) { risk = elevateLow(risk); recs.push('Abnormal respiratory rate — consult provider if persistent'); } }
    const fevers = tempR.filter((v: any) => v.temperature > 37.8);
    if (fevers.length > 0) { risk = elevateLow(risk); factors.push(`${fevers.length} fever episode(s) in past 6 months`); recs.push('Recurrent fevers may indicate lower respiratory tract infection'); }
    if (respS.length > 0) { risk = escalate(risk, respS.length, 3); factors.push(`${respS.length} respiratory symptom(s): ${respS.slice(0,3).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Persistent cough, wheeze or breathlessness require pulmonary assessment'); }
    if (respAllergens.length > 0) { risk = elevateLow(risk); factors.push(`${respAllergens.length} respiratory/environmental allergen(s) on record`); recs.push('Manage allergen exposure; discuss preventive inhaler therapy with your provider'); }

    return { category: 'Diseases of the Respiratory System', riskLevel: risk, prediction: summary(risk, 'respiratory health'), factors, recommendations: recs, confidence: Math.min(88, 45 + dataPoints * 3), dataPoints };
  };

  const analyzeDigestive = (d: any): HealthPrediction => {
    const giS = sympsByKeyword(d.symptoms, ['abdominal', 'nausea', 'vomiting', 'diarrhoea', 'constipation', 'bloating', 'reflux', 'heartburn', 'dysphagia', 'rectal bleeding', 'blood in stool', 'jaundice', 'hepatitis', 'pancreatitis', 'ibs', 'crohn', 'ulcerative colitis']);
    const giLabs = labsByKeyword(d.labs, ['liver', 'alt', 'ast', 'ggt', 'bilirubin', 'amylase', 'lipase', 'h pylori', 'stool', 'albumin', 'hepatitis']);
    const abnGI = giLabs.filter((l: any) => ['abnormal','high','critical'].includes((l.status||'').toLowerCase()));
    const foodLogs = d.foodLogs || [];
    const dataPoints = giS.length + giLabs.length + (foodLogs.length > 0 ? 1 : 0);
    if (dataPoints === 0) return noData('Diseases of the Digestive System');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (giS.length > 0) { risk = escalate(risk, giS.length, 3); factors.push(`${giS.length} digestive symptom(s): ${giS.slice(0,4).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Persistent GI symptoms warrant gastroenterology evaluation'); recs.push('Maintain a food and symptom diary to identify dietary triggers'); }
    if (abnGI.length > 0) { risk = elevateLow(risk); abnGI.slice(0,4).forEach((l:any) => factors.push(`Abnormal: ${l.test_name} = ${l.result_value??l.result_text} ${l.result_unit||''} (${l.status})`)); recs.push('Abnormal liver or digestive labs require follow-up with a gastroenterologist'); }
    if (foodLogs.length > 0) { factors.push(`${foodLogs.length} food log entries available — dietary pattern assessable`); recs.push('Maintain balanced fibre intake (25–38 g/day) to support digestive health'); }
    if (risk === 'low' && dataPoints > 0) recs.push('Stay well hydrated; maintain balanced diet rich in fibre and probiotics');

    return { category: 'Diseases of the Digestive System', riskLevel: risk, prediction: summary(risk, 'digestive health'), factors, recommendations: recs, confidence: Math.min(85, 42 + dataPoints * 4), dataPoints };
  };

  const analyzeSkin = (d: any): HealthPrediction => {
    const skinS = sympsByKeyword(d.symptoms, ['rash', 'itch', 'eczema', 'psoriasis', 'dermatitis', 'hive', 'urticaria', 'acne', 'wound', 'ulcer', 'lesion', 'mole', 'discolouration', 'swelling', 'dry skin', 'skin infection', 'cellulitis']);
    const skinAllergies = (d.allergies||[]).filter((a: any) => hasKeyword((a.reaction||'')+(a.category||''), ['rash','hive','urticaria','contact','skin']));
    const dataPoints = skinS.length + skinAllergies.length;
    if (dataPoints === 0) return noData('Diseases of the Skin');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (skinS.length > 0) { risk = escalate(risk, skinS.length, 3); factors.push(`${skinS.length} skin symptom(s): ${skinS.slice(0,4).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Persistent or worsening skin conditions should be evaluated by a dermatologist'); recs.push('Monitor any new or changing lesions or moles (ABCDE rule)'); }
    if (skinAllergies.length > 0) { risk = elevateLow(risk); factors.push(`${skinAllergies.length} allergy/allergies with skin reactions`); recs.push('Identify and avoid contact allergens triggering skin reactions'); }
    if (risk === 'low' && dataPoints > 0) recs.push('Use SPF 30+ sunscreen daily; maintain skin hydration and barrier protection');

    return { category: 'Diseases of the Skin', riskLevel: risk, prediction: summary(risk, 'skin health'), factors, recommendations: recs, confidence: Math.min(78, 40 + dataPoints * 6), dataPoints };
  };

  const analyzeMusculo = (d: any): HealthPrediction => {
    const mskS = sympsByKeyword(d.symptoms, ['joint', 'arthritis', 'back pain', 'muscle', 'bone', 'fracture', 'sprain', 'stiffness', 'swelling', 'rheumatoid', 'gout', 'osteoporosis', 'fibromyalgia', 'neck pain', 'shoulder', 'knee', 'hip pain']);
    const mskLabs = labsByKeyword(d.labs, ['rheumatoid factor', 'crp', 'esr', 'anti-ccp', 'uric acid', 'calcium', 'vitamin d', 'bone']);
    const abnMsk = mskLabs.filter((l: any) => ['abnormal','high','critical'].includes((l.status||'').toLowerCase()));
    const { age } = demo(d.profile);
    const dataPoints = mskS.length + mskLabs.length;
    if (dataPoints === 0) return noData('Diseases of the Musculoskeletal System or Connective Tissue');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (age !== null && age >= 50) { risk = elevateLow(risk); factors.push(`Age ${age}: increased risk for osteoporosis and degenerative joint disease`); recs.push('Ensure adequate calcium (1000–1200 mg/day) and vitamin D (600–800 IU/day) intake'); }
    if (mskS.length > 0) { risk = escalate(risk, mskS.length, 3); factors.push(`${mskS.length} musculoskeletal symptom(s): ${mskS.slice(0,4).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Persistent joint or back pain warrants rheumatology or orthopaedic assessment'); }
    if (abnMsk.length > 0) { risk = elevateLow(risk); abnMsk.slice(0,3).forEach((l:any) => factors.push(`Abnormal: ${l.test_name} (${l.status})`)); recs.push('Abnormal inflammatory or bone markers require specialist review'); }
    if (risk === 'low' && dataPoints > 0) recs.push('Weight-bearing exercise and stretching support musculoskeletal resilience');

    return { category: 'Diseases of the Musculoskeletal System or Connective Tissue', riskLevel: risk, prediction: summary(risk, 'musculoskeletal health'), factors, recommendations: recs, confidence: Math.min(82, 40 + dataPoints * 5), dataPoints };
  };

  const analyzeGenitourinary = (d: any): HealthPrediction => {
    const guS = sympsByKeyword(d.symptoms, ['urinary', 'dysuria', 'haematuria', 'frequency', 'incontinence', 'kidney', 'renal', 'bladder', 'uti', 'nephritis', 'proteinuria', 'erectile', 'vaginal', 'pelvic pain', 'ovarian', 'prostate', 'testicular']);
    const guLabs = labsByKeyword(d.labs, ['creatinine', 'urea', 'egfr', 'urine', 'protein', 'microalbumin', 'kidney', 'psa', 'renal']);
    const abnGU = guLabs.filter((l: any) => ['abnormal','high','critical','low'].includes((l.status||'').toLowerCase()));
    const { age, sex } = demo(d.profile);
    const dataPoints = guS.length + guLabs.length;
    if (dataPoints === 0) return noData('Diseases of the Genitourinary System');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (sex === 'female') factors.push('Female sex: higher susceptibility to UTIs and pelvic pathology');
    if (sex === 'male' && (age??0) >= 50) { risk = elevateLow(risk); factors.push(`Male ≥50: prostate disease risk increases with age`); recs.push('Discuss prostate health screening (PSA, DRE) with your provider'); }
    if (guS.length > 0) { risk = escalate(risk, guS.length, 3); factors.push(`${guS.length} genitourinary symptom(s): ${guS.slice(0,4).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Genitourinary symptoms warrant evaluation by a urologist or gynaecologist'); }
    if (abnGU.length > 0) { risk = elevateLow(risk); abnGU.slice(0,3).forEach((l:any) => factors.push(`Abnormal: ${l.test_name} (${l.status})`)); recs.push('Abnormal renal function or urine tests require nephrology follow-up'); }
    if (risk === 'low' && dataPoints > 0) recs.push('Stay hydrated (≥2 L/day); maintain good perineal hygiene to reduce UTI risk');

    return { category: 'Diseases of the Genitourinary System', riskLevel: risk, prediction: summary(risk, 'genitourinary health'), factors, recommendations: recs, confidence: Math.min(83, 42 + dataPoints * 4), dataPoints };
  };

  const analyzeSexualHealth = (d: any): HealthPrediction => {
    const { age, sex } = demo(d.profile);
    const stiS = sympsByKeyword(d.symptoms, ['discharge', 'genital', 'sti', 'std', 'hpv', 'hiv', 'syphilis', 'gonorrhoea', 'chlamydia', 'herpes', 'wart', 'pelvic inflammatory']);
    const stiLabs = labsByKeyword(d.labs, ['hiv', 'syphilis', 'gonorrhoea', 'chlamydia', 'hpv', 'hepatitis b', 'hepatitis c', 'vdrl', 'tpha', 'tppa']);
    const abnSTI = stiLabs.filter((l: any) => ['abnormal','positive','reactive','critical'].includes((l.status||'').toLowerCase()));
    const hpvVax = (d.immunizations||[]).some((i: any) => (i.vaccine_name||'').toLowerCase().includes('hpv'));
    const dataPoints = stiS.length + stiLabs.length;

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (age !== null) factors.push(`Age: ${age}`);
    if (sex === 'female' && (age??0) <= 45 && !hpvVax) { risk = elevateLow(risk); factors.push('No HPV vaccination recorded — cervical cancer risk factor'); recs.push('Discuss HPV vaccination and cervical screening schedule with your provider'); }
    if (stiS.length > 0) { risk = escalate(risk, stiS.length, 2); factors.push(`${stiS.length} sexual health-related symptom(s): ${stiS.slice(0,3).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Sexual health symptoms should be evaluated with STI screening'); }
    if (abnSTI.length > 0) { risk = 'high'; abnSTI.forEach((l:any) => factors.push(`Reactive/Positive: ${l.test_name} (${l.status})`)); recs.push('Reactive STI results require urgent sexual health clinic consultation and partner notification'); }
    if (stiLabs.length === 0 && stiS.length === 0) { factors.push('No sexual health concerns or STI testing on record'); recs.push('Routine STI screening recommended for sexually active individuals (annual or per risk level)'); }

    return { category: 'Conditions Related to Sexual Health', riskLevel: risk, prediction: summary(risk, 'sexual health'), factors, recommendations: recs, confidence: Math.min(82, 40 + dataPoints * 7), dataPoints };
  };

  const analyzePregnancy = (d: any): HealthPrediction => {
    const { sex, age } = demo(d.profile);
    if (sex !== 'female') return noData('Pregnancy, Childbirth or Puerperium Related Disorders');
    const pregS = sympsByKeyword(d.symptoms, ['pregnancy', 'prenatal', 'antenatal', 'postnatal', 'puerperium', 'miscarriage', 'preeclampsia', 'gestational', 'morning sickness', 'fetal', 'labour', 'birth', 'breastfeed']);
    const vitals = d.vitals.slice(0, 15);
    const bpR = vitals.filter((v: any) => v.systolic_bp && v.diastolic_bp);
    const dataPoints = pregS.length + bpR.length;

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (age !== null) { factors.push(`Age: ${age}`); if (age >= 35) { risk = elevateLow(risk); factors.push('Maternal age ≥35: advanced maternal age — associated with higher obstetric risk'); } }
    if (pregS.length > 0) { risk = escalate(risk, pregS.length, 2); factors.push(`${pregS.length} pregnancy-related symptom(s): ${pregS.slice(0,3).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('All pregnancy-related symptoms should be discussed with your obstetrician / midwife'); }
    if (bpR.length > 0) { const avgSys = avg(bpR.map((v: any) => v.systolic_bp)); if (avgSys >= 140) { risk = 'high'; factors.push('Elevated blood pressure — preeclampsia risk if pregnant'); recs.push('Elevated BP in or after pregnancy requires urgent obstetric assessment'); } }
    if (risk === 'low') { factors.push('No current pregnancy-related risk flags detected'); recs.push('Ensure preconception folic acid supplementation (400–800 μg/day) if planning pregnancy'); recs.push('Attend regular antenatal care if pregnant'); }

    return { category: 'Pregnancy, Childbirth or Puerperium Related Disorders', riskLevel: risk, prediction: summary(risk, 'obstetric and reproductive health'), factors, recommendations: recs, confidence: Math.min(78, 35 + dataPoints * 5), dataPoints };
  };

  const analyzePerinatal = (d: any): HealthPrediction => {
    const perinatalNotes = (d.notes||[]).filter((n: any) => hasKeyword((n.title||'')+(n.content||''), ['perinatal','neonatal','birth weight','premature','preterm','jaundice','neonatal','congenital']));
    const dataPoints = perinatalNotes.length;
    if (dataPoints === 0) return noData('Certain Conditions Originating in the Perinatal Period');

    const factors: string[] = [`${perinatalNotes.length} perinatal-related health note(s) on record`];
    const recs: string[] = ['Share perinatal health history with your provider as it may influence adult disease risk'];

    return { category: 'Certain Conditions Originating in the Perinatal Period', riskLevel: 'low', prediction: summary('low', 'perinatal history'), factors, recommendations: recs, confidence: 50, dataPoints };
  };

  const analyzeDevelopmental = (d: any): HealthPrediction => {
    const devNotes = (d.notes||[]).filter((n: any) => hasKeyword((n.title||'')+(n.content||''), ['developmental','congenital','chromosomal','genetic','anomaly','malformation','syndrome','down syndrome','cleft','spina bifida']));
    const devMeds = medsByKeyword(d.medications, ['anticonvulsant','valproate','phenytoin','growth hormone','developmental']);
    const dataPoints = devNotes.length + devMeds.length;
    if (dataPoints === 0) return noData('Developmental Anomalies');

    const factors = [
      devNotes.length > 0 ? `${devNotes.length} developmental/congenital note(s) on record` : '',
      devMeds.length > 0 ? `${devMeds.length} medication(s) associated with developmental conditions` : '',
    ].filter(Boolean);
    const recs = ['Maintain regular follow-up with relevant specialists for any developmental conditions', 'Ensure genetic counselling is available if planning a family'];

    return { category: 'Developmental Anomalies', riskLevel: 'low', prediction: summary('low', 'developmental health'), factors, recommendations: recs, confidence: 55, dataPoints };
  };

  const analyzeSymptomsNEC = (d: any): HealthPrediction => {
    const unresolved = d.symptoms.filter((s: any) => !s.is_resolved);
    const highSev = d.symptoms.filter((s: any) => s.severity >= 7);
    const abnLabs = (d.labs||[]).filter((l: any) => ['abnormal','critical'].includes((l.status||'').toLowerCase()));
    const vitals = d.vitals.slice(0, 15);
    const abnVitals = vitals.filter((v: any) => (v.temperature && (v.temperature > 37.8 || v.temperature < 35)) || (v.systolic_bp && v.systolic_bp > 160) || (v.oxygen_saturation && v.oxygen_saturation < 92));
    const dataPoints = unresolved.length + highSev.length + abnLabs.length + abnVitals.length;
    if (dataPoints === 0) return noData('Symptoms, Signs or Clinical Findings, Not Elsewhere Classified');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (unresolved.length > 3) { risk = escalate(risk, unresolved.length, 5); factors.push(`${unresolved.length} unresolved symptom(s) currently active`); recs.push('Multiple unresolved symptoms warrant a comprehensive evaluation'); }
    if (highSev.length > 0) { risk = elevateLow(risk); factors.push(`${highSev.length} symptom(s) rated ≥7/10 severity`); recs.push('High-severity symptoms require prompt clinical assessment'); }
    if (abnVitals.length > 0) { risk = elevateLow(risk); factors.push(`${abnVitals.length} abnormal vital sign reading(s) detected`); recs.push('Review abnormal vital signs with your healthcare provider'); }
    if (abnLabs.length > 0) { risk = elevateLow(risk); factors.push(`${abnLabs.length} abnormal/critical lab result(s)`); recs.push('Follow up on abnormal lab findings with your ordering provider'); }

    return { category: 'Symptoms, Signs or Clinical Findings, Not Elsewhere Classified', riskLevel: risk, prediction: summary(risk, 'unclassified clinical findings'), factors, recommendations: recs, confidence: 70, dataPoints };
  };

  const analyzeInjury = (d: any): HealthPrediction => {
    const injuryS = sympsByKeyword(d.symptoms, ['injury', 'trauma', 'fracture', 'wound', 'burn', 'laceration', 'concussion', 'poisoning', 'overdose', 'fall', 'accident', 'dislocation', 'sprain']);
    const severeAllergies = (d.allergies||[]).filter((a: any) => ['severe','life-threatening'].includes((a.severity||'').toLowerCase()));
    const highRiskMeds = medsByKeyword(d.medications, ['warfarin','anticoagulant','heparin','clopidogrel','aspirin','nsaid','corticosteroid','immunosuppressant']);
    const dataPoints = injuryS.length + severeAllergies.length + highRiskMeds.length;
    if (dataPoints === 0) return noData('Injury, Poisoning or Certain Other Consequences of External Causes');

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (injuryS.length > 0) { risk = escalate(risk, injuryS.length, 2); factors.push(`${injuryS.length} injury/trauma-related symptom(s): ${injuryS.slice(0,3).map((s:any)=>s.symptom_name).join(', ')}`); recs.push('Seek appropriate medical care for any unresolved injury or trauma'); }
    if (severeAllergies.length > 0) { risk = 'high'; factors.push(`${severeAllergies.length} severe allergy(-ies) — anaphylaxis/poisoning risk: ${severeAllergies.slice(0,3).map((a:any)=>a.allergen).join(', ')}`); recs.push('Carry epinephrine auto-injector at all times; inform all care providers of severe allergies'); }
    if (highRiskMeds.length > 0) { risk = elevateLow(risk); factors.push(`${highRiskMeds.length} high-risk medication(s) on active list (anticoagulants, NSAIDs, steroids)`); recs.push('High-risk medications increase bleeding and adverse event risk — exercise caution and review with provider'); }

    return { category: 'Injury, Poisoning or Certain Other Consequences of External Causes', riskLevel: risk, prediction: summary(risk, 'injury & poisoning risk'), factors, recommendations: recs, confidence: Math.min(85, 45 + dataPoints * 5), dataPoints };
  };

  const analyzeHealthFactors = (d: any): HealthPrediction => {
    const active    = (d.goals||[]).filter((g: any) => g.status === 'in_progress');
    const completed = (d.goals||[]).filter((g: any) => g.status === 'completed');
    const meds      = d.medications || [];
    const activePlans = (d.carePlans||[]).filter((p: any) => p.status === 'active');
    const overdueWF   = (d.workflows||[]).filter((w: any) => w.follow_up_date && parseISO(w.follow_up_date) < new Date() && w.status !== 'completed');
    const overdue     = (d.immunizations||[]).filter((i: any) => i.next_dose_date && parseISO(i.next_dose_date) < new Date());
    const dataPoints  = active.length + completed.length + meds.length + activePlans.length + overdue.length;

    let risk: 'low'|'moderate'|'high' = 'low';
    const factors: string[] = [];
    const recs: string[] = [];

    if (active.length > 0) factors.push(`${active.length} active health goal(s) in progress`);
    if (completed.length > 0) factors.push(`${completed.length} health goal(s) completed`);
    if (active.length === 0 && completed.length === 0) { risk = elevateLow(risk); factors.push('No health goals currently set'); recs.push('Set at least one measurable, time-bound health goal'); }
    if (activePlans.length > 0) { factors.push(`${activePlans.length} active care plan(s)`); recs.push('Review progress on active care plans at your next provider visit'); }
    if (overdueWF.length > 0) { risk = elevateLow(risk); factors.push(`${overdueWF.length} clinical workflow(s) with overdue follow-up`); recs.push('Contact your care team to reschedule overdue follow-up appointments'); }
    if (overdue.length > 0) { risk = elevateLow(risk); factors.push(`${overdue.length} overdue vaccination(s)`); recs.push('Schedule overdue vaccinations with your provider or local clinic'); }
    if (meds.length > 4) { risk = elevateLow(risk); factors.push(`${meds.length} active medications — polypharmacy detected`); recs.push('Request a medication reconciliation review to identify potential interactions'); }
    if (d.vitals.length === 0) { risk = elevateLow(risk); factors.push('No vital signs recorded — no health baseline established'); recs.push('Begin recording vitals regularly to enable trend monitoring'); }

    recs.push('Attend routine annual preventive health checks');
    recs.push('Stay active: ≥150 min/week moderate aerobic activity');
    recs.push('Prioritise 7–9 hours quality sleep per night');

    return { category: 'Factors Influencing Health Status or Contact with Health Services', riskLevel: risk, prediction: summary(risk, 'preventive health and care access factors'), factors, recommendations: recs, confidence: 72, dataPoints };
  };

  // ── Orchestrator ───────────────────────────────────────────────────────────

  const ALL_ANALYZERS: Record<string, (d: any) => HealthPrediction> = {
    infectious:    analyzeInfectious,
    neoplasms:     analyzeNeoplasms,
    blood:         analyzeBlood,
    immune:        analyzeImmune,
    endocrine:     analyzeEndocrine,
    mental:        analyzeMental,
    sleep:         analyzeSleep,
    nervous:       analyzeNervous,
    visual:        analyzeVisual,
    ear:           analyzeEar,
    circulatory:   analyzeCirculatory,
    respiratory:   analyzeRespiratory,
    digestive:     analyzeDigestive,
    skin:          analyzeSkin,
    musculo:       analyzeMusculo,
    genitourinary: analyzeGenitourinary,
    sexual:        analyzeSexualHealth,
    pregnancy:     analyzePregnancy,
    perinatal:     analyzePerinatal,
    developmental: analyzeDevelopmental,
    symptoms_nec:  analyzeSymptomsNEC,
    injury:        analyzeInjury,
    factors:       analyzeHealthFactors,
  };

  const generatePredictions = (data: any, conditionId: string): HealthPrediction[] => {
    if (conditionId === 'all') return Object.values(ALL_ANALYZERS).map(fn => fn(data));
    const fn = ALL_ANALYZERS[conditionId];
    return fn ? [fn(data)] : [];
  };

  // ── Chat message renderer ────────────────────────────────────────────────

  const renderMessageContent = (content: string) => {
    const lines = content.split('\n');
    const elements: React.ReactNode[] = [];
    let listItems: string[] = [];

    const flushList = () => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`ul-${elements.length}`} className="list-none space-y-1 my-1">
            {listItems.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        );
        listItems = [];
      }
    };

    lines.forEach((line, i) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
        listItems.push(trimmed.slice(2));
      } else if (/^\d+\.\s/.test(trimmed)) {
        listItems.push(trimmed.replace(/^\d+\.\s/, ''));
      } else {
        flushList();
        if (trimmed === '') {
          if (elements.length > 0) elements.push(<div key={`sp-${i}`} className="h-1.5" />);
        } else if (trimmed.startsWith('**') && trimmed.endsWith('**')) {
          elements.push(<p key={i} className="font-semibold text-gray-900">{trimmed.slice(2, -2)}</p>);
        } else {
          // Inline bold
          const parts = trimmed.split(/\*\*(.*?)\*\*/g);
          if (parts.length > 1) {
            elements.push(
              <p key={i}>
                {parts.map((part, j) => j % 2 === 1 ? <strong key={j}>{part}</strong> : part)}
              </p>
            );
          } else {
            elements.push(<p key={i}>{trimmed}</p>);
          }
        }
      }
    });
    flushList();
    return <div className="space-y-0.5 text-sm leading-relaxed">{elements}</div>;
  };

  // ── Styling ────────────────────────────────────────────────────────────────

  const riskBorder = (l: string) => l === 'high' ? 'border-l-red-500' : l === 'moderate' ? 'border-l-amber-400' : 'border-l-green-500';
  const riskBadge  = (l: string) => l === 'high' ? 'bg-red-100 text-red-700' : l === 'moderate' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700';
  const riskIcon   = (l: string) => l === 'high'
    ? <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
    : l === 'moderate'
    ? <Info className="w-5 h-5 text-amber-500 flex-shrink-0" />
    : <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />;
  const confColor = (c: number) => c >= 75 ? 'text-green-600' : c >= 50 ? 'text-amber-500' : 'text-gray-400';
  const confBar   = (c: number) => c >= 75 ? 'bg-green-500' : c >= 50 ? 'bg-amber-400' : 'bg-gray-400';

  const selectedMeta = CONDITIONS.find(c => c.id === selectedCondition)!;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 pb-32">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-1">Predictive Health Analysis</h1>
        <p className="text-gray-500 text-sm">
          Select a mortality & morbidity condition group and run the analysis to receive personalised risk predictions based on your health record.
        </p>
      </div>

      {/* Disclaimer */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-blue-800">
            Predictions are drawn from your vitals, symptoms, medications, allergies, lab results, immunizations, care plans,
            food logs, and demographic profile. Condition groups follow the <strong>ICD-11 Mortality and Morbidity</strong> classification.
            These results are <strong>for informational purposes only</strong> and do not constitute medical advice.
            Always consult a qualified healthcare provider before making health decisions.
          </p>
        </div>
      </div>

      {/* Selector + Run */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Dropdown */}
          <div className="flex-1">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">
              Condition Group
            </label>
            <div className="relative">
              <select
                value={selectedCondition}
                onChange={e => { setSelectedCondition(e.target.value); setHasRun(false); }}
                className="w-full appearance-none bg-white border border-gray-300 rounded-xl px-4 py-3 pr-10 text-sm text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 cursor-pointer"
              >
                {CONDITIONS.map(c => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>
            {selectedMeta && (
              <p className="text-xs text-gray-400 mt-1.5">{selectedMeta.description}</p>
            )}
          </div>

          {/* Run button */}
          <div className="flex flex-col justify-end">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2 invisible">
              Action
            </label>
            <button
              onClick={runAnalysis}
              disabled={loading || dataLoading}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold rounded-xl transition-all shadow-sm whitespace-nowrap"
            >
              {loading ? (
                <><RefreshCw className="w-4 h-4 animate-spin" />Analysing…</>
              ) : hasRun ? (
                <><RefreshCw className="w-4 h-4" />Regenerate Analysis</>
              ) : (
                <><Zap className="w-4 h-4" />Run Analysis</>
              )}
            </button>
          </div>
        </div>

        {runCount > 0 && !loading && (
          <p className="text-xs text-gray-400 mt-3">
            Analysis run {runCount} time{runCount !== 1 ? 's' : ''} this session.
            Click <strong>Regenerate Analysis</strong> after logging new data to refresh predictions.
          </p>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-14 h-14 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin" />
            <Activity className="w-5 h-5 text-blue-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <div className="text-center">
            <p className="font-semibold text-gray-800">Analysing your health data…</p>
            <p className="text-sm text-gray-400 mt-1">Processing all data sources across selected ICD-11 domain</p>
          </div>
        </div>
      )}

      {/* No data */}
      {!loading && hasRun && predictions.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-10 text-center">
          <Layers className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No Data Available for This Domain</h3>
          <p className="text-sm text-gray-500">Start logging relevant health data to unlock predictions for this condition group.</p>
        </div>
      )}

      {/* Results */}
      {!loading && hasRun && predictions.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
              Results — {selectedMeta.label}
            </p>
            <span className="text-xs text-gray-400">{predictions.length} prediction{predictions.length !== 1 ? 's' : ''}</span>
          </div>

          {predictions.map((p, i) => (
            <div key={i} className={`bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden border-l-4 ${riskBorder(p.riskLevel)}`}>
              <div className="p-5">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-start gap-3">
                    {riskIcon(p.riskLevel)}
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm leading-snug">{p.category}</h3>
                      <p className="text-sm text-gray-500 mt-0.5">{p.prediction}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${riskBadge(p.riskLevel)}`}>
                      {p.riskLevel} risk
                    </span>
                    {p.confidence > 0 && (
                      <div className="text-right">
                        <div className="text-[10px] text-gray-400 uppercase tracking-wide">Confidence</div>
                        <div className={`text-xl font-bold leading-tight ${confColor(p.confidence)}`}>{p.confidence}%</div>
                      </div>
                    )}
                  </div>
                </div>

                {p.confidence > 0 && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] text-gray-400">{p.dataPoints} data point{p.dataPoints !== 1 ? 's' : ''} used</span>
                      <span className="text-[10px] text-gray-400">{p.confidence}% confidence</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div className={`h-1.5 rounded-full transition-all duration-700 ${confBar(p.confidence)}`} style={{ width: `${p.confidence}%` }} />
                    </div>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="bg-gray-50 rounded-xl p-4">
                    <h4 className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest mb-3">Contributing Factors</h4>
                    <ul className="space-y-1.5">
                      {p.factors.map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                          <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-4">
                    <h4 className="text-[10px] font-semibold text-blue-500 uppercase tracking-widest mb-3">Recommendations</h4>
                    <ul className="space-y-1.5">
                      {p.recommendations.map((r, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-blue-900">
                          <ChevronRight className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800">
                <strong>Reminder:</strong> These predictions use statistical pattern analysis of your personal health records
                and are <strong>not a clinical diagnosis</strong>. Always consult a qualified medical professional before
                acting on any health prediction.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── RAG Chat Panel ─────────────────────────────────────────────────── */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">

        {/* Expanded chat window */}
        {chatOpen && (
          <div className="w-[380px] max-w-[calc(100vw-48px)] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden"
            style={{ height: '520px' }}>

            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Health Assistant</p>
                  <p className="text-xs text-blue-200">Grounded in your health records</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {chatMessages.length > 1 && (
                  <button
                    onClick={() => { setChatMessages([]); setChatError(null); }}
                    className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors text-xs"
                    title="Clear chat"
                  >
                    Clear
                  </button>
                )}
                <button
                  onClick={() => setChatOpen(false)}
                  className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* API key error banner */}
            {chatError && (
              <div className="flex-shrink-0 bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800">{chatError}</p>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {chatMessages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${
                    msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  {/* Avatar */}
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                    msg.role === 'user'
                      ? 'bg-blue-600'
                      : msg.role === 'error'
                      ? 'bg-red-100'
                      : 'bg-gradient-to-br from-blue-500 to-blue-700'
                  }`}>
                    {msg.role === 'user'
                      ? <User className="w-3.5 h-3.5 text-white" />
                      : msg.role === 'error'
                      ? <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                      : <Bot className="w-3.5 h-3.5 text-white" />}
                  </div>

                  {/* Bubble */}
                  <div className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-sm'
                      : msg.role === 'error'
                      ? 'bg-red-50 border border-red-200 text-red-800 rounded-tl-sm'
                      : 'bg-gray-50 border border-gray-200 text-gray-800 rounded-tl-sm'
                  }`}>
                    {msg.role === 'user'
                      ? <p className="text-sm leading-relaxed">{msg.content}</p>
                      : renderMessageContent(msg.content)}
                  </div>
                </div>
              ))}

              {/* Typing indicator */}
              {chatLoading && (
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div className="bg-gray-50 border border-gray-200 rounded-2xl rounded-tl-sm px-3.5 py-3 flex items-center gap-1.5">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span className="text-xs text-gray-400 ml-1">Analysing your records…</span>
                  </div>
                </div>
              )}

              {/* Suggested questions (shown only on welcome state) */}
              {chatMessages.length === 1 && !chatLoading && (
                <div className="pt-1">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Suggested questions</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTED_QUESTIONS.slice(0, 4).map((q, i) => (
                      <button
                        key={i}
                        onClick={() => sendChatMessage(q)}
                        className="text-xs bg-blue-50 text-blue-700 border border-blue-100 rounded-full px-3 py-1.5 hover:bg-blue-100 transition-colors text-left"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <div className="flex-shrink-0 border-t border-gray-200 p-3">
              <div className="flex items-end gap-2">
                <textarea
                  ref={chatInputRef}
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={handleChatKeyDown}
                  disabled={chatLoading || !!chatError}
                  placeholder={chatError ? 'API key required…' : 'Ask about your health records…'}
                  rows={1}
                  className="flex-1 resize-none rounded-xl border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-400 leading-5 max-h-28 overflow-y-auto"
                  style={{ fieldSizing: 'content' } as any}
                />
                <button
                  onClick={() => sendChatMessage()}
                  disabled={!chatInput.trim() || chatLoading || !!chatError}
                  className="p-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl transition-colors flex-shrink-0"
                >
                  {chatLoading
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <Send className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-gray-400 mt-1.5 text-center">
                For information only — not medical advice. Press Enter to send.
              </p>
            </div>
          </div>
        )}

        {/* Toggle button */}
        <button
          onClick={() => setChatOpen(o => !o)}
          className={`relative flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl font-semibold text-sm transition-all ${
            chatOpen
              ? 'bg-gray-700 hover:bg-gray-800 text-white'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          {chatOpen ? (
            <><X className="w-4 h-4" />Close Chat</>
          ) : (
            <><MessageCircle className="w-4 h-4" />Ask Health Assistant
              {chatMessages.filter(m => m.role === 'assistant').length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-green-500 rounded-full border-2 border-white" />
              )}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
