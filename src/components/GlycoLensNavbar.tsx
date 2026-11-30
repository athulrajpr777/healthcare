import React from 'react';
import { Camera } from 'lucide-react';

interface GlycoLensNavbarProps {
  userName: string;
  userEmail?: string;
  userPhoto?: string;
  onOpenProfile: () => void;
  onScanClick: () => void;
}

export const GlycoLensNavbar: React.FC<GlycoLensNavbarProps> = ({
  userName,
  userEmail,
  userPhoto,
  onOpenProfile,
  onScanClick,
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);

  return (
    <header className="fixed top-0 inset-x-0 z-40 backdrop-blur-xl bg-white/75 dark:bg-slate-950/80 border-b border-white/80 dark:border-slate-800/80 shadow-[0_8px_32px_-12px_rgba(16,185,129,0.14)] dark:shadow-[0_10px_36px_-12px_rgba(16,185,129,0.2)] transition-colors">
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-emerald-400/40 dark:via-emerald-400/35 to-transparent pointer-events-none" />
      <div className="max-w-7xl mx-auto px-6 h-16 sm:h-18 flex items-center justify-between">
        {/* Brand Logo & Name */}
        <a href="#" className="flex items-center gap-3 group">
          <div className="w-8 h-8 rounded-2xl bg-gradient-to-tr from-emerald-500/25 via-teal-400/25 to-rose-400/25 border border-emerald-200/80 dark:border-emerald-500/40 p-0.5 flex items-center justify-center shadow-[0_0_18px_-2px_rgba(52,211,153,0.45)] group-hover:scale-105 group-hover:shadow-[0_0_24px_rgba(52,211,153,0.65)] transition-all">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_12px_#34d399]" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl sm:text-2xl font-medium tracking-tight text-[#1C2E1E] dark:text-white font-display">
              GlycoLens
            </span>
            <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-100/75 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200/70 dark:border-emerald-700/60 shadow-[0_0_16px_-6px_rgba(16,185,129,0.4)]">
              Health
            </span>
          </div>
        </a>

        {/* Quick Nav Links on Desktop */}
        <nav className="hidden md:flex items-center gap-7 text-xs sm:text-sm font-medium text-neutral-600 dark:text-slate-300">
          <a
            href="#hero-section"
            className="relative py-1 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors after:content-[''] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-gradient-to-r after:from-emerald-500 after:to-teal-400 after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-center"
          >
            Overview
          </a>
          <a
            href="#meal-analyzer"
            className="relative py-1 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors after:content-[''] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-gradient-to-r after:from-emerald-500 after:to-teal-400 after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-center"
          >
            Meal Chat
          </a>
          <a
            href="#ai-coach-section"
            className="relative py-1 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors after:content-[''] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-gradient-to-r after:from-emerald-500 after:to-teal-400 after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-center"
          >
            AI Coach
          </a>
          <a
            href="#tracker-section"
            className="relative py-1 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors after:content-[''] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-gradient-to-r after:from-emerald-500 after:to-teal-400 after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-center"
          >
            Steps &amp; Analytics
          </a>
        </nav>

        {/* Right Controls: Analyze Meal & Profile Drawer Trigger (Sign Out moved inside Profile) */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onScanClick}
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold glow-cta-emerald transition-all active:scale-95 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Analyze Meal</span>
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            title={userEmail ? `${userName} (${userEmail}) — Open Profile` : `${userName} — Open Profile`}
            aria-label="Open profile and settings"
            className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white/85 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-800 border border-neutral-200/80 dark:border-slate-700 hover:border-emerald-300/80 dark:hover:border-emerald-500/50 text-xs text-neutral-800 dark:text-slate-100 shadow-xs hover:shadow-[0_0_20px_-4px_rgba(16,185,129,0.32)] transition-all cursor-pointer"
          >
            {userPhoto && !imgFailed ? (
              <img
                src={userPhoto}
                alt={userName}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-5 h-5 rounded-full object-cover ring-1 ring-emerald-400/50"
              />
            ) : (
              <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-bold text-[10px] flex items-center justify-center shadow-[0_0_10px_rgba(16,185,129,0.45)]">
                {userName ? userName.trim().charAt(0).toUpperCase() : 'U'}
              </div>
            )}
            <span className="font-semibold hidden sm:inline max-w-[140px] truncate">{userName}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
