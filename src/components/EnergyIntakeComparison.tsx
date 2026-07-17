import React from 'react';
import { CheckCircle, AlertTriangle, AlertCircle, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface Props {
  intakeKcal: number;
  derKcal: number | null;
  daysInRange: number;
}

type EnergyStatus = 'adequate' | 'imbalanced_excess' | 'imbalanced_low' | 'inadequate' | 'no_profile';

const KCAL_TO_KJ = 4.184;

function getStatus(intakeKcal: number, derKcal: number, daysInRange: number): EnergyStatus {
  const avgDailyIntake = intakeKcal / daysInRange;
  const ratio = avgDailyIntake / derKcal;

  if (ratio >= 0.9 && ratio <= 1.1) return 'adequate';
  if (ratio > 1.1 && ratio <= 1.3) return 'imbalanced_excess';
  if (ratio >= 0.7 && ratio < 0.9) return 'imbalanced_low';
  if (ratio > 1.3) return 'imbalanced_excess';
  return 'inadequate'; // < 70%
}

const STATUS_CONFIG: Record<EnergyStatus, {
  label: string;
  sublabel: string;
  bg: string;
  border: string;
  text: string;
  badge: string;
  icon: React.ReactNode;
  barColor: string;
}> = {
  adequate: {
    label: 'Adequate',
    sublabel: 'Your energy intake matches your daily requirement.',
    bg: 'from-green-50 to-emerald-50',
    border: 'border-green-200',
    text: 'text-green-800',
    badge: 'bg-green-100 text-green-800',
    icon: <CheckCircle className="w-6 h-6 text-green-600" />,
    barColor: 'bg-green-500',
  },
  imbalanced_excess: {
    label: 'Imbalanced — Excess',
    sublabel: 'Intake is above your daily requirement. May lead to weight gain over time.',
    bg: 'from-orange-50 to-amber-50',
    border: 'border-orange-200',
    text: 'text-orange-800',
    badge: 'bg-orange-100 text-orange-800',
    icon: <AlertTriangle className="w-6 h-6 text-orange-500" />,
    barColor: 'bg-orange-500',
  },
  imbalanced_low: {
    label: 'Imbalanced — Low',
    sublabel: 'Intake is slightly below your daily requirement. Consider increasing portion sizes.',
    bg: 'from-yellow-50 to-amber-50',
    border: 'border-yellow-200',
    text: 'text-yellow-800',
    badge: 'bg-yellow-100 text-yellow-800',
    icon: <AlertTriangle className="w-6 h-6 text-yellow-500" />,
    barColor: 'bg-yellow-500',
  },
  inadequate: {
    label: 'Inadequate',
    sublabel: 'Intake is significantly below your daily requirement. This may affect health and energy levels.',
    bg: 'from-red-50 to-rose-50',
    border: 'border-red-200',
    text: 'text-red-800',
    badge: 'bg-red-100 text-red-800',
    icon: <AlertCircle className="w-6 h-6 text-red-600" />,
    barColor: 'bg-red-500',
  },
  no_profile: {
    label: 'Profile Required',
    sublabel: '',
    bg: 'from-gray-50 to-slate-50',
    border: 'border-gray-200',
    text: 'text-gray-700',
    badge: 'bg-gray-100 text-gray-700',
    icon: <Minus className="w-6 h-6 text-gray-400" />,
    barColor: 'bg-gray-300',
  },
};

export default function EnergyIntakeComparison({ intakeKcal, derKcal, daysInRange }: Props) {
  const safeRange = Math.max(daysInRange, 1);
  const avgDailyIntakeKcal = intakeKcal / safeRange;
  const avgDailyIntakeKj = avgDailyIntakeKcal * KCAL_TO_KJ;

  const statusKey: EnergyStatus = derKcal
    ? getStatus(intakeKcal, derKcal, safeRange)
    : 'no_profile';

  const config = STATUS_CONFIG[statusKey];

  const ratio = derKcal ? avgDailyIntakeKcal / derKcal : 0;
  const barWidth = derKcal ? Math.min(ratio * 100, 130) : 0;
  const derKj = derKcal ? derKcal * KCAL_TO_KJ : null;

  const delta = derKcal ? avgDailyIntakeKcal - derKcal : null;

  return (
    <div className={`rounded-xl border bg-gradient-to-br ${config.bg} ${config.border} overflow-hidden`}>
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-start gap-3">
        <div className="mt-0.5">{config.icon}</div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h3 className="text-base font-semibold text-gray-900">Energy Balance</h3>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${config.badge}`}>
              {config.label}
            </span>
          </div>
          {statusKey !== 'no_profile' && (
            <p className={`text-sm ${config.text}`}>{config.sublabel}</p>
          )}
          {statusKey === 'no_profile' && (
            <p className="text-sm text-gray-500">
              Set up your Personal Daily Energy Requirement above to see how your intake compares.
            </p>
          )}
        </div>
      </div>

      {/* Metrics row */}
      {derKcal && (
        <div className="px-5 pb-4 space-y-4">
          {/* Bar chart */}
          <div>
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Avg. daily intake</span>
              <span className="font-medium">{Math.round(avgDailyIntakeKcal)} kcal / {Math.round(avgDailyIntakeKj)} kJ</span>
            </div>
            <div className="relative h-3 bg-white rounded-full overflow-hidden border border-gray-200">
              {/* DER reference line at 90% of bar width */}
              <div
                className="absolute top-0 h-full w-0.5 bg-gray-400 z-10"
                style={{ left: `${Math.min((derKcal / (derKcal * 1.35)) * 100, 95)}%` }}
              />
              <div
                className={`h-full rounded-full transition-all duration-700 ${config.barColor}`}
                style={{ width: `${Math.min((avgDailyIntakeKcal / (derKcal * 1.35)) * 100, 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>0</span>
              <span>DER: {Math.round(derKcal)} kcal</span>
            </div>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatTile label="Daily Intake" valueKcal={avgDailyIntakeKcal} valueKj={avgDailyIntakeKj} accent="blue" />
            <StatTile label="DER Target" valueKcal={derKcal} valueKj={derKj!} accent="gray" />
            <div className={`rounded-lg p-3 text-center ${delta !== null && delta > 0 ? 'bg-orange-100' : delta !== null && delta < 0 ? 'bg-red-100' : 'bg-green-100'}`}>
              <div className="flex items-center justify-center gap-1 mb-0.5">
                {delta !== null && delta > 0
                  ? <TrendingUp className="w-3 h-3 text-orange-600" />
                  : delta !== null && delta < 0
                  ? <TrendingDown className="w-3 h-3 text-red-600" />
                  : <CheckCircle className="w-3 h-3 text-green-600" />}
                <span className="text-xs text-gray-600 font-medium">Difference</span>
              </div>
              <div className={`text-lg font-bold tabular-nums ${delta !== null && delta > 0 ? 'text-orange-700' : delta !== null && delta < 0 ? 'text-red-700' : 'text-green-700'}`}>
                {delta !== null ? `${delta > 0 ? '+' : ''}${Math.round(delta)}` : '—'}
              </div>
              <div className="text-xs text-gray-500">kcal/day</div>
            </div>
            <div className="bg-white rounded-lg p-3 text-center border border-gray-100">
              <div className="text-xs text-gray-500 mb-0.5">% of DER</div>
              <div className={`text-lg font-bold tabular-nums ${
                ratio >= 0.9 && ratio <= 1.1 ? 'text-green-600' :
                ratio > 1.1 ? 'text-orange-600' : 'text-red-600'
              }`}>
                {Math.round(ratio * 100)}%
              </div>
              <div className="text-xs text-gray-500">coverage</div>
            </div>
          </div>

          {/* Period note */}
          {safeRange > 1 && (
            <p className="text-xs text-gray-400 text-right">
              Based on {safeRange}-day average · Total intake: {Math.round(intakeKcal)} kcal / {Math.round(intakeKcal * KCAL_TO_KJ)} kJ
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function StatTile({
  label,
  valueKcal,
  valueKj,
  accent,
}: {
  label: string;
  valueKcal: number;
  valueKj: number;
  accent: 'blue' | 'gray';
}) {
  return (
    <div className={`rounded-lg p-3 text-center ${accent === 'blue' ? 'bg-blue-50' : 'bg-white border border-gray-100'}`}>
      <div className="text-xs text-gray-500 mb-0.5">{label}</div>
      <div className={`text-lg font-bold tabular-nums ${accent === 'blue' ? 'text-blue-700' : 'text-gray-700'}`}>
        {Math.round(valueKcal)}
      </div>
      <div className="text-xs text-gray-400">{Math.round(valueKj)} kJ</div>
    </div>
  );
}
