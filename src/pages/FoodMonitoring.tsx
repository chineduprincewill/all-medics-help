import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import {
  Plus, TrendingUp, AlertCircle, CheckCircle,
  AlertTriangle, ArrowLeft, ChevronDown, ChevronUp, X, Calendar, Search,
  ShoppingCart, UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { format, subDays, startOfDay, endOfDay, isToday, isYesterday } from 'date-fns';
import EnergyCalculator from '../components/EnergyCalculator';
import EnergyIntakeComparison from '../components/EnergyIntakeComparison';
import FoodNutrientAnalysis from '../components/FoodNutrientAnalysis';

// Atwater energy factors (kcal per gram)
const ATWATER: Record<string, number> = {
  proteins: 4, protein: 4,
  carbohydrates: 4, carbohydrate: 4,
  fats: 9, fat: 9, 'fats (lipids)': 9, lipids: 9,
  fibers: 2, fibre: 2, fiber: 2, 'dietary fibre': 2, 'dietary fiber': 2,
  alcohol: 7,
};

function calcEnergyKcal(
  nutrients: { component: string; concentration: number }[],
  weightGrams: number,
): number {
  return nutrients.reduce((sum, n) => {
    const factor = ATWATER[n.component.toLowerCase()] ?? 0;
    return sum + (weightGrams / 100) * n.concentration * factor;
  }, 0);
}

interface FoodLog {
  id: string;
  food_item_id: string | null;
  food_name: string | null;
  consumed_at: string;
  meal_type: string;
  weight_grams: number;
  energy_kcal: number;
}

interface NutrientAnalysis {
  nutrient_name: string;
  nutrient_unit: string;
  total_intake: number;
  recommended_daily_intake: number;
  adequacy_percentage: number | null;
  adequacy_status: string;
}

interface FoodOption {
  id: string;
  food_name: string;
  food_group: string;
  macros: { component: string; concentration: number }[];
}

const LOGS_PAGE_SIZE = 10;

export default function FoodMonitoring() {
  const navigate = useNavigate();

  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [nutrientAnalysis, setNutrientAnalysis] = useState<NutrientAnalysis[]>([]);
  const [foodOptions, setFoodOptions] = useState<FoodOption[]>([]);

  const today = new Date();
  const [startDate, setStartDate] = useState(format(subDays(today, 6), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(today, 'yyyy-MM-dd'));

  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [derKcal, setDerKcal] = useState<number | null>(null);
  const [weightKg, setWeightKg] = useState<number | null>(null);
  const [logsPage, setLogsPage] = useState(1);
  const [nutrientExpanded, setNutrientExpanded] = useState(true);
  const [foodSearch, setFoodSearch] = useState('');
  const [foodDropdownOpen, setFoodDropdownOpen] = useState(false);

  const [newLog, setNewLog] = useState({
    food_item_id: '',
    food_name: '',
    meal_type: 'breakfast',
    weight_grams: 100,
    consumed_at: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  });

  // Derived date objects — computed fresh from string state to avoid stale closure issues
  const dateStart = useMemo(() => startOfDay(new Date(startDate + 'T00:00:00')), [startDate]);
  const dateEnd = useMemo(() => endOfDay(new Date(endDate + 'T00:00:00')), [endDate]);

  const daysInRange = useMemo(
    () => Math.max(Math.ceil((dateEnd.getTime() - dateStart.getTime()) / (1000 * 60 * 60 * 24)), 1),
    [dateStart, dateEnd],
  );

  useEffect(() => {
    if (new Date(startDate) > new Date(endDate)) return;
    // Pass fresh date objects directly to avoid stale closure
    const ds = startOfDay(new Date(startDate + 'T00:00:00'));
    const de = endOfDay(new Date(endDate + 'T00:00:00'));
    loadData(ds, de);
    setLogsPage(1);
  }, [startDate, endDate]);

  const loadData = async (ds: Date = dateStart, de: Date = dateEnd) => {
    setLoading(true);
    await Promise.all([loadFoodLogs(ds, de), loadNutrientAnalysis(ds, de), loadFoodOptions()]);
    setLoading(false);
  };

  const loadFoodLogs = async (ds: Date = dateStart, de: Date = dateEnd) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: logs, error } = await supabase
        .from('user_food_logs')
        .select('id, food_item_id, food_name, consumed_at, meal_type, weight_grams')
        .eq('user_id', user.id)
        .gte('consumed_at', ds.toISOString())
        .lte('consumed_at', de.toISOString())
        .order('consumed_at', { ascending: false });

      if (error) throw error;

      // Batch-fetch macro concentrations for energy calculation
      const names = [...new Set((logs || []).map(l => l.food_name).filter(Boolean) as string[])];
      const macroMap = new Map<string, { component: string; concentration: number }[]>();

      if (names.length > 0) {
        const { data: macroRows } = await supabase
          .from('food_composition')
          .select('food_name, component, concentration')
          .in('food_name', names)
          .in('component', ['Proteins', 'Carbohydrates', 'Fats', 'Fibers', 'Alcohol']);

        for (const row of macroRows || []) {
          if (!macroMap.has(row.food_name)) macroMap.set(row.food_name, []);
          macroMap.get(row.food_name)!.push({
            component: row.component,
            concentration: parseFloat(row.concentration) || 0,
          });
        }
      }

      setFoodLogs(
        (logs || []).map(log => ({
          ...log,
          weight_grams: parseFloat(String(log.weight_grams)),
          energy_kcal: calcEnergyKcal(
            log.food_name ? (macroMap.get(log.food_name) ?? []) : [],
            parseFloat(String(log.weight_grams)),
          ),
        })),
      );
    } catch (err) {
      console.error(err);
      toast.error('Failed to load food logs');
    }
  };

  const loadNutrientAnalysis = async (ds: Date = dateStart, de: Date = dateEnd) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase.rpc('calculate_nutrient_intake', {
        p_user_id: user.id,
        p_start_date: ds.toISOString(),
        p_end_date: de.toISOString(),
      });

      if (error) throw error;
      setNutrientAnalysis(data || []);
    } catch (err: any) {
      console.error('Nutrient analysis error:', err);
    }
  };

  const loadFoodOptions = async () => {
    try {
      // Paginate to bypass Supabase's default 1000-row limit
      const PAGE = 1000;
      let allRows: any[] = [];
      let from = 0;
      while (true) {
        const { data, error } = await supabase
          .from('food_composition')
          .select('id, food_name, food_group, component, concentration')
          .in('component', ['Proteins', 'Carbohydrates', 'Fats', 'Fibers', 'Alcohol'])
          .order('food_name')
          .range(from, from + PAGE - 1);
        if (error) throw error;
        allRows = allRows.concat(data || []);
        if (!data || data.length < PAGE) break;
        from += PAGE;
      }

      const map = new Map<string, FoodOption>();
      for (const row of allRows) {
        if (!map.has(row.food_name)) {
          map.set(row.food_name, {
            id: row.id,
            food_name: row.food_name,
            food_group: row.food_group,
            macros: [],
          });
        }
        map.get(row.food_name)!.macros.push({
          component: row.component,
          concentration: parseFloat(row.concentration) || 0,
        });
      }

      setFoodOptions(Array.from(map.values()).sort((a, b) => a.food_name.localeCompare(b.food_name)));
    } catch {
      toast.error('Failed to load food items');
    }
  };

  const handleAddFoodLog = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('user_food_logs')
        .insert([{
          user_id: user.id,
          food_item_id: newLog.food_item_id || null,
          food_name: newLog.food_name || null,
          meal_type: newLog.meal_type,
          weight_grams: newLog.weight_grams,
          consumed_at: newLog.consumed_at,
        }]);

      if (error) throw error;

      toast.success('Food logged successfully');
      setShowAddModal(false);
      setNewLog({
        food_item_id: '',
        food_name: '',
        meal_type: 'breakfast',
        weight_grams: 100,
        consumed_at: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
      });
      await loadData();
    } catch {
      toast.error('Failed to log food');
    }
  };

  const handleFoodSelect = (foodId: string) => {
    const opt = foodOptions.find(f => f.id === foodId);
    setNewLog(prev => ({
      ...prev,
      food_item_id: foodId,
      food_name: opt?.food_name ?? '',
    }));
  };

  const handleDeleteLog = async (logId: string) => {
    try {
      const { error } = await supabase.from('user_food_logs').delete().eq('id', logId);
      if (error) throw error;
      toast.success('Food log deleted');
      await loadData();
    } catch {
      toast.error('Failed to delete log');
    }
  };

  const setQuickRange = (days: number) => {
    setStartDate(format(subDays(new Date(), days - 1), 'yyyy-MM-dd'));
    setEndDate(format(new Date(), 'yyyy-MM-dd'));
  };

  // ── Derived values (all hooks unconditionally above any early return) ──

  const totalEnergy = useMemo(
    () => foodLogs.reduce((sum, l) => sum + l.energy_kcal, 0),
    [foodLogs],
  );

  const avgDailyEnergy = totalEnergy / daysInRange;

  const selectedFoodOption = useMemo(
    () => foodOptions.find(f => f.id === newLog.food_item_id),
    [foodOptions, newLog.food_item_id],
  );

  const filteredFoodOptions = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    if (!q) return foodOptions;
    return foodOptions.filter(
      f => f.food_name.toLowerCase().includes(q) || f.food_group.toLowerCase().includes(q),
    );
  }, [foodOptions, foodSearch]);

  const estimatedLogKcal = useMemo(
    () => (selectedFoodOption ? calcEnergyKcal(selectedFoodOption.macros, newLog.weight_grams) : 0),
    [selectedFoodOption, newLog.weight_grams],
  );

  const pagedGroups = useMemo(() => {
    const paged = foodLogs.slice(0, logsPage * LOGS_PAGE_SIZE);
    const groups = new Map<string, FoodLog[]>();
    for (const log of paged) {
      const key = format(new Date(log.consumed_at), 'yyyy-MM-dd');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(log);
    }
    return Array.from(groups.entries()).map(([date, logs]) => {
      const d = new Date(date + 'T12:00:00');
      return {
        date,
        label: isToday(d) ? 'Today' : isYesterday(d) ? 'Yesterday' : format(d, 'MMM d, yyyy'),
        logs,
        dayEnergy: logs.reduce((s, l) => s + l.energy_kcal, 0),
      };
    });
  }, [foodLogs, logsPage]);

  const totalPages = Math.ceil(foodLogs.length / LOGS_PAGE_SIZE);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'adequate': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'borderline': return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      case 'deficient':
      case 'inadequate': return <AlertCircle className="w-4 h-4 text-red-600" />;
      case 'excessive': return <AlertCircle className="w-4 h-4 text-orange-600" />;
      default: return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'adequate': return 'bg-green-100 text-green-800';
      case 'borderline': return 'bg-yellow-100 text-yellow-800';
      case 'deficient':
      case 'inadequate': return 'bg-red-100 text-red-800';
      case 'excessive': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // ── Render ──

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  const dateRangeInvalid = new Date(startDate) > new Date(endDate);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <button
        onClick={() => navigate('/self-care')}
        className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to Dashboard
      </button>

      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Nutrition and Dietary Monitoring</h1>
          <p className="text-sm text-gray-500 italic mt-1">
            &ldquo;Let food be thy medicine.&rdquo; &mdash; Hippocrates
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Log Food
        </button>
      </div>

      {/* Date Range Filter */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-500 flex-shrink-0" />
            <span className="text-sm font-semibold text-gray-700">Date Range</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex flex-col">
              <label className="text-xs text-gray-500 mb-1">From</label>
              <input
                type="date"
                value={startDate}
                max={endDate}
                onChange={e => setStartDate(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <span className="text-gray-400 mt-4">&ndash;</span>
            <div className="flex flex-col">
              <label className="text-xs text-gray-500 mb-1">To</label>
              <input
                type="date"
                value={endDate}
                min={startDate}
                max={format(new Date(), 'yyyy-MM-dd')}
                onChange={e => setEndDate(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {dateRangeInvalid && (
            <p className="text-xs text-red-600 self-end mb-1">Start date must be before end date.</p>
          )}

          <div className="flex items-end gap-2 ml-auto flex-wrap">
            <span className="text-xs text-gray-400 self-end mb-1.5">Quick:</span>
            {[
              { label: 'Today', days: 1 },
              { label: '7 days', days: 7 },
              { label: '14 days', days: 14 },
              { label: '30 days', days: 30 },
              { label: '90 days', days: 90 },
            ].map(p => {
              const isActive =
                startDate === format(subDays(new Date(), p.days - 1), 'yyyy-MM-dd') &&
                endDate === format(new Date(), 'yyyy-MM-dd');
              return (
                <button
                  key={p.label}
                  onClick={() => setQuickRange(p.days)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-4 text-xs text-gray-500 border-t border-gray-100 pt-3">
          <span>{format(dateStart, 'MMM d, yyyy')} &ndash; {format(dateEnd, 'MMM d, yyyy')}</span>
          <span className="text-gray-300">|</span>
          <span>{daysInRange} day{daysInRange !== 1 ? 's' : ''}</span>
          <span className="text-gray-300">|</span>
          <span>{foodLogs.length} meal{foodLogs.length !== 1 ? 's' : ''} logged</span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-3 mb-1">
            <TrendingUp className="w-5 h-5 text-green-600" />
            <span className="text-sm font-semibold text-gray-600">Total Energy</span>
          </div>
          <div className="text-3xl font-bold text-gray-900">{Math.round(totalEnergy)} kcal</div>
          <div className="text-sm text-gray-400 mt-0.5">{Math.round(totalEnergy * 4.184)} kJ total</div>
          <div className="text-sm text-gray-500 mt-1">~{Math.round(avgDailyEnergy)} kcal/day avg</div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-3 mb-1">
            <CheckCircle className="w-5 h-5 text-blue-600" />
            <span className="text-sm font-semibold text-gray-600">Meals Logged</span>
          </div>
          <div className="text-3xl font-bold text-gray-900">{foodLogs.length}</div>
          <div className="text-sm text-gray-500 mt-1">
            {(foodLogs.length / daysInRange).toFixed(1)} meals/day avg
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-3 mb-1">
            <Calendar className="w-5 h-5 text-orange-500" />
            <span className="text-sm font-semibold text-gray-600">Period</span>
          </div>
          <div className="text-xl font-bold text-gray-900">{daysInRange} days</div>
          <div className="text-sm text-gray-500 mt-1">
            {format(dateStart, 'MMM d')} &ndash; {format(dateEnd, 'MMM d, yyyy')}
          </div>
        </div>
      </div>

      {/* DER Calculator */}
      <div className="mb-6">
        <EnergyCalculator onDerChange={setDerKcal} onWeightChange={setWeightKg} />
      </div>

      {/* Energy Balance */}
      <div className="mb-8">
        <EnergyIntakeComparison intakeKcal={totalEnergy} derKcal={derKcal} daysInRange={daysInRange} />
      </div>

      {/* Food Nutrient Analysis */}
      <div className="mb-6">
        <FoodNutrientAnalysis derKcal={derKcal} weightKg={weightKg} />
      </div>

      {/* Nutrient Intake Analysis + Recent Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">

        {/* Nutrient Intake Analysis */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <button
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
            onClick={() => setNutrientExpanded(e => !e)}
          >
            <div className="text-left">
              <h2 className="text-lg font-semibold text-gray-900">Nutrient Intake Analysis</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Average daily intake from logged meals in selected period vs. daily targets
              </p>
            </div>
            {nutrientExpanded
              ? <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0 ml-2" />
              : <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0 ml-2" />}
          </button>

          {nutrientExpanded && (
            <div className="px-6 pb-6">
              {nutrientAnalysis.length === 0 ? (
                <div className="text-center py-10">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm text-gray-500">No nutrient data for this period.</p>
                  <p className="text-xs text-gray-400 mt-1">Log meals to see breakdown vs. daily targets.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {nutrientAnalysis.map((n, i) => {
                    const avgIntake = n.total_intake / daysInRange;
                    const displayPct = n.recommended_daily_intake > 0
                      ? (avgIntake / n.recommended_daily_intake) * 100
                      : (n.adequacy_percentage ?? 0);
                    return (
                      <div key={i} className="border-l-4 border-gray-100 pl-3 py-1.5">
                        <div className="flex items-center justify-between mb-1 flex-wrap gap-1">
                          <div className="flex items-center gap-1.5">
                            {getStatusIcon(n.adequacy_status)}
                            <span className="font-medium text-sm text-gray-900">{n.nutrient_name}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(n.adequacy_status)}`}>
                            {n.adequacy_status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs flex-wrap">
                          <span className="font-semibold text-gray-800">
                            {avgIntake < 0.1
                              ? avgIntake.toFixed(3)
                              : avgIntake < 10
                              ? avgIntake.toFixed(2)
                              : Math.round(avgIntake)} {n.nutrient_unit}/day
                          </span>
                          {n.recommended_daily_intake > 0 && (
                            <>
                              <span className="text-gray-300">/</span>
                              <span className="text-gray-400">
                                RDI: {n.recommended_daily_intake.toFixed(1)} {n.nutrient_unit}
                              </span>
                              <span className={`font-bold ${
                                displayPct >= 100 ? 'text-green-600' :
                                displayPct >= 70  ? 'text-yellow-600' : 'text-red-600'
                              }`}>{Math.round(displayPct)}%</span>
                            </>
                          )}
                        </div>
                        {n.recommended_daily_intake > 0 && (
                          <div className="mt-1.5 w-full bg-gray-100 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-all duration-500 ${
                                displayPct >= 100 ? 'bg-green-500' :
                                displayPct >= 70  ? 'bg-yellow-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${Math.min(displayPct, 100)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Recent Food Logs */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Food Logs</h2>
            {foodLogs.length > 0 && (
              <span className="text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded-lg">
                {foodLogs.length} entries &middot; {Math.round(totalEnergy)} kcal total
              </span>
            )}
          </div>

          {foodLogs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10">
              <Calendar className="w-8 h-8 mb-2 text-gray-200" />
              <p className="text-sm text-gray-500">No food logs for this period.</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="mt-3 text-xs text-blue-600 hover:underline"
              >
                Log your first meal
              </button>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto space-y-5 max-h-[500px] pr-1">
                {pagedGroups.map(group => (
                  <div key={group.date}>
                    <div className="flex items-center justify-between mb-2 sticky top-0 bg-white py-1 z-10 border-b border-gray-50">
                      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        {group.label}
                      </span>
                      <span className="text-xs text-gray-400">{Math.round(group.dayEnergy)} kcal</span>
                    </div>
                    <div className="space-y-2">
                      {group.logs.map(log => (
                        <div
                          key={log.id}
                          className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
                        >
                          <span className="mt-0.5 px-1.5 py-0.5 text-xs bg-blue-50 text-blue-600 rounded capitalize flex-shrink-0">
                            {log.meal_type}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm text-gray-900 truncate">
                              {log.food_name ?? 'Unknown food'}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5">
                              {log.weight_grams}g &middot;{' '}
                              <span className="font-medium text-gray-700">
                                {Math.round(log.energy_kcal)} kcal
                              </span>
                              {' '}/ {Math.round(log.energy_kcal * 4.184)} kJ
                            </div>
                            <div className="text-xs text-gray-400 mt-0.5">
                              {format(new Date(log.consumed_at), 'h:mm a')}
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteLog(log.id)}
                            className="p-1 text-gray-300 hover:text-red-500 rounded transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0"
                            title="Delete log"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {logsPage < totalPages && (
                <button
                  onClick={() => setLogsPage(p => p + 1)}
                  className="mt-4 w-full py-2 text-sm text-blue-600 hover:text-blue-800 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
                >
                  Load more ({foodLogs.length - logsPage * LOGS_PAGE_SIZE} remaining)
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Important Notice + Action Buttons */}
      <div className="mt-4 mb-2 rounded-xl border border-amber-200 bg-amber-50 p-5">
        <div className="flex items-start gap-3 mb-4">
          <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-amber-900 mb-1">Important Notice</h3>
            <p className="text-sm text-amber-800 leading-relaxed">
              This tool provides general guidance and is not a substitute for professional nutritional advice.
              Always consult a qualified nutritionist or dietitian for accurate dietary and nutritional guidance.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => navigate('/marketplace')}
            className="flex items-center gap-3 p-4 bg-blue-50 hover:bg-blue-100 border-2 border-blue-200 hover:border-blue-400 rounded-xl transition-all group"
          >
            <ShoppingCart className="w-6 h-6 text-blue-600 flex-shrink-0" />
            <div className="text-left">
              <div className="font-semibold text-blue-900 text-sm">Find Food Products</div>
              <div className="text-xs text-blue-600">Browse health foods in the marketplace</div>
            </div>
          </button>
          <button
            onClick={() => navigate('/marketplace?filter=dietitian')}
            className="flex items-center gap-3 p-4 bg-teal-50 hover:bg-teal-100 border-2 border-teal-200 hover:border-teal-400 rounded-xl transition-all group"
          >
            <UserCheck className="w-6 h-6 text-teal-600 flex-shrink-0" />
            <div className="text-left">
              <div className="font-semibold text-teal-900 text-sm">Find a Dietitian</div>
              <div className="text-xs text-teal-600">Locate qualified nutritionists near you</div>
            </div>
          </button>
        </div>
      </div>

      {/* Data Source Citation */}
      <div className="mt-2 mb-8 px-1">
        <p className="text-xs text-gray-400 border-t border-gray-100 pt-4">
          <span className="font-medium text-gray-500">Food Composition Data Sources:</span>{' '}
          <br></br>1.  MedicsHelp Technologies - Food Composition Analysis.
          <br></br>2.  FAO/INFOODS. 2019. FAO/INFOODS Food Composition Table for Western Africa (WAFCT 2019). Rome, FAO.
        </p>
      </div>

      {/* Add Food Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-gray-900">Log Food Intake</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Searchable food picker */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Food Item
                  {foodOptions.length > 0 && (
                    <span className="ml-2 text-xs text-gray-400 font-normal">
                      ({foodOptions.length} foods available)
                    </span>
                  )}
                </label>

                {selectedFoodOption ? (
                  <div className="flex items-center gap-2 px-3 py-2 border border-blue-400 rounded-lg bg-blue-50">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {selectedFoodOption.food_name}
                      </div>
                      <div className="text-xs text-gray-500">{selectedFoodOption.food_group}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNewLog(p => ({ ...p, food_item_id: '', food_name: '' }));
                        setFoodSearch('');
                      }}
                      className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 bg-white">
                      <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <input
                        type="text"
                        placeholder="Type to search all foods..."
                        value={foodSearch}
                        onChange={e => { setFoodSearch(e.target.value); setFoodDropdownOpen(true); }}
                        onFocus={() => setFoodDropdownOpen(true)}
                        onBlur={() => setTimeout(() => setFoodDropdownOpen(false), 150)}
                        className="flex-1 outline-none text-sm bg-transparent"
                        autoComplete="off"
                      />
                      {foodSearch && (
                        <button
                          type="button"
                          onClick={() => setFoodSearch('')}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {foodDropdownOpen && (
                      <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-52 overflow-y-auto">
                        {filteredFoodOptions.length === 0 ? (
                          <div className="px-4 py-3 text-sm text-gray-400 text-center">
                            No foods match &ldquo;{foodSearch}&rdquo;
                          </div>
                        ) : (
                          filteredFoodOptions.map(food => (
                            <button
                              key={food.id}
                              type="button"
                              onMouseDown={e => e.preventDefault()}
                              onClick={() => {
                                handleFoodSelect(food.id);
                                setFoodSearch('');
                                setFoodDropdownOpen(false);
                              }}
                              className="w-full text-left px-4 py-2.5 hover:bg-blue-50 border-b border-gray-50 last:border-0 transition-colors"
                            >
                              <div className="text-sm font-medium text-gray-900 truncate">
                                {food.food_name}
                              </div>
                              <div className="text-xs text-gray-400">{food.food_group}</div>
                            </button>
                          ))
                        )}
                        {!foodSearch && (
                          <div className="px-4 py-2 text-xs text-gray-400 bg-gray-50 border-t border-gray-100 sticky bottom-0">
                            Showing all {filteredFoodOptions.length} foods &mdash; type to filter
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Meal Type</label>
                  <select
                    value={newLog.meal_type}
                    onChange={e => setNewLog({ ...newLog, meal_type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="dinner">Dinner</option>
                    <option value="snack">Snack</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Weight (g)</label>
                  <input
                    type="number"
                    min={1}
                    step={10}
                    value={newLog.weight_grams}
                    onChange={e => setNewLog({ ...newLog, weight_grams: parseFloat(e.target.value) || 100 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
              </div>

              {newLog.food_item_id && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 flex items-center justify-between">
                  <span className="text-sm text-blue-700">Estimated energy</span>
                  <span className="text-sm font-bold text-blue-800">
                    {Math.round(estimatedLogKcal)} kcal / {Math.round(estimatedLogKcal * 4.184)} kJ
                  </span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date &amp; Time</label>
                <input
                  type="datetime-local"
                  value={newLog.consumed_at}
                  onChange={e => setNewLog({ ...newLog, consumed_at: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddFoodLog}
                disabled={!newLog.food_item_id}
                className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm transition-colors"
              >
                Log Food
              </button>
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 text-sm transition-colors"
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
