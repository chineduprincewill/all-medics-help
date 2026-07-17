import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Activity, Flame, Zap, Save, Calculator, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { toast } from 'sonner';

const KCAL_TO_KJ = 4.184;

const ACTIVITY_LEVELS = [
  {
    key: 'sedentary',
    label: 'Sedentary',
    description: 'Little or no exercise',
    factor: 1.2,
  },
  {
    key: 'lightly_active',
    label: 'Lightly Active',
    description: 'Light exercise 1–3 days/week',
    factor: 1.375,
  },
  {
    key: 'moderately_active',
    label: 'Moderately Active',
    description: 'Moderate exercise 3–5 days/week',
    factor: 1.55,
  },
  {
    key: 'very_active',
    label: 'Very Active',
    description: 'Hard exercise 6–7 days/week',
    factor: 1.725,
  },
  {
    key: 'extra_active',
    label: 'Extra Active',
    description: 'Very hard exercise & physical job',
    factor: 1.9,
  },
] as const;

type ActivityKey = (typeof ACTIVITY_LEVELS)[number]['key'];

interface EnergyProfile {
  weight_kg: number;
  height_cm: number;
  age_years: number;
  sex: 'male' | 'female';
  activity_level: ActivityKey;
  bmr_kcal: number | null;
  der_kcal: number | null;
  der_kj: number | null;
}

interface EnergyCalculatorProps {
  onDerChange?: (derKcal: number | null) => void;
  onWeightChange?: (weightKg: number | null) => void;
}

