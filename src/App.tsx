import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LoginScreen } from './components/LoginScreen';
import { GlycoLensIntroSplash } from './components/GlycoLensIntroSplash';
import { GlycoLensNavbar } from './components/GlycoLensNavbar';
import { InteractiveHeroSection } from './components/InteractiveHeroSection';
import { NutritionalAIChatCard } from './components/NutritionalAIChatCard';
import { AIMetabolicCoachCard, MetabolicInsightsData } from './components/AIMetabolicCoachCard';
import { AnalyticsAndStepTracker, DayDataPoint } from './components/AnalyticsAndStepTracker';
import { SectionNavStrip } from './components/SectionNavStrip';
import { ProfileDrawer, ThemeMode } from './components/ProfileDrawer';
import { MockFoodItem } from './data/mockFoodDb';
import { computeMacroRatios, getMealBalanceTip } from './utils/mealBalance';
import { Trash2, AlertCircle, X, Scale, ChevronDown, Footprints, Utensils } from 'lucide-react';
import {
  auth,
  logoutFirebase,
  testFirestoreConnection,
  syncUserProfile,
  saveUserDailySteps,
  saveUserTargets,
  saveFoodLogToFirestore,
  deleteFoodLogFromFirestore,
  clearAllUserFoodLogs,
  subscribeToUserFoodLogs,
} from './firebase';

const THEME_STORAGE_KEY = 'glycolens_theme';
const STEP_GOAL_STORAGE_KEY = 'glycolens_step_goal';
const CALORIE_TARGET_STORAGE_KEY = 'glycolens_calorie_target';

function readStoredTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    return val === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function readStoredNumber(key: string, fallback: number): number {
  try {
    const raw = localStorage.getItem(key);
    const num = raw ? Number(raw) : NaN;
    return Number.isFinite(num) && num > 0 ? num : fallback;
  } catch {
    return fallback;
  }
}

function parseReadableDbError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'Cloud sync error');
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error) {
      return `Cloud sync (${parsed.operationType || 'read/write'}): ${parsed.error}`;
    }
  } catch {
    // plain string
  }
  return raw;
}

