import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  X, ChevronDown, ChevronUp, Flame, FlaskConical,
  CheckCircle, AlertTriangle, AlertCircle, Info, Search
} from 'lucide-react';

const KCAL_TO_KJ = 4.184;

// Atwater factors — also used to resolve % of total energy into grams
const ENERGY_FACTORS: Record<string, number> = {
  'Protein': 4, 'Proteins': 4,
  'Fat': 9, 'Lipids': 9, 'Fats': 9, 'Fats (Lipids)': 9,
  'Carbohydrate': 4, 'Carbohydrates': 4,
  'Fibre': 2, 'Dietary fibre': 2, 'Dietary Fiber': 2,
};

// Maps food_composition component names → dietary_requirements nutrient_type names
// (handles singular/plural and alternate spellings)
const COMPONENT_ALIAS: Record<string, string> = {
  'Proteins': 'Protein',
  'Carbohydrates': 'Carbohydrate',
  'Fats': 'Fats (Lipids)',
  'Saturated fatty acids': 'Saturated fatty acids',
  'Polyunsaturated fatty acids': 'Polyunsaturated fatty acids',
  'Dietary fibre': 'Dietary Fiber',
};

function resolveReqName(component: string): string {
  return COMPONENT_ALIAS[component] ?? component;
}

/**
 * Parse recommendation_text into a concrete numeric RDI (in the nutrient's own unit).
 * Returns null when not parseable or required inputs (weightKg / derKcal) are missing.
 */
function parseRdi(
  text: string | null,
  componentName: string,
  unit: string,
  weightKg: number | null,
  derKcal: number | null,
): { rdi: number; label: string } | null {
  if (!text) return null;
  const t = text.trim();

  // ---- X [mg|g|µg] / kg body weight ----
  const bwMatch = t.match(/^([<>~]?\s*[\d.]+(?:[–\-][\d.]+)?)\s*(mg|g|µg)\s*\/\s*kg\s+body\s+weight/i);
  if (bwMatch) {
    if (!weightKg) return null;
    const rangeStr = bwMatch[1].replace(/[<>~\s]/g, '');
    const parts = rangeStr.split(/[–\-]/).map(Number).filter(n => !isNaN(n));
    if (!parts.length) return null;
    const mid = parts.length === 2 ? (parts[0] + parts[1]) / 2 : parts[0];
    const rawUnit = bwMatch[2].toLowerCase();
    // Convert recommendation unit → nutrient unit if they differ
    let multiplier = 1;
    const nu = unit.toLowerCase().replace(/\s/g, '');
    if (rawUnit === 'g' && (nu === 'mg')) multiplier = 1000;
    else if (rawUnit === 'mg' && nu === 'g') multiplier = 0.001;
    const rdi = mid * weightKg * multiplier;
    const display = rdi < 1 ? rdi.toFixed(2) : rdi < 10 ? rdi.toFixed(1) : Math.round(rdi).toString();
    return { rdi, label: `${t} (= ${display} ${unit} for ${weightKg} kg)` };
  }

  // ---- X% of total energy (or X–Y%, <X%, ~X%) ----
  const pctMatch = t.match(/([<>~]?\s*[\d.]+(?:[–\-][\d.]+)?)\s*%\s*of(?:\s+total)?\s+energy/i);
  if (pctMatch) {
    if (!derKcal) return null;
    const rangeStr = pctMatch[1].replace(/[<>~\s]/g, '');
    const parts = rangeStr.split(/[–\-]/).map(Number).filter(n => !isNaN(n));
    if (!parts.length) return null;
    const mid = parts.length === 2 ? (parts[0] + parts[1]) / 2 : parts[0];
    const energyKcal = (mid / 100) * derKcal;
    // Convert kcal → grams using the Atwater factor for this nutrient
    const atwater = ENERGY_FACTORS[componentName] ?? ENERGY_FACTORS[resolveReqName(componentName)] ?? 4;
    const rdi = energyKcal / atwater;
    const display = rdi < 1 ? rdi.toFixed(2) : rdi < 10 ? rdi.toFixed(1) : Math.round(rdi).toString();
    return { rdi, label: `${t} (= ${display} ${unit} at ${Math.round(derKcal)} kcal DER)` };
  }

  // ---- Fixed numeric: "700 mg", "<2000 mg", "25–38 g" ----
  const fixedMatch = t.match(/^([<>~]?\s*[\d.]+(?:[–\-][\d.]+)?)\s*(mg|g|µg|mcg|IU)?/i);
  if (fixedMatch) {
    const rangeStr = fixedMatch[1].replace(/[<>~\s]/g, '');
    const parts = rangeStr.split(/[–\-]/).map(Number).filter(n => !isNaN(n));
    if (!parts.length) return null;
    const mid = parts.length === 2 ? (parts[0] + parts[1]) / 2 : parts[0];
    return { rdi: mid, label: t };
  }

  return null;
}

