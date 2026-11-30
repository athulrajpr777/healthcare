import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sun,
  Moon,
  Target,
  FileDown,
  Share2,
  LogOut,
  Check,
  RotateCcw,
  Download,
  Footprints,
  Flame,
  AlertTriangle,
} from 'lucide-react';
import { MockFoodItem } from '../data/mockFoodDb';
import { MetabolicInsightsData } from './AIMetabolicCoachCard';
import { exportHealthReportPdf } from '../utils/exportHealthReportPdf';

export type ThemeMode = 'light' | 'dark';

interface ProfileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  userEmail: string;
  userPhoto?: string;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  dailySteps: number;
  dailyStepGoal: number;
  dailyCalorieTarget: number;
  onUpdateTargets: (stepGoal: number, calorieTarget: number) => Promise<void> | void;
  metabolicScore: number;
  savedFoods: MockFoodItem[];
  insights: MetabolicInsightsData | null;
  onResetDailyData: () => Promise<void> | void;
  onLogout: () => void;
}

export const ProfileDrawer: React.FC<ProfileDrawerProps> = ({
  isOpen,
  onClose,
  userName,
  userEmail,
  userPhoto,
  theme,
  onThemeChange,
  dailySteps,
  dailyStepGoal,
  dailyCalorieTarget,
  onUpdateTargets,
  metabolicScore,
  savedFoods,
  insights,
  onResetDailyData,
  onLogout,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [stepGoalInput, setStepGoalInput] = useState<string>(String(dailyStepGoal));
  const [calorieTargetInput, setCalorieTargetInput] = useState<string>(String(dailyCalorieTarget));
  const [targetsSaved, setTargetsSaved] = useState(false);
  const [isSavingTargets, setIsSavingTargets] = useState(false);
  const [targetError, setTargetError] = useState<string | null>(null);

  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    setStepGoalInput(String(dailyStepGoal));
    setCalorieTargetInput(String(dailyCalorieTarget));
  }, [dailyStepGoal, dailyCalorieTarget, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setShowResetConfirm(false);
      setTargetError(null);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const totalIntake = savedFoods.reduce((acc, f) => acc + (Number(f.calories) || 0), 0);
  const caloriesBurned = Math.round(dailySteps * 0.04);

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    setTargetError(null);

    const parsedSteps = Math.round(Number(stepGoalInput));
    const parsedCals = Math.round(Number(calorieTargetInput));

    if (!Number.isFinite(parsedSteps) || parsedSteps < 500 || parsedSteps > 100000) {
      setTargetError('Daily step goal must be between 500 and 100,000 steps.');
      return;
    }
    if (!Number.isFinite(parsedCals) || parsedCals < 800 || parsedCals > 10000) {
      setTargetError('Daily calorie target must be between 800 and 10,000 kcal.');
      return;
    }

    setIsSavingTargets(true);
    try {
      await onUpdateTargets(parsedSteps, parsedCals);
      setTargetsSaved(true);
      setTimeout(() => setTargetsSaved(false), 2200);
    } finally {
      setIsSavingTargets(false);
    }
  };

  const handleDownloadPdf = () => {
    exportHealthReportPdf({
      userName,
      userEmail,
      dailySteps,
      dailyStepGoal,
      dailyCalorieTarget,
      metabolicScore,
      savedFoods,
      insights,
    });
    setPdfDownloaded(true);
    setTimeout(() => setPdfDownloaded(false), 2500);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      user: { name: userName, email: userEmail },
      targets: { dailyStepGoal, dailyCalorieTarget },
      activity: { dailySteps, caloriesBurned },
      metabolicScore,
      savedFoods,
      aiCoachSummary: insights,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `glycolens-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const copyUrlToClipboard = async (url: string) => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return;
    }
    const input = document.createElement('input');
    input.value = url;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    input.remove();
  };

  const handleShareWebsite = async () => {
    const shareUrl = window.location.origin || window.location.href;
    const shareData = {
      title: 'GlycoLens Health',
      text: 'Track meals, glycemic impact, and walking calorie burn with GlycoLens Health.',
      url: shareUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        setShareStatus('Website shared!');
        setTimeout(() => setShareStatus(null), 2600);
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        // Fall through to clipboard copy if share API rejects in iframe/desktop browser
      }
    }

    try {
      await copyUrlToClipboard(shareUrl);
      setShareStatus('Website link copied to clipboard!');
    } catch {
      setShareStatus(shareUrl);
    }
    setTimeout(() => setShareStatus(null), 3000);
  };

  const handleConfirmReset = async () => {
    setIsResetting(true);
    try {
      await onResetDailyData();
      setShowResetConfirm(false);
      setResetDone(true);
      setTimeout(() => setResetDone(false), 2500);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-neutral-950/45 backdrop-blur-xs"
          />

          {/* Slide-Over Profile Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            role="dialog"
            aria-modal="true"
            aria-label="User Profile and Settings"
            className="relative z-10 w-full max-w-md h-full bg-[#FAFBF9]/95 dark:bg-slate-950/95 backdrop-blur-2xl text-neutral-900 dark:text-slate-100 border-l border-white/80 dark:border-emerald-500/20 shadow-[-16px_0_60px_-15px_rgba(16,185,129,0.22)] dark:shadow-[-16px_0_70px_-12px_rgba(16,185,129,0.26)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-neutral-200/80 dark:border-slate-800/80 flex items-center justify-between bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shrink-0">
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight text-[#1C2E1E] dark:text-white">
                  Profile &amp; Settings
                </h2>
                <p className="text-xs text-neutral-500 dark:text-slate-400">
                  Daily targets, theme, reports &amp; account
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Close profile panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* 1. User Identity Card */}
              <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-white/90 dark:border-slate-800 glyco-tile space-y-4">
                <div className="flex items-center gap-3.5">
                  {userPhoto && !imgFailed ? (
                    <img
                      src={userPhoto}
                      alt={userName}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-13 h-13 rounded-2xl object-cover border border-emerald-300/70 dark:border-emerald-500/50 shadow-[0_0_20px_-4px_rgba(52,211,153,0.45)] shrink-0"
                    />
                  ) : (
                    <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-[0_0_22px_-4px_rgba(52,211,153,0.55)]">
                      {userName ? userName.trim().charAt(0).toUpperCase() : 'U'}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm sm:text-base font-semibold text-[#1C2E1E] dark:text-white truncate">
                      {userName}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-slate-400 truncate">
                      {userEmail}
                    </p>
                  </div>
                </div>

                {/* Quick Snapshot */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-neutral-100 dark:border-slate-800 text-center">
                  <div className="p-2 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-700/50 glow-mint">
                    <span className="text-[10px] text-neutral-500 dark:text-slate-400 block">
                      Steps
                    </span>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {dailySteps.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-800/50 glow-blush">
                    <span className="text-[10px] text-neutral-500 dark:text-slate-400 block">
                      Intake
                    </span>
                    <span className="text-xs font-bold text-rose-600 dark:text-rose-300 tabular-nums">
                      {totalIntake} kcal
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-neutral-50/90 dark:bg-slate-800/75 border border-neutral-200/75 dark:border-slate-700">
                    <span className="text-[10px] text-neutral-500 dark:text-slate-400 block">
                      Score
                    </span>
                    <span className="text-xs font-bold text-[#1C2E1E] dark:text-white tabular-nums">
                      {metabolicScore}/100
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Editable Daily Targets */}
              <form
                onSubmit={handleSaveTargets}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1C2E1E] dark:text-white">
                    <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Daily Health Targets</span>
                  </div>
                  {targetsSaved && (
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      Saved
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="profile-step-goal"
                      className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-600 dark:text-slate-300 mb-1.5"
                    >
                      <Footprints className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Daily Step Goal</span>
                    </label>
                    <input
                      id="profile-step-goal"
                      type="number"
                      min={500}
                      max={100000}
                      step={500}
                      value={stepGoalInput}
                      onChange={(e) => setStepGoalInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-slate-800 border border-neutral-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-neutral-900 dark:text-white focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-400 tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-calorie-target"
                      className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-600 dark:text-slate-300 mb-1.5"
                    >
                      <Flame className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400" />
                      <span>Daily Calorie Target</span>
                    </label>
                    <input
                      id="profile-calorie-target"
                      type="number"
                      min={800}
                      max={10000}
                      step={50}
                      value={calorieTargetInput}
                      onChange={(e) => setCalorieTargetInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-neutral-50 dark:bg-slate-800 border border-neutral-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-neutral-900 dark:text-white focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-400 tabular-nums"
                    />
                  </div>
                </div>

                {targetError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{targetError}</p>
                )}

                <button
                  type="submit"
                  disabled={isSavingTargets}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold glow-cta-emerald transition-all cursor-pointer disabled:opacity-60"
                >
                  {isSavingTargets ? 'Saving Targets...' : 'Save Targets'}
                </button>
              </form>

              {/* 3. Theme Toggle (Light / Dark) */}
              <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-white/90 dark:border-slate-800 glyco-tile space-y-3">
                <div className="text-xs font-semibold text-[#1C2E1E] dark:text-white">
                  Appearance Theme
                </div>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-neutral-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => onThemeChange('light')}
                    aria-pressed={theme === 'light'}
                    className={`relative py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors duration-300 cursor-pointer ${
                      theme === 'light'
                        ? 'text-[#1C2E1E]'
                        : 'text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {theme === 'light' && (
                      <motion.span
                        layoutId="profile-theme-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-white shadow-xs border border-emerald-200"
                      />
                    )}
                    <Sun className="relative z-10 w-3.5 h-3.5 text-amber-500" />
                    <span className="relative z-10">Light Theme</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onThemeChange('dark')}
                    aria-pressed={theme === 'dark'}
                    className={`relative py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors duration-300 cursor-pointer ${
                      theme === 'dark'
                        ? 'text-white'
                        : 'text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {theme === 'dark' && (
                      <motion.span
                        layoutId="profile-theme-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-slate-950 shadow-[0_0_16px_-4px_rgba(52,211,153,0.4)] border border-emerald-500/45"
                      />
                    )}
                    <Moon className="relative z-10 w-3.5 h-3.5 text-emerald-400" />
                    <span className="relative z-10">Dark Theme</span>
                  </button>
                </div>
              </div>

              {/* 4. Export Health Report (PDF) & Share Website */}
              <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-white/90 dark:border-slate-800 glyco-tile space-y-3">
                <div className="text-xs font-semibold text-[#1C2E1E] dark:text-white">
                  Reports &amp; Sharing
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold flex items-center justify-center gap-2 glow-cta-emerald transition-all cursor-pointer"
                  >
                    {pdfDownloaded ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Health Report Downloaded (.pdf)</span>
                      </>
                    ) : (
                      <>
                        <FileDown className="w-4 h-4" />
                        <span>Export Health Report (PDF)</span>
                      </>
                    )}
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleShareWebsite}
                      className="py-2.5 px-3 rounded-xl bg-neutral-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-neutral-200 dark:border-slate-700 text-xs font-semibold text-neutral-800 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Share Website</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="py-2.5 px-3 rounded-xl bg-neutral-50 dark:bg-slate-800 hover:bg-neutral-100 dark:hover:bg-slate-700 border border-neutral-200 dark:border-slate-700 text-xs font-semibold text-neutral-800 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-neutral-500 dark:text-slate-400" />
                      <span>Export JSON</span>
                    </button>
                  </div>

                  {shareStatus && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{shareStatus}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 5. Safe Data Reset with Confirmation */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-neutral-200/80 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1C2E1E] dark:text-white">
                    Daily Data Controls
                  </span>
                  {resetDone && (
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      Reset complete
                    </span>
                  )}
                </div>

                {!showResetConfirm ? (
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100/80 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Saved Meals &amp; Steps</span>
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 space-y-2.5">
                    <div className="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200">
                      <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span>
                        Clear all saved meals ({savedFoods.length}) and reset today&apos;s step count to 0?
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setShowResetConfirm(false)}
                        disabled={isResetting}
                        className="py-2 px-3 rounded-lg bg-white dark:bg-slate-800 border border-neutral-200 dark:border-slate-700 text-xs font-semibold text-neutral-700 dark:text-slate-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmReset}
                        disabled={isResetting}
                        className="py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {isResetting ? 'Resetting...' : 'Confirm Reset'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer: Sign Out lives inside Profile */}
            <div className="p-5 border-t border-neutral-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shrink-0">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-neutral-900 dark:bg-rose-600 hover:bg-neutral-800 dark:hover:bg-rose-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