export default function EnergyCalculator({ onDerChange, onWeightChange }: EnergyCalculatorProps) {
  const [profile, setProfile] = useState<EnergyProfile>({
    weight_kg: 70,
    height_cm: 170,
    age_years: 30,
    sex: 'male',
    activity_level: 'sedentary',
    bmr_kcal: null,
    der_kcal: null,
    der_kj: null,
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('user_energy_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (data) {
        setProfile({
          weight_kg: data.weight_kg,
          height_cm: data.height_cm,
          age_years: data.age_years,
          sex: data.sex,
          activity_level: data.activity_level,
          bmr_kcal: data.bmr_kcal,
          der_kcal: data.der_kcal,
          der_kj: data.der_kj,
        });
        setHasProfile(true);
        onDerChange?.(data.der_kcal);
        onWeightChange?.(data.weight_kg);
        setExpanded(false);
      } else {
        setExpanded(true);
      }
    } catch {
      // no profile yet
    } finally {
      setLoading(false);
    }
  };

  const calculateBMR = (p: EnergyProfile): number => {
    const base = 10 * p.weight_kg + 6.25 * p.height_cm - 5 * p.age_years;
    return p.sex === 'male' ? base + 5 : base - 161;
  };

  const getActivityFactor = (level: ActivityKey): number =>
    ACTIVITY_LEVELS.find(a => a.key === level)!.factor;

  const handleSave = async () => {
    if (!profile.weight_kg || !profile.height_cm || !profile.age_years) {
      toast.error('Please fill in all fields');
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const bmr = calculateBMR(profile);
      const factor = getActivityFactor(profile.activity_level);
      const der = bmr * factor;
      const derKj = der * KCAL_TO_KJ;

      const payload = {
        user_id: user.id,
        weight_kg: profile.weight_kg,
        height_cm: profile.height_cm,
        age_years: profile.age_years,
        sex: profile.sex,
        activity_level: profile.activity_level,
        bmr_kcal: Math.round(bmr * 100) / 100,
        der_kcal: Math.round(der * 100) / 100,
        der_kj: Math.round(derKj * 100) / 100,
      };

      const { error } = await supabase
        .from('user_energy_profiles')
        .upsert(payload, { onConflict: 'user_id' });

      if (error) throw error;

      setProfile(prev => ({
        ...prev,
        bmr_kcal: payload.bmr_kcal,
        der_kcal: payload.der_kcal,
        der_kj: payload.der_kj,
      }));
      setHasProfile(true);
      setExpanded(false);
      onDerChange?.(payload.der_kcal);
      onWeightChange?.(payload.weight_kg);
      toast.success('Energy profile saved');
    } catch {
      toast.error('Failed to save energy profile');
    } finally {
      setSaving(false);
    }
  };

  const previewBMR = calculateBMR(profile);
  const previewDER = previewBMR * getActivityFactor(profile.activity_level);
  const previewDERkJ = previewDER * KCAL_TO_KJ;

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6 flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
            <Calculator className="w-5 h-5 text-orange-600" />
          </div>
          <div className="text-left">
            <h2 className="text-lg font-semibold text-gray-900">Personal Daily Energy Requirement</h2>
            <p className="text-sm text-gray-500">
              {hasProfile && profile.der_kcal
                ? `${Math.round(profile.der_kcal)} kcal/day  ·  ${Math.round(profile.der_kj ?? 0)} kJ/day`
                : 'Set up your profile to calculate DER'}
            </p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-5 h-5 text-gray-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400" />
        )}
      </button>

      {/* Collapsed summary tiles */}
      {!expanded && hasProfile && profile.der_kcal && (
        <div className="grid grid-cols-3 divide-x divide-gray-100 border-t border-gray-100">
          <div className="px-4 py-3 text-center">
            <div className="text-xs text-gray-500 mb-1 flex items-center justify-center gap-1">
              <Activity className="w-3 h-3" /> BMR
            </div>
            <div className="text-lg font-bold text-gray-900">{Math.round(profile.bmr_kcal ?? 0)}</div>
            <div className="text-xs text-gray-500">kcal</div>
          </div>
          <div className="px-4 py-3 text-center">
            <div className="text-xs text-gray-500 mb-1 flex items-center justify-center gap-1">
              <Flame className="w-3 h-3 text-orange-500" /> DER
            </div>
            <div className="text-lg font-bold text-orange-600">{Math.round(profile.der_kcal)}</div>
            <div className="text-xs text-gray-500">kcal/day</div>
          </div>
          <div className="px-4 py-3 text-center">
            <div className="text-xs text-gray-500 mb-1 flex items-center justify-center gap-1">
              <Zap className="w-3 h-3 text-yellow-500" /> DER
            </div>
            <div className="text-lg font-bold text-yellow-600">{Math.round(profile.der_kj ?? 0)}</div>
            <div className="text-xs text-gray-500">kJ/day</div>
          </div>
        </div>
      )}

      {/* Expanded form */}
      {expanded && (
        <div className="border-t border-gray-100 p-5 space-y-5">
          {/* Formula info */}
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-sm text-blue-800">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium mb-1">Mifflin-St Jeor equation</p>
                <p className="font-mono text-xs">Male: BMR = 10W + 6.25H − 5A + 5</p>
                <p className="font-mono text-xs">Female: BMR = 10W + 6.25H − 5A − 161</p>
                <p className="font-mono text-xs mt-1">DER = BMR × Activity Factor  ·  1 kcal = 4.184 kJ</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Sex */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sex</label>
              <div className="flex gap-2">
                {(['male', 'female'] as const).map(s => (
                  <button
                    key={s}
                    onClick={() => setProfile(prev => ({ ...prev, sex: s }))}
                    className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                      profile.sex === s
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-gray-300 text-gray-700 hover:border-blue-400'
                    }`}
                  >
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Age */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Age (years)
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={profile.age_years}
                onChange={e => setProfile(prev => ({ ...prev, age_years: parseInt(e.target.value) || 0 }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Weight */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Weight (kg)
              </label>
              <input
                type="number"
                min={1}
                step={0.1}
                value={profile.weight_kg}
                onChange={e => setProfile(prev => ({ ...prev, weight_kg: parseFloat(e.target.value) || 0 }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Height */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Height (cm)
              </label>
              <input
                type="number"
                min={1}
                step={0.5}
                value={profile.height_cm}
                onChange={e => setProfile(prev => ({ ...prev, height_cm: parseFloat(e.target.value) || 0 }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Activity level */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Activity Level</label>
            <div className="space-y-2">
              {ACTIVITY_LEVELS.map(level => (
                <button
                  key={level.key}
                  onClick={() => setProfile(prev => ({ ...prev, activity_level: level.key }))}
                  className={`w-full flex items-center justify-between p-3 rounded-lg border text-left transition-colors ${
                    profile.activity_level === level.key
                      ? 'bg-blue-50 border-blue-500'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div>
                    <span className={`text-sm font-medium ${profile.activity_level === level.key ? 'text-blue-800' : 'text-gray-800'}`}>
                      {level.label}
                    </span>
                    <span className="text-xs text-gray-500 ml-2">— {level.description}</span>
                  </div>
                  <span className={`text-sm font-semibold tabular-nums ${profile.activity_level === level.key ? 'text-blue-700' : 'text-gray-500'}`}>
                    ×{level.factor}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Live preview */}
          {profile.weight_kg > 0 && profile.height_cm > 0 && profile.age_years > 0 && (
            <div className="bg-gradient-to-r from-orange-50 to-yellow-50 border border-orange-100 rounded-xl p-4">
              <p className="text-xs font-semibold text-orange-700 uppercase tracking-wide mb-3">Live Preview</p>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-2xl font-bold text-gray-900">{Math.round(previewBMR)}</div>
                  <div className="text-xs text-gray-600">BMR (kcal)</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-orange-600">{Math.round(previewDER)}</div>
                  <div className="text-xs text-gray-600">DER (kcal/day)</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-yellow-600">{Math.round(previewDERkJ)}</div>
                  <div className="text-xs text-gray-600">DER (kJ/day)</div>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={handleSave}
            disabled={saving || !profile.weight_kg || !profile.height_cm || !profile.age_years}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Energy Profile'}
          </button>
        </div>
      )}
    </div>
  );
}
