import React, { useState, useEffect } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  Footprints, Flame, Play, Pause, Route, TrendingUp 
} from 'lucide-react';
import { MockFoodItem } from '../data/mockFoodDb';

export interface DayDataPoint {
  day: string;
  intake: number;
  burned: number;
}

interface AnalyticsAndStepTrackerProps {
  steps: number;
  stepGoal?: number;
  calorieTarget?: number;
  onStepsChange: (newSteps: number) => void;
  chartData: DayDataPoint[];
  savedFoods?: MockFoodItem[];
}

export const AnalyticsAndStepTracker: React.FC<AnalyticsAndStepTrackerProps> = ({
  steps,
  stepGoal = 10000,
  calorieTarget = 2000,
  onStepsChange,
  chartData,
  savedFoods = [],
}) => {
  const [isWalking, setIsWalking] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const stepsRef = React.useRef(steps);
  const onStepsChangeRef = React.useRef(onStepsChange);
  stepsRef.current = steps;
  onStepsChangeRef.current = onStepsChange;

  // Algorithm: 1 step = 0.04 calories burned
  const caloriesBurned = Math.round(steps * 0.04);
  const distanceKm = (steps * 0.00076).toFixed(2);
  const safeStepGoal = Math.max(500, stepGoal);
  const progressPct = Math.min(100, Math.round((steps / safeStepGoal) * 100));
  const todayIntake = savedFoods.reduce((sum, item) => sum + (Number(item.calories) || 0), 0);

  useEffect(() => {
    if (!isWalking) return;
    const intervalId = setInterval(() => {
      setSessionSeconds((s) => s + 1);
      const tickInc = Math.floor(Math.random() * 2) + 2;
      onStepsChangeRef.current(stepsRef.current + tickInc);
    }, 800);
    return () => clearInterval(intervalId);
  }, [isWalking]);

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 items-stretch">
      {/* Left Column: Step Counter & Walking Activity */}
      <div className="glyco-card rounded-3xl p-6 md:p-8 overflow-hidden flex flex-col justify-between">
        {/* Soft glow */}
        <div className="animate-aura-breathe absolute -top-16 -right-16 w-56 h-56 bg-rose-300/25 dark:bg-rose-500/15 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10">
          {/* Header & Toggle */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all ${
                isWalking 
                  ? 'bg-rose-500 text-white glow-cta-rose' 
                  : 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-700/60 shadow-[0_0_18px_-4px_rgba(244,114,182,0.35)]'
              }`}>
                <Footprints className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-medium tracking-tight text-[#1C2E1E] dark:text-white">
                  Walking &amp; Step Counter
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400">
                  1 step = 0.04 calories burned automatically
                </p>
              </div>
            </div>

            {/* "Start Walk" Toggle */}
            <button
              onClick={() => setIsWalking(!isWalking)}
              className={`px-4 py-2 rounded-2xl text-xs font-semibold flex items-center gap-2 transition-all active:scale-95 cursor-pointer ${
                isWalking
                  ? 'bg-rose-500 hover:bg-rose-400 text-white glow-cta-rose ring-2 ring-rose-300/70'
                  : 'bg-[#1C2E1E] dark:bg-gradient-to-r dark:from-emerald-600 dark:to-teal-600 hover:bg-[#28422b] dark:hover:from-emerald-500 dark:hover:to-teal-500 text-white shadow-[0_8px_22px_-6px_rgba(28,46,30,0.4)] dark:glow-cta-emerald'
              }`}
            >
              {isWalking ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  <span>Pause Walk</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Walk</span>
                </>
              )}
            </button>
          </div>

          {/* Active Walk Banner */}
          {isWalking && (
            <div className="mb-5 p-3 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between text-xs animate-pulse">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span>Live walk session:</span>
                <span className="font-mono font-bold tabular-nums">{formatTimer(sessionSeconds)}</span>
              </div>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                Pacing: ~110 steps/min
              </span>
            </div>
          )}

          {/* Step & Calories Burned Metrics */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-4 rounded-2xl bg-white/75 dark:bg-slate-800/70 border border-white/90 dark:border-slate-700/70 glyco-tile">
              <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-slate-400 mb-1">
                <span>Steps Today</span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">{progressPct}%</span>
              </div>
              <div className="font-display text-3xl font-bold tracking-tight text-[#1C2E1E] dark:text-white tabular-nums">
                {steps.toLocaleString()}
              </div>
              <div className="w-full bg-neutral-200/70 dark:bg-slate-700 h-2 rounded-full mt-2.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-rose-400 to-pink-500 h-full rounded-full shadow-[0_0_12px_rgba(244,114,182,0.75)] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/75 dark:bg-rose-950/40 border border-rose-200/75 dark:border-rose-800/50 glow-blush">
              <div className="flex items-center justify-between text-xs text-rose-700 dark:text-rose-300 mb-1">
                <span className="flex items-center gap-1 font-semibold">
                  <Flame className="w-3.5 h-3.5 drop-shadow-[0_0_6px_rgba(244,114,182,0.6)]" /> Calories Burned
                </span>
              </div>
              <div className="font-display text-3xl font-bold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums">
                -{caloriesBurned}{' '}
                <span className="text-xs font-normal text-neutral-500 dark:text-slate-400">kcal</span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-slate-400 mt-1">
                Deducted from daily net calories
              </p>
            </div>
          </div>
        </div>

        {/* Footer stat */}
        <div className="relative z-10 pt-3 border-t border-neutral-200/70 dark:border-slate-800 flex items-center justify-between text-xs text-neutral-500 dark:text-slate-400 tabular-nums">
          <span className="flex items-center gap-1.5">
            <Route className="w-3.5 h-3.5 text-neutral-400 dark:text-slate-500" />
            Estimated Distance: <strong className="text-neutral-800 dark:text-slate-200 tabular-nums">{distanceKm} km</strong>
          </span>
          <span className="tabular-nums">Goal: {safeStepGoal.toLocaleString()} steps</span>
        </div>
      </div>

      {/* Right Column: Analytics AreaChart (Caloric Intake vs Burned) */}
      <div className="glyco-card rounded-3xl p-6 md:p-8 overflow-hidden flex flex-col justify-between">
        {/* Soft glow */}
        <div className="animate-aura-breathe absolute -top-16 -left-16 w-56 h-56 bg-emerald-300/25 dark:bg-emerald-500/15 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-lg font-medium tracking-tight text-[#1C2E1E] dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
                <span>Caloric Intake vs Burned</span>
              </h3>
              <p className="text-xs text-neutral-500 dark:text-slate-400 tabular-nums">
                Today: {todayIntake} / {calorieTarget.toLocaleString()} kcal target ({savedFoods.length} saved meal{savedFoods.length === 1 ? '' : 's'})
              </p>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f472b6] shadow-[0_0_8px_#f472b6]" />
                <span className="text-neutral-600 dark:text-slate-300">Intake</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#6ee7b7] shadow-[0_0_8px_#34d399]" />
                <span className="text-neutral-600 dark:text-slate-300">Burned</span>
              </div>
            </div>
          </div>

          {/* Recharts AreaChart with soft pink-to-green gradient fill & luminous stroke glow */}
          <div className="h-56 w-full pt-2 tabular-nums">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  {/* Soft Pink Gradient for Intake */}
                  <linearGradient id="softPinkGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f472b6" stopOpacity={0.48} />
                    <stop offset="95%" stopColor="#f472b6" stopOpacity={0.02} />
                  </linearGradient>
                  {/* Soft Green Gradient for Burned */}
                  <linearGradient id="softGreenGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.52} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0.04} />
                  </linearGradient>
                  <filter id="chartGlowRose" height="200%">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="chartGlowMint" height="200%">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <XAxis 
                  dataKey="day" 
                  tick={{ fontSize: 11, fill: '#94a3b8' }} 
                  axisLine={{ stroke: '#cbd5e1', strokeOpacity: 0.4 }}
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 11, fill: '#94a3b8' }} 
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.96)', 
                    borderColor: 'rgba(52, 211, 153, 0.35)', 
                    borderRadius: 14, 
                    boxShadow: '0 12px 30px -5px rgba(16, 185, 129, 0.18)',
                    fontSize: 12,
                    color: '#1C2E1E',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                  formatter={(val: any, name: any) => [
                    `${val} kcal`, 
                    name === 'intake' ? 'Caloric Intake' : 'Calories Burned (Steps)'
                  ]}
                />
                <Area 
                  type="monotone" 
                  dataKey="intake" 
                  stroke="#f472b6" 
                  strokeWidth={2.75} 
                  fillOpacity={1} 
                  fill="url(#softPinkGrad)" 
                  filter="url(#chartGlowRose)"
                />
                <Area 
                  type="monotone" 
                  dataKey="burned" 
                  stroke="#10b981" 
                  strokeWidth={2.75} 
                  fillOpacity={1} 
                  fill="url(#softGreenGrad)" 
                  filter="url(#chartGlowMint)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="relative z-10 pt-3 border-t border-neutral-200/70 dark:border-slate-800 flex items-center justify-between text-xs text-neutral-500 dark:text-slate-400 tabular-nums">
          <span>Target: {calorieTarget.toLocaleString()} kcal / day</span>
          <span className="text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
            Today Burn: -{caloriesBurned} kcal
          </span>
        </div>
      </div>
    </div>
  );
};