export default function App() {
  // Global State
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [userName, setUserName] = useState<string>('Athul Raj P. R.');
  const [userEmail, setUserEmail] = useState<string>('athulrajpr777@gmail.com');
  const [userPhoto, setUserPhoto] = useState<string | undefined>(undefined);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);

  const [dailySteps, setDailySteps] = useState<number>(7420);
  const [dailyStepGoal, setDailyStepGoal] = useState<number>(() =>
    readStoredNumber(STEP_GOAL_STORAGE_KEY, 10000)
  );
  const [dailyCalorieTarget, setDailyCalorieTarget] = useState<number>(() =>
    readStoredNumber(CALORIE_TARGET_STORAGE_KEY, 2000)
  );
  const [metabolicScore, setMetabolicScore] = useState<number>(89);
  const [latestInsights, setLatestInsights] = useState<MetabolicInsightsData | null>(null);
  const [savedFoods, setSavedFoods] = useState<MockFoodItem[]>([]);

  const [theme, setTheme] = useState<ThemeMode>(readStoredTheme);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [openFoodTips, setOpenFoodTips] = useState<Record<string, boolean>>({});
  const [showIntroSplash, setShowIntroSplash] = useState<boolean>(true);
  const handleIntroComplete = useCallback(() => {
    setShowIntroSplash(false);
  }, []);

  const stepSyncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialThemeMountRef = useRef<boolean>(true);
  const themeTransitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync theme to document root & localStorage with smooth cross-fade on toggle
  useEffect(() => {
    const root = document.documentElement;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (isInitialThemeMountRef.current) {
      isInitialThemeMountRef.current = false;
    } else if (!prefersReducedMotion) {
      root.classList.add('theme-transition');
      // Commit transition styles before toggling .dark so all browsers interpolate cleanly
      void root.offsetWidth;
      if (themeTransitionTimerRef.current) {
        clearTimeout(themeTransitionTimerRef.current);
      }
      themeTransitionTimerRef.current = setTimeout(() => {
        root.classList.remove('theme-transition');
        themeTransitionTimerRef.current = null;
      }, 380);
    }

    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    return () => {
      if (themeTransitionTimerRef.current) {
        clearTimeout(themeTransitionTimerRef.current);
      }
      document.documentElement.classList.remove('theme-transition');
    };
  }, []);

  // Chart data state
  const [chartData, setChartData] = useState<DayDataPoint[]>([
    { day: 'Mon', intake: 1950, burned: 440 },
    { day: 'Tue', intake: 2100, burned: 380 },
    { day: 'Wed', intake: 1820, burned: 512 },
    { day: 'Thu', intake: 2240, burned: 310 },
    { day: 'Fri', intake: 1980, burned: 420 },
    { day: 'Sat', intake: 2150, burned: 580 },
    { day: 'Sun (Today)', intake: 0, burned: Math.round(7420 * 0.04) },
  ]);

  // Keep today's chart intake/burned synced with savedFoods and dailySteps
  useEffect(() => {
    const todayIntake = savedFoods.reduce((sum, item) => sum + (Number(item.calories) || 0), 0);
    const todayBurned = Math.round(dailySteps * 0.04);
    setChartData((prev) => {
      const updated = [...prev];
      const todayIdx = updated.length - 1;
      if (todayIdx >= 0) {
        updated[todayIdx] = {
          ...updated[todayIdx],
          intake: todayIntake,
          burned: todayBurned,
        };
      }
      return updated;
    });
  }, [savedFoods, dailySteps]);

  // Save food from unified meal chat to state + Firestore
  const handleSaveToAnalytics = async (food: MockFoodItem) => {
    const foodWithId: MockFoodItem = {
      ...food,
      id: (food.id || `food_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_'),
    };

    if (auth.currentUser && firebaseUid) {
      setSavedFoods((prev) => {
        if (prev.some((f) => f.id === foodWithId.id)) return prev;
        return [foodWithId, ...prev];
      });
      try {
        await saveFoodLogToFirestore(firebaseUid, foodWithId);
      } catch (err) {
        setFirebaseError(parseReadableDbError(err));
      }
    } else {
      setSavedFoods((prev) => [foodWithId, ...prev]);
    }
  };

  // Delete food entry
  const handleDeleteFood = async (foodId: string) => {
    setSavedFoods((prev) => prev.filter((f) => f.id !== foodId));
    if (auth.currentUser && firebaseUid) {
      try {
        await deleteFoodLogFromFirestore(firebaseUid, foodId);
      } catch (err) {
        setFirebaseError(parseReadableDbError(err));
      }
    }
  };

  // Step counter update handler (with debounced Firestore persistence)
  const handleStepsChange = (newSteps: number) => {
    setDailySteps(newSteps);
    if (auth.currentUser) {
      if (stepSyncTimeoutRef.current) {
        clearTimeout(stepSyncTimeoutRef.current);
      }
      const activeUser = auth.currentUser;
      stepSyncTimeoutRef.current = setTimeout(() => {
        saveUserDailySteps(activeUser, newSteps).catch((err) => {
          setFirebaseError(parseReadableDbError(err));
        });
      }, 2500);
    }
  };

  // Update Daily Step Goal & Daily Calorie Target
  const handleUpdateTargets = async (stepGoal: number, calorieTarget: number) => {
    setDailyStepGoal(stepGoal);
    setDailyCalorieTarget(calorieTarget);
    try {
      localStorage.setItem(STEP_GOAL_STORAGE_KEY, String(stepGoal));
      localStorage.setItem(CALORIE_TARGET_STORAGE_KEY, String(calorieTarget));
    } catch {
      // ignore storage errors
    }

    if (auth.currentUser) {
      try {
        await saveUserTargets(auth.currentUser, stepGoal, calorieTarget);
      } catch (err) {
        setFirebaseError(parseReadableDbError(err));
      }
    }
  };

  // Safely reset saved meals & steps (triggered only after Profile confirmation)
  const handleResetDailyData = async () => {
    if (stepSyncTimeoutRef.current) {
      clearTimeout(stepSyncTimeoutRef.current);
      stepSyncTimeoutRef.current = null;
    }

    setSavedFoods([]);
    setDailySteps(0);

    if (auth.currentUser && firebaseUid) {
      try {
        await Promise.all([
          clearAllUserFoodLogs(firebaseUid),
          saveUserDailySteps(auth.currentUser, 0),
        ]);
      } catch (err) {
        setFirebaseError(parseReadableDbError(err));
      }
    }
  };

  const scrollToMealAnalyzer = () => {
    const el = document.getElementById('meal-analyzer');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToDashboard = () => {
    const el = document.getElementById('dashboard-suite');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Sync Firebase Auth state and Firestore foodLogs across sessions
  useEffect(() => {
    void testFirestoreConnection();
    let unsubscribeLogs: (() => void) | null = null;

    const unsubscribeAuth = auth.onAuthStateChanged(async (user) => {
      if (unsubscribeLogs) {
        unsubscribeLogs();
        unsubscribeLogs = null;
      }

      if (user) {
        setFirebaseUid(user.uid);
        setFirebaseError(null);
        setIsLoggedIn(true);
        setUserName(user.displayName || user.email?.split('@')[0] || 'Google User');
        setUserEmail(user.email || 'user@gmail.com');
        setUserPhoto(user.photoURL || undefined);
        setIsAuthChecking(false);

        try {
          const synced = await syncUserProfile(
            user,
            7420,
            readStoredNumber(STEP_GOAL_STORAGE_KEY, 10000),
            readStoredNumber(CALORIE_TARGET_STORAGE_KEY, 2000)
          );
          setDailySteps(synced.dailySteps);
          setDailyStepGoal(synced.dailyStepGoal);
          setDailyCalorieTarget(synced.dailyCalorieTarget);
          try {
            localStorage.setItem(STEP_GOAL_STORAGE_KEY, String(synced.dailyStepGoal));
            localStorage.setItem(CALORIE_TARGET_STORAGE_KEY, String(synced.dailyCalorieTarget));
          } catch {
            // ignore storage errors
          }
        } catch (err) {
          setFirebaseError(parseReadableDbError(err));
        }

        unsubscribeLogs = subscribeToUserFoodLogs(
          user.uid,
          (logs) => {
            setSavedFoods(logs);
          },
          (err) => {
            setFirebaseError(parseReadableDbError(err));
          }
        );
      } else {
        setFirebaseUid(null);
        setIsAuthChecking(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeLogs) unsubscribeLogs();
      if (stepSyncTimeoutRef.current) clearTimeout(stepSyncTimeoutRef.current);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logoutFirebase();
    } catch (e) {
      console.warn('Firebase logout notice:', e);
    }
    setIsProfileOpen(false);
    setFirebaseUid(null);
    setUserPhoto(undefined);
    setFirebaseError(null);
    setDailySteps(7420);
    setSavedFoods([]);
    setLatestInsights(null);
    setShowIntroSplash(true);
    setIsLoggedIn(false);
  };

  if (isAuthChecking) {
    return (
      <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center gap-3 text-white">
        <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-neutral-400">Connecting GlycoLens Health...</p>
      </div>
    );
  }

  // COMPONENT 1: LOGIN SCREEN (Strictly required if !isLoggedIn)
  if (!isLoggedIn) {
    return (
      <LoginScreen
        onLogin={(name, email, photo) => {
          setUserName(name || 'Health Member');
          setUserEmail(email || 'member@glycolens.health');
          setUserPhoto(photo);
          setShowIntroSplash(true);
          setIsLoggedIn(true);
        }}
      />
    );
  }

  // MAIN APPLICATION (Rendered when isLoggedIn === true)
  return (
    <div className="relative flex flex-col min-h-screen bg-[#FAFBF9] dark:bg-slate-950 text-neutral-900 dark:text-slate-100 overflow-x-hidden transition-colors duration-300">
      {/* Glowing Pre-Landing Intro Splash (transitions smoothly into the main landing page) */}
      <AnimatePresence mode="wait">
        {showIntroSplash && (
          <GlycoLensIntroSplash onComplete={handleIntroComplete} />
        )}
      </AnimatePresence>

      {/* Ambient bioluminescent background blooms */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="animate-aura-breathe absolute top-[38%] -left-28 w-[34rem] h-[34rem] bg-emerald-200/30 dark:bg-emerald-500/12 rounded-full blur-[130px]" />
        <div className="animate-aura-breathe absolute top-[62%] -right-28 w-[32rem] h-[32rem] bg-rose-200/25 dark:bg-rose-500/10 rounded-full blur-[130px]" />
        <div className="absolute bottom-[-10%] left-1/3 w-[28rem] h-[28rem] bg-teal-200/20 dark:bg-teal-500/10 rounded-full blur-[120px]" />
      </div>

      {/* Top Fixed Navbar */}
      <GlycoLensNavbar
        userName={userName}
        userEmail={userEmail}
        userPhoto={userPhoto}
        onOpenProfile={() => setIsProfileOpen(true)}
        onScanClick={scrollToMealAnalyzer}
      />

      {/* Profile Drawer (Targets, Theme Toggle, PDF Export, Share Website, Data Reset & Sign Out) */}
      <ProfileDrawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userName={userName}
        userEmail={userEmail}
        userPhoto={userPhoto}
        theme={theme}
        onThemeChange={setTheme}
        dailySteps={dailySteps}
        dailyStepGoal={dailyStepGoal}
        dailyCalorieTarget={dailyCalorieTarget}
        onUpdateTargets={handleUpdateTargets}
        metabolicScore={metabolicScore}
        savedFoods={savedFoods}
        insights={latestInsights}
        onResetDailyData={handleResetDailyData}
        onLogout={handleLogout}
      />

      {/* Non-blocking Cloud Sync Error Banner */}
      {firebaseError && (
        <div className="fixed top-20 inset-x-0 z-40 max-w-3xl mx-auto px-4">
          <div className="p-3.5 rounded-2xl bg-rose-50/95 dark:bg-rose-950/90 backdrop-blur-md border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 shadow-lg flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{firebaseError}</span>
            </div>
            <button
              type="button"
              onClick={() => setFirebaseError(null)}
              className="p-1 rounded-lg text-rose-500 hover:text-rose-800 dark:hover:text-rose-200 cursor-pointer"
              aria-label="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3D INTERACTIVE HERO SECTION: First thing seen after intro splash */}
      <InteractiveHeroSection
        steps={dailySteps}
        metabolicScore={metabolicScore}
        isIntroDone={!showIntroSplash}
        onScanClick={scrollToMealAnalyzer}
        onScrollDown={scrollToDashboard}
      />

      {/* DASHBOARD SUITE: Cleanly scrollable directly below the hero */}
      <main id="dashboard-suite" className="relative z-10 max-w-7xl mx-auto py-12 sm:py-16 px-6 w-full space-y-10 sm:space-y-12">
        {/* Compact Section Navigation Pill Strip */}
        <SectionNavStrip savedFoodCount={savedFoods.length} />

        {/* Section 1: Unified Meal & Nutrition Chat Analyzer */}
        <section id="meal-analyzer" className="space-y-4 pt-2 scroll-mt-36">
          <NutritionalAIChatCard
            onSaveToAnalytics={handleSaveToAnalytics}
            savedFoods={savedFoods}
          />
        </section>

        {/* Section 2: AI Metabolic Coach & Daily Insights */}
        <section id="ai-coach-section" className="space-y-4 pt-2 scroll-mt-36">
          <AIMetabolicCoachCard
            savedFoods={savedFoods}
            dailySteps={dailySteps}
            dailyStepGoal={dailyStepGoal}
            dailyCalorieTarget={dailyCalorieTarget}
            onScoreUpdate={setMetabolicScore}
            onInsightsUpdate={setLatestInsights}
          />
        </section>

        {/* Section 3: Step Counter & Analytics Chart */}
        <section id="tracker-section" className="space-y-4 pt-2 scroll-mt-36">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-light tracking-tight text-[#1C2E1E] dark:text-white">
                Metabolic Balance &amp; Step Burn
              </h2>
              <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                Live walking step counter subtracting calories directly from net intake
              </p>
            </div>
          </div>

          <AnalyticsAndStepTracker
            steps={dailySteps}
            stepGoal={dailyStepGoal}
            calorieTarget={dailyCalorieTarget}
            onStepsChange={handleStepsChange}
            chartData={chartData}
            savedFoods={savedFoods}
          />
        </section>

        {/* Section 4: Saved Food Journal Log */}
        <section id="food-logs-section" className="glyco-card rounded-3xl p-6 sm:p-8 overflow-hidden scroll-mt-36">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="font-display text-lg sm:text-xl font-medium tracking-tight text-[#1C2E1E] dark:text-white">
                Today&apos;s Saved Food Logs{' '}
                <span className="tabular-nums text-emerald-700 dark:text-emerald-400">
                  ({savedFoods.length})
                </span>
              </h3>
              <p className="text-xs text-neutral-500 dark:text-slate-400">
                Logged meals synced to your daily calorie &amp; glycemic analytics
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50/90 dark:bg-emerald-950/60 px-3.5 py-1.5 rounded-full border border-emerald-200/80 dark:border-emerald-700/70 glow-mint w-fit tabular-nums">
              {savedFoods.reduce((acc, f) => acc + (Number(f.calories) || 0), 0).toLocaleString()} / {dailyCalorieTarget.toLocaleString()} kcal
            </span>
          </div>

          {savedFoods.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
              {savedFoods.map((meal, idx) => {
                const ratios = computeMacroRatios(meal.protein, meal.carbs, meal.fat);
                const balanceTip = getMealBalanceTip(meal);
                const tipKey = `${meal.id}-${idx}`;
                const isTipOpen = Boolean(openFoodTips[tipKey]);

                return (
                  <div
                    key={tipKey}
                    className="p-4 rounded-2xl bg-white/90 dark:bg-slate-800/85 border border-neutral-200/80 dark:border-slate-700/80 glyco-tile flex flex-col justify-between group relative hover:-translate-y-0.5 space-y-3"
                  >
                    <button
                      type="button"
                      onClick={() => handleDeleteFood(meal.id)}
                      title="Remove meal log"
                      aria-label={`Remove ${meal.name}`}
                      className="absolute top-2.5 right-2.5 p-1.5 rounded-lg text-neutral-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-center gap-3 pr-6">
                      {meal.imageUrl && (
                        <img
                          src={meal.imageUrl}
                          alt={meal.name}
                          className="w-12 h-12 rounded-xl object-cover border border-neutral-200 dark:border-slate-700 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-[#1C2E1E] dark:text-white truncate">
                          {meal.name}
                        </h4>
                        <span className="text-[11px] text-neutral-500 dark:text-slate-400 block tabular-nums">
                          {meal.calories} kcal · {meal.protein} protein
                        </span>
                      </div>
                    </div>

                    {/* Slim Macro Ratio Bar (Protein / Carbs / Fat) */}
                    <div className="space-y-1.5">
                      <div
                        className="w-full h-2 rounded-full overflow-hidden flex bg-neutral-100 dark:bg-slate-700/70"
                        role="img"
                        aria-label={`Macros: Protein ${ratios.proteinPct}%, Carbs ${ratios.carbsPct}%, Fat ${ratios.fatPct}%`}
                      >
                        <div
                          className="h-full bg-emerald-500 dark:bg-emerald-400 transition-all duration-300"
                          style={{ width: `${ratios.proteinPct}%` }}
                          title={`Protein: ${meal.protein} (${ratios.proteinPct}%)`}
                        />
                        <div
                          className="h-full bg-teal-400 dark:bg-teal-300 transition-all duration-300"
                          style={{ width: `${ratios.carbsPct}%` }}
                          title={`Carbs: ${meal.carbs} (${ratios.carbsPct}%)`}
                        />
                        <div
                          className="h-full bg-rose-400 dark:bg-rose-400 transition-all duration-300"
                          style={{ width: `${ratios.fatPct}%` }}
                          title={`Fat: ${meal.fat} (${ratios.fatPct}%)`}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-medium text-neutral-500 dark:text-slate-400 tabular-nums">
                        <span className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          P {ratios.proteinPct}%
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                          C {ratios.carbsPct}%
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                          F {ratios.fatPct}%
                        </span>
                      </div>
                    </div>

                    {/* Good & Caution Notes */}
                    <div className="pt-2 border-t border-neutral-100 dark:border-slate-700/70 text-[11px] space-y-1">
                      <div className="flex justify-between gap-2 text-emerald-700 dark:text-emerald-400 font-medium">
                        <span className="shrink-0">Good:</span>
                        <span className="truncate text-right">{meal.good}</span>
                      </div>
                      <div className="flex justify-between gap-2 text-rose-600 dark:text-rose-400 font-medium">
                        <span className="shrink-0">Caution:</span>
                        <span className="truncate text-right">{meal.bad}</span>
                      </div>
                    </div>

                    {/* Balance Tip Toggle & Expandable Preview */}
                    <div className="pt-1">
                      <button
                        type="button"
                        aria-expanded={isTipOpen}
                        onClick={() =>
                          setOpenFoodTips((prev) => ({
                            ...prev,
                            [tipKey]: !prev[tipKey],
                          }))
                        }
                        className={`w-full py-1.5 px-2.5 rounded-xl text-[11px] font-semibold flex items-center justify-between border transition-colors cursor-pointer ${
                          isTipOpen
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-300/80 dark:border-emerald-700'
                            : 'bg-neutral-50/90 dark:bg-slate-900/60 hover:bg-emerald-50/70 dark:hover:bg-slate-800 text-neutral-700 dark:text-slate-300 border-neutral-200/80 dark:border-slate-700'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <Scale className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>Balance Tip</span>
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            isTipOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isTipOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-2 p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60 text-[11px] space-y-1.5">
                              <div className="font-semibold text-[#1C2E1E] dark:text-white flex items-center gap-1.5">
                                <Footprints className="w-3 h-3 text-rose-500 dark:text-rose-400 shrink-0" />
                                <span>{balanceTip.headline}</span>
                              </div>
                              <p className="text-neutral-700 dark:text-slate-300 leading-relaxed">
                                {balanceTip.suggestion}
                              </p>
                              <p className="text-[10px] font-medium text-emerald-800 dark:text-emerald-300 tabular-nums">
                                {balanceTip.estimatedShift}
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-white/75 dark:bg-slate-900/60 border border-dashed border-neutral-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                  <Utensils className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-semibold text-[#1C2E1E] dark:text-white">
                    No saved meals yet today
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-slate-400">
                    Analyze a meal above and click &ldquo;Save to Analytics&rdquo; to view macro ratio bars and balance tips here.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={scrollToMealAnalyzer}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold glow-cta-emerald whitespace-nowrap shrink-0 cursor-pointer"
              >
                Analyze a Meal
              </button>
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 mt-auto border-t border-neutral-200/80 dark:border-slate-800/80 py-8 px-6 text-center text-xs text-neutral-500 dark:text-slate-400 bg-white/75 dark:bg-slate-950/80 backdrop-blur-xl transition-colors">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/35 to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="font-display font-semibold text-[#1C2E1E] dark:text-white">GlycoLens Health</span>
          <span>AI Meal Analysis, Glycemic Insights &amp; Step Tracking</span>
        </div>
      </footer>
    </div>
  );
}