type AdequacyStatus = 'adequate' | 'excess' | 'low' | 'inadequate';

function getAdequacyStatus(total: number, rdi: number, text: string | null): AdequacyStatus {
  const isUpperLimit = /^[<]/.test((text ?? '').trim());
  if (isUpperLimit) return total <= rdi ? 'adequate' : 'excess';
  const ratio = total / rdi;
  if (ratio >= 0.9 && ratio <= 1.15) return 'adequate';
  if (ratio > 1.15) return 'excess';
  if (ratio >= 0.7) return 'low';
  return 'inadequate';
}

const STATUS_CFG: Record<AdequacyStatus, { label: string; color: string; bg: string; border: string; icon: React.ReactNode }> = {
  adequate: {
    label: 'Adequate', color: 'text-green-700', bg: 'bg-green-50', border: 'border-green-200',
    icon: <CheckCircle className="w-3.5 h-3.5 text-green-600" />,
  },
  excess: {
    label: 'Excess', color: 'text-orange-700', bg: 'bg-orange-50', border: 'border-orange-200',
    icon: <AlertTriangle className="w-3.5 h-3.5 text-orange-500" />,
  },
  low: {
    label: 'Low', color: 'text-yellow-700', bg: 'bg-yellow-50', border: 'border-yellow-200',
    icon: <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" />,
  },
  inadequate: {
    label: 'Inadequate', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200',
    icon: <AlertCircle className="w-3.5 h-3.5 text-red-600" />,
  },
};

interface FoodRow {
  id: string;
  food_code: string;
  food_name: string;
  food_group: string;
  country: string | null;
  food_form: string | null;
  description: string | null;
  category: string;
  component: string;
  unit: string;
  concentration: number | null;
}

interface FoodOption {
  key: string;
  food_name: string;
  food_group: string;
  country: string | null;
  food_form: string | null;
  description: string | null;
  scientific_name: string | null;
  // "preparation" = food_form + description
  preparation: string;
  // "nutrient" = category + component values for this food
  categories: string[];
  components: string[];
}

interface NutrientConcentration {
  component: string;
  unit: string;
  concentration: number;
}

interface SelectedFood {
  option: FoodOption;
  weight: number;
  nutrients: NutrientConcentration[];
  energyKcal: number;
}

interface DietaryRequirement {
  nutrient_name: string;
  unit: string;
  recommended_daily_intake: number;
  recommendation_text: string | null;
  remark: string | null;
}

interface NutrientTotal {
  name: string;
  unit: string;
  total: number;
  rdi: number;
  rdiLabel: string;
  recommendation_text: string | null;
  remark: string | null;
  status: AdequacyStatus | null;
  pctOfRdi: number;
  energyKcal?: number;
  pctOfTotalEnergy?: number;
}

interface Props {
  derKcal: number | null;
  weightKg: number | null;
}

export default function FoodNutrientAnalysis({ derKcal, weightKg }: Props) {
  const [allRows, setAllRows] = useState<FoodRow[]>([]);
  const [foodOptions, setFoodOptions] = useState<FoodOption[]>([]);

  // Six independent search fields — all applied with AND logic
  const [nameQ, setNameQ] = useState('');
  const [countryQ, setCountryQ] = useState('');
  const [prepQ, setPrepQ] = useState('');
  const [nutrientQ, setNutrientQ] = useState('');
  const [groupQ, setGroupQ] = useState('');
  const [sciQ, setSciQ] = useState('');

  const [selectedFoods, setSelectedFoods] = useState<SelectedFood[]>([]);
  const [requirements, setRequirements] = useState<DietaryRequirement[]>([]);
  const [expanded, setExpanded] = useState(true);
  const [loadingFoods, setLoadingFoods] = useState(false);
  const [loadingNutrients, setLoadingNutrients] = useState<string | null>(null);
  const [suggestionsOpen, setSuggestionsOpen] = useState(true);

  useEffect(() => { loadFoods(); loadRequirements(); }, []);

  const loadFoods = async () => {
    setLoadingFoods(true);
    // Paginate to bypass the default 1000-row limit (table has ~1500+ rows)
    const PAGE = 1000;
    let allData: any[] = [];
    let from = 0;
    while (true) {
      const { data, error } = await supabase
        .from('food_composition')
        .select('id, food_code, food_name, food_group, country, food_form, description, category, component, unit, concentration, scientific_name')
        .order('food_name')
        .range(from, from + PAGE - 1);
      if (error || !data) break;
      allData = allData.concat(data);
      if (data.length < PAGE) break;
      from += PAGE;
    }
    const data = allData;

    if (data.length > 0) {
      setAllRows(data as FoodRow[]);
      const map = new Map<string, FoodOption>();
      for (const row of data as (FoodRow & { scientific_name?: string | null })[]) {
        const k = row.food_code || row.food_name;
        if (!map.has(k)) {
          const prep = [row.food_form, row.description].filter(Boolean).join(' — ');
          map.set(k, {
            key: k,
            food_name: row.food_name,
            food_group: row.food_group,
            country: row.country,
            food_form: row.food_form,
            description: row.description,
            scientific_name: (row as any).scientific_name ?? null,
            preparation: prep,
            categories: row.category ? [row.category] : [],
            components: row.component ? [row.component] : [],
          });
        } else {
          const opt = map.get(k)!;
          if (row.category && !opt.categories.includes(row.category)) opt.categories.push(row.category);
          if (row.component && !opt.components.includes(row.component)) opt.components.push(row.component);
          // Pick up scientific_name if not yet set
          if (!opt.scientific_name && (row as any).scientific_name) {
            opt.scientific_name = (row as any).scientific_name;
          }
        }
      }
      setFoodOptions(Array.from(map.values()));
    }
    setLoadingFoods(false);
  };

  const loadRequirements = async () => {
    const { data } = await supabase
      .from('dietary_requirements')
      .select('nutrient_type_id, recommended_daily_intake, recommendation_text, remark, nutrient_types (name, unit)')
      .eq('physiological_state_id', '00000000-0000-0000-0000-000000000001');

    if (data) {
      setRequirements(data.map((r: any) => ({
        nutrient_name: r.nutrient_types?.name ?? '',
        unit: r.nutrient_types?.unit ?? '',
        recommended_daily_intake: parseFloat(r.recommended_daily_intake),
        recommendation_text: r.recommendation_text ?? null,
        remark: r.remark ?? null,
      })));
    }
  };

  const addFood = useCallback(async (opt: FoodOption) => {
    if (selectedFoods.some(sf => sf.option.key === opt.key)) return;
    setLoadingNutrients(opt.key);

    const rows = allRows.filter(r => (r.food_code || r.food_name) === opt.key && r.concentration !== null);
    const nutrients: NutrientConcentration[] = rows.map(r => ({
      component: r.component,
      unit: r.unit,
      concentration: parseFloat(String(r.concentration)),
    }));

    const energyRow = rows.find(r =>
      r.component.toLowerCase().includes('energy') && r.unit.toLowerCase() === 'kcal'
    );
    const energyKcal = energyRow
      ? parseFloat(String(energyRow.concentration))
      : nutrients.reduce((s, n) => s + n.concentration * (ENERGY_FACTORS[n.component] ?? 0), 0);

    setLoadingNutrients(null);
    setSelectedFoods(prev => [...prev, { option: opt, weight: 100, nutrients, energyKcal }]);
  }, [selectedFoods, allRows]);

  const removeFood = (key: string) => setSelectedFoods(prev => prev.filter(sf => sf.option.key !== key));
  const updateWeight = (key: string, w: number) =>
    setSelectedFoods(prev => prev.map(sf => sf.option.key === key ? { ...sf, weight: Math.max(1, w) } : sf));

  // ---- Filtered list: all six fields applied with AND ----
  const nq = nameQ.trim().toLowerCase();
  const cq = countryQ.trim().toLowerCase();
  const pq = prepQ.trim().toLowerCase();
  const nuq = nutrientQ.trim().toLowerCase();
  const gq = groupQ.trim().toLowerCase();
  const sq = sciQ.trim().toLowerCase();

  const filtered = foodOptions.filter(opt => {
    if (nq && !opt.food_name.toLowerCase().includes(nq)) return false;
    if (cq && !(opt.country ?? '').toLowerCase().includes(cq)) return false;
    if (pq && !opt.preparation.toLowerCase().includes(pq)) return false;
    if (nuq && !(
      opt.components.some(c => c.toLowerCase().includes(nuq)) ||
      opt.categories.some(c => c.toLowerCase().includes(nuq))
    )) return false;
    if (gq && !(opt.food_group ?? '').toLowerCase().includes(gq)) return false;
    if (sq && !(opt.scientific_name ?? '').toLowerCase().includes(sq)) return false;
    return true;
  }).slice(0, 300);

  // ---- Nutrient totals ----
  const nutrientMap = new Map<string, { unit: string; total: number }>();
  for (const sf of selectedFoods) {
    const factor = sf.weight / 100;
    for (const n of sf.nutrients) {
      const ex = nutrientMap.get(n.component);
      if (ex) ex.total += n.concentration * factor;
      else nutrientMap.set(n.component, { unit: n.unit, total: n.concentration * factor });
    }
  }

  let totalEnergyFromMacros = 0;
  for (const [name, v] of nutrientMap) {
    const ef = ENERGY_FACTORS[name];
    if (ef) totalEnergyFromMacros += v.total * ef;
  }

  const nutrientTotals: NutrientTotal[] = [];
  for (const [name, v] of nutrientMap) {
    // Try exact match first, then via alias
    const req = requirements.find(r => r.nutrient_name === name)
      ?? requirements.find(r => r.nutrient_name === resolveReqName(name));
    const parsed = req ? parseRdi(req.recommendation_text, name, v.unit, weightKg, derKcal) : null;
    const rdi = parsed?.rdi ?? req?.recommended_daily_intake ?? 0;
    const rdiLabel = parsed?.label ?? req?.recommendation_text ?? '';
    const pctOfRdi = rdi > 0 ? (v.total / rdi) * 100 : 0;
    const status: AdequacyStatus | null = rdi > 0
      ? getAdequacyStatus(v.total, rdi, req?.recommendation_text ?? null)
      : null;

    const ef = ENERGY_FACTORS[name];
    const energyKcal = ef ? v.total * ef : undefined;
    const pctOfTotalEnergy = energyKcal !== undefined && totalEnergyFromMacros > 0
      ? (energyKcal / totalEnergyFromMacros) * 100 : undefined;

    nutrientTotals.push({
      name, unit: v.unit, total: v.total,
      rdi, rdiLabel,
      recommendation_text: req?.recommendation_text ?? null,
      remark: req?.remark ?? null,
      status, pctOfRdi, energyKcal, pctOfTotalEnergy,
    });
  }

  const MACRO_ORDER = ['Protein', 'Proteins', 'Fat', 'Fats', 'Lipids', 'Fats (Lipids)', 'Carbohydrate', 'Carbohydrates', 'Fibre', 'Dietary fibre', 'Dietary Fiber'];
  nutrientTotals.sort((a, b) => {
    const ai = MACRO_ORDER.indexOf(a.name), bi = MACRO_ORDER.indexOf(b.name);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1; if (bi !== -1) return 1;
    return a.name.localeCompare(b.name);
  });

  const totalEnergyKcal = selectedFoods.reduce((s, sf) => s + (sf.weight / 100) * sf.energyKcal, 0);
  const hasSelection = selectedFoods.length > 0;
  const hasAnyQuery = nq || cq || pq || nuq || gq || sq;

  // ---- Food suggestions for deficient nutrients ----
  const deficientNutrients = nutrientTotals.filter(
    n => n.status === 'low' || n.status === 'inadequate'
  );
  const showSuggestionsPanel = deficientNutrients.length > 0 && allRows.length > 0 && hasSelection;

  // For each deficient nutrient, find the top 3 foods from allRows with the highest concentration
  interface FoodSuggestion {
    food_name: string;
    concentration: number;
    unit: string;
  }
  interface NutrientSuggestion {
    nutrientName: string;
    status: AdequacyStatus;
    foods: FoodSuggestion[];
  }

  const nutrientSuggestions: NutrientSuggestion[] = deficientNutrients.map(n => {
    const candidates = allRows
      .filter(row => row.component === n.name && row.concentration !== null && Number(row.concentration) > 0)
      .sort((a, b) => Number(b.concentration) - Number(a.concentration));

    // De-duplicate by food_name, taking the highest concentration per food
    const seen = new Set<string>();
    const unique: FoodRow[] = [];
    for (const row of candidates) {
      if (!seen.has(row.food_name)) {
        seen.add(row.food_name);
        unique.push(row);
      }
      if (unique.length >= 3) break;
    }

    return {
      nutrientName: n.name,
      status: n.status as AdequacyStatus,
      foods: unique.map(row => ({
        food_name: row.food_name,
        concentration: Number(row.concentration),
        unit: row.unit,
      })),
    };
  });

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-teal-100 rounded-xl flex items-center justify-center">
            <FlaskConical className="w-5 h-5 text-teal-600" />
          </div>
          <div className="text-left">
            <h2 className="text-lg font-semibold text-gray-900">Food Nutrient Analysis</h2>
            <p className="text-sm text-gray-500">
              {hasSelection
                ? `${selectedFoods.length} food${selectedFoods.length > 1 ? 's' : ''} · ${Math.round(totalEnergyKcal)} kcal`
                : 'Select foods to analyse nutrient content'}
            </p>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
      </button>

      {expanded && (
        <div className="border-t border-gray-100 p-5 space-y-4">
          {/* Info */}
          <div className="bg-teal-50 border border-teal-100 rounded-lg p-3 flex gap-2 text-sm text-teal-800">
            <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <p>
              Amounts are per 100 g edible portion. Adjust weight to scale nutrients.
              RDIs in mg/kg body weight and % of total energy are auto-calculated from your saved profile.
            </p>
          </div>

          {(!weightKg || !derKcal) && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800 flex gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>
                {!weightKg && !derKcal
                  ? 'Save your Personal Daily Energy Requirement profile above to enable weight-based and energy-based RDI calculations.'
                  : !weightKg
                  ? 'Body weight not found in your energy profile — weight-based RDIs cannot be calculated.'
                  : 'DER not calculated — energy-based RDIs will not be shown.'}
              </span>
            </div>
          )}

          {/* Search — 6 independent fields in a 3-column grid on sm+ */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              Search Foods — fill any combination of fields
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <SearchField
                icon={<Search className="w-3.5 h-3.5" />}
                label="Food group"
                placeholder="e.g. Cereals, Legumes, Dairy..."
                value={groupQ}
                onChange={setGroupQ}
              />
              <SearchField
                icon={<Search className="w-3.5 h-3.5" />}
                label="Food name"
                placeholder="e.g. Bread, Rice, Yam..."
                value={nameQ}
                onChange={setNameQ}
              />
              <SearchField
                icon={<Search className="w-3.5 h-3.5" />}
                label="Scientific name"
                placeholder="e.g. Oryza sativa, Zea mays..."
                value={sciQ}
                onChange={setSciQ}
              />
              <SearchField
                icon={<Search className="w-3.5 h-3.5" />}
                label="Country"
                placeholder="e.g. Nigeria, Ghana..."
                value={countryQ}
                onChange={setCountryQ}
              />
              <SearchField
                icon={<Search className="w-3.5 h-3.5" />}
                label="Preparation method"
                placeholder="Food form or description, e.g. boiled, raw..."
                value={prepQ}
                onChange={setPrepQ}
              />
              <SearchField
                icon={<Search className="w-3.5 h-3.5" />}
                label="Nutrient / category"
                placeholder="e.g. Carbohydrates, Protein, Vitamins..."
                value={nutrientQ}
                onChange={setNutrientQ}
              />
            </div>
          </div>

          {/* Scrollable food list */}
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="overflow-y-auto max-h-56">
              {filtered.length === 0 ? (
                <div className="p-4 text-sm text-gray-400 text-center">
                  {hasAnyQuery ? 'No foods match your search criteria.' : 'Loading foods...'}
                </div>
              ) : (
                filtered.map(opt => {
                  const alreadyAdded = selectedFoods.some(sf => sf.option.key === opt.key);
                  return (
                    <button
                      key={opt.key}
                      onClick={() => !alreadyAdded && addFood(opt)}
                      disabled={alreadyAdded}
                      className={`w-full flex items-start justify-between px-4 py-2.5 text-left border-b border-gray-50 last:border-0 transition-colors
                        ${alreadyAdded ? 'bg-teal-50 cursor-default' : 'hover:bg-teal-50 cursor-pointer'}`}
                    >
                      <div className="min-w-0">
                        <div className={`text-sm font-medium truncate ${alreadyAdded ? 'text-teal-700' : 'text-gray-900'}`}>
                          {opt.food_name}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5 flex flex-wrap gap-x-2">
                          <span>{opt.food_group}</span>
                          {opt.country && <span>· {opt.country}</span>}
                          {opt.preparation && <span>· {opt.preparation}</span>}
                          {opt.scientific_name && <span>· <em>{opt.scientific_name}</em></span>}
                        </div>
                      </div>
                      {loadingNutrients === opt.key ? (
                        <div className="w-4 h-4 border-2 border-teal-400 border-t-transparent rounded-full animate-spin ml-2 mt-0.5 flex-shrink-0" />
                      ) : alreadyAdded ? (
                        <span className="text-xs text-teal-600 font-medium ml-2 flex-shrink-0 mt-0.5">Added</span>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
            <div className="px-4 py-1.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
              <span className="text-xs text-gray-400">
                {filtered.length} result{filtered.length !== 1 ? 's' : ''}
                {filtered.length === 300 && ' · refine to see more'}
              </span>
              {hasAnyQuery && (
                <button
                  onClick={() => {
                    setNameQ(''); setCountryQ(''); setPrepQ(''); setNutrientQ('');
                    setGroupQ(''); setSciQ('');
                  }}
                  className="text-xs text-teal-600 hover:text-teal-800 flex items-center gap-1"
                >
                  <X className="w-3 h-3" /> Clear all
                </button>
              )}
              {loadingFoods && <div className="w-3.5 h-3.5 border-2 border-teal-400 border-t-transparent rounded-full animate-spin" />}
            </div>
          </div>

          {/* Selected foods */}
          {selectedFoods.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-700">Selected Foods</h3>
              {selectedFoods.map(sf => {
                const energyKcal = (sf.weight / 100) * sf.energyKcal;
                return (
                  <div key={sf.option.key} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">{sf.option.food_name}</div>
                      <div className="text-xs text-gray-500">{sf.option.food_group} · {Math.round(energyKcal)} kcal</div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <input
                        type="number" min={1} step={5} value={sf.weight}
                        onChange={e => updateWeight(sf.option.key, parseFloat(e.target.value) || 1)}
                        className="w-20 px-2 py-1 text-sm border border-gray-300 rounded-lg text-center focus:ring-2 focus:ring-teal-500"
                      />
                      <span className="text-xs text-gray-500">g</span>
                    </div>
                    <button onClick={() => removeFood(sf.option.key)}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Analysis results */}
          {hasSelection && nutrientTotals.length > 0 && (
            <div className="space-y-4">
              {/* Energy summary */}
              <div className="bg-gradient-to-r from-teal-50 to-cyan-50 border border-teal-100 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Flame className="w-4 h-4 text-teal-600" />
                  <span className="text-sm font-semibold text-teal-800">Energy Summary</span>
                </div>
                {(() => {
                  const carbN = nutrientTotals.find(n => n.name === 'Carbohydrates' || n.name === 'Carbohydrate');
                  const protN = nutrientTotals.find(n => n.name === 'Proteins' || n.name === 'Protein');
                  const fatN  = nutrientTotals.find(n => n.name === 'Fats' || n.name === 'Fat' || n.name === 'Fats (Lipids)' || n.name === 'Lipids');
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <EnergyStat
                        label="Total Energy"
                        value={`${Math.round(totalEnergyKcal)} kcal`}
                        sub={`${Math.round(totalEnergyKcal * KCAL_TO_KJ)} kJ`}
                      />
                      <EnergyStat
                        label="% of DER"
                        value={derKcal ? `${Math.round((totalEnergyKcal / derKcal) * 100)}%` : '—'}
                        sub={derKcal ? `DER: ${Math.round(derKcal)} kcal` : 'No DER saved'}
                        highlight={!!derKcal && (totalEnergyKcal / derKcal) >= 0.9 && (totalEnergyKcal / derKcal) <= 1.1}
                      />
                      <EnergyStat
                        label="Carbohydrates energy"
                        value={carbN?.pctOfTotalEnergy !== undefined ? `${Math.round(carbN.pctOfTotalEnergy)}%` : '—'}
                        sub={carbN?.energyKcal !== undefined ? `${Math.round(carbN.energyKcal)} kcal` : 'No data'}
                      />
                      <EnergyStat
                        label="Proteins energy"
                        value={protN?.pctOfTotalEnergy !== undefined ? `${Math.round(protN.pctOfTotalEnergy)}%` : '—'}
                        sub={protN?.energyKcal !== undefined ? `${Math.round(protN.energyKcal)} kcal` : 'No data'}
                      />
                      <EnergyStat
                        label="Fats energy"
                        value={fatN?.pctOfTotalEnergy !== undefined ? `${Math.round(fatN.pctOfTotalEnergy)}%` : '—'}
                        sub={fatN?.energyKcal !== undefined ? `${Math.round(fatN.energyKcal)} kcal` : 'No data'}
                      />
                    </div>
                  );
                })()}
              </div>

              {/* Nutrient table */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-1">Nutrient Breakdown vs. Recommended Daily Intake</h3>
                <p className="text-xs text-gray-400 mb-3">
                  Intake = ∑ (weight / 100) × concentration.
                  {weightKg && <> Weight: <strong>{weightKg} kg</strong>.</>}
                  {derKcal && <> DER: <strong>{Math.round(derKcal)} kcal/day</strong>.</>}
                </p>

                {/* Foods to Address Deficiencies panel */}
                {showSuggestionsPanel && (
                  <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 overflow-hidden">
                    <button
                      onClick={() => setSuggestionsOpen(o => !o)}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-amber-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                        <span className="text-sm font-semibold text-amber-800">Foods to Address Deficiencies</span>
                        <span className="text-xs text-amber-600 bg-amber-100 border border-amber-200 rounded-full px-2 py-0.5">
                          {deficientNutrients.length} nutrient{deficientNutrients.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                      {suggestionsOpen
                        ? <ChevronUp className="w-4 h-4 text-amber-500" />
                        : <ChevronDown className="w-4 h-4 text-amber-500" />
                      }
                    </button>

                    {suggestionsOpen && (
                      <div className="px-4 pb-4 pt-1 space-y-3">
                        <p className="text-xs text-amber-700">
                          Top 3 foods by concentration per 100 g that can help meet each deficient nutrient.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {nutrientSuggestions.map(ns => (
                            <div key={ns.nutrientName} className="flex gap-3 items-start">
                              {/* Left: deficient nutrient badge */}
                              <div className="flex-shrink-0 mt-0.5">
                                <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border
                                  ${ns.status === 'inadequate'
                                    ? 'bg-red-100 border-red-300 text-red-700'
                                    : 'bg-yellow-100 border-yellow-300 text-yellow-700'
                                  }`}
                                >
                                  {ns.status === 'inadequate'
                                    ? <AlertCircle className="w-3 h-3" />
                                    : <AlertTriangle className="w-3 h-3" />
                                  }
                                  {ns.nutrientName}
                                </span>
                              </div>
                              {/* Right: food suggestions */}
                              <ul className="flex-1 space-y-0.5">
                                {ns.foods.length === 0 ? (
                                  <li className="text-xs text-amber-600 italic">No data available</li>
                                ) : ns.foods.map(f => (
                                  <li key={f.food_name} className="text-xs text-gray-700 flex items-baseline gap-1">
                                    <span className="text-amber-500 flex-shrink-0">•</span>
                                    <span className="font-medium">{f.food_name}</span>
                                    <span className="text-gray-400 flex-shrink-0">
                                      —{' '}
                                      {f.concentration < 1
                                        ? f.concentration.toFixed(3)
                                        : f.concentration < 10
                                        ? f.concentration.toFixed(2)
                                        : Math.round(f.concentration)}{' '}
                                      {f.unit}/100 g
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                  {nutrientTotals.map(n => {
                    const cfg = n.status ? STATUS_CFG[n.status] : null;
                    return (
                      <div
                        key={n.name}
                        className={`rounded-lg border px-4 py-3 ${cfg ? `${cfg.bg} ${cfg.border}` : 'bg-gray-50 border-gray-200'}`}
                      >
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            {cfg?.icon ?? <span className="w-3.5 h-3.5 inline-block" />}
                            <span className="text-sm font-semibold text-gray-900">{n.name}</span>
                            {n.pctOfTotalEnergy !== undefined && (
                              <span className="text-xs text-gray-500 bg-white rounded-full px-2 py-0.5 border border-gray-200">
                                {Math.round(n.pctOfTotalEnergy)}% of energy
                              </span>
                            )}
                          </div>
                          {cfg && (
                            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white border ${cfg.border} ${cfg.color}`}>
                              {cfg.label}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                          <span className="font-semibold text-gray-900">
                            {n.total < 1 ? n.total.toFixed(3) : n.total < 10 ? n.total.toFixed(2) : Math.round(n.total)} {n.unit}
                          </span>
                          {n.rdiLabel && (
                            <span className="text-gray-500 text-xs">/ RDI: {n.rdiLabel}</span>
                          )}
                          {n.rdi > 0 && (
                            <span className={`text-xs font-semibold ${
                              n.status === 'adequate' ? 'text-green-600' :
                              n.status === 'excess' ? 'text-orange-600' :
                              n.status === 'low' ? 'text-yellow-600' : 'text-red-600'
                            }`}>{Math.round(n.pctOfRdi)}%</span>
                          )}
                          {n.remark && <span className="text-xs text-gray-400 italic">({n.remark})</span>}
                        </div>

                        {n.rdi > 0 && n.status !== null && (
                          <div className="mt-2 w-full bg-white rounded-full h-1.5 border border-gray-200">
                            <div
                              className={`h-1.5 rounded-full transition-all duration-500 ${
                                n.status === 'adequate' ? 'bg-green-500' :
                                n.status === 'excess' ? 'bg-orange-500' :
                                n.status === 'low' ? 'bg-yellow-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${Math.min(n.pctOfRdi, 100)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {!hasSelection && (
            <div className="text-center py-8 text-gray-400">
              <FlaskConical className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">Search and select foods above to see their nutrient profile compared to daily requirements.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SearchField({
  label, placeholder, value, onChange, icon,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-500">{label}</label>
      <div className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg focus-within:ring-2 focus-within:ring-teal-500 focus-within:border-teal-500 bg-white">
        <span className="text-gray-400 flex-shrink-0">{icon}</span>
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          className="flex-1 outline-none text-sm bg-transparent min-w-0"
        />
        {value && (
          <button onClick={() => onChange('')} className="text-gray-400 hover:text-gray-600 flex-shrink-0">
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

function EnergyStat({ label, value, sub, highlight }: { label: string; value: string; sub: string; highlight?: boolean }) {
  return (
    <div className={`rounded-lg p-3 text-center ${highlight ? 'bg-green-100' : 'bg-white'} border border-teal-100`}>
      <div className="text-xs text-gray-500 mb-0.5">{label}</div>
      <div className={`text-lg font-bold ${highlight ? 'text-green-700' : 'text-gray-900'}`}>{value}</div>
      <div className="text-xs text-gray-400">{sub}</div>
    </div>
  );
}
