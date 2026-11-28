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
    <header className="fixed top-0 inset-x-0 z-40 backdrop-blur-md bg-white/75 dark:bg-slate-950/80 border-b border-neutral-200/60 dark:border-slate-800/80 shadow-xs transition-colors">
      <div className="max-w-7xl mx-auto px-6 h-16 sm:h-18 flex items-center justify-between">
        {/* Brand Logo & Name */}
        <a href="#" className="flex items-center gap-3 group">
          <div className="w-8 h-8 rounded-2xl bg-gradient-to-tr from-emerald-500/20 via-teal-400/20 to-rose-400/20 border border-white/80 dark:border-slate-700 p-0.5 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#34d399]" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl sm:text-2xl font-medium tracking-tight text-[#1C2E1E] dark:text-white font-display">
              GlycoLens
            </span>
            <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800/70">
              Health
            </span>
          </div>
        </a>

        {/* Quick Nav Links on Desktop */}
        <nav className="hidden md:flex items-center gap-7 text-xs sm:text-sm font-medium text-neutral-600 dark:text-slate-300">
          <a href="#hero-section" className="hover:text-black dark:hover:text-white transition-colors">
            Overview
          </a>
          <a href="#meal-analyzer" className="hover:text-black dark:hover:text-white transition-colors">
            Meal Chat
          </a>
          <a href="#ai-coach-section" className="hover:text-black dark:hover:text-white transition-colors">
            AI Coach
          </a>
          <a href="#tracker-section" className="hover:text-black dark:hover:text-white transition-colors">
            Steps &amp; Analytics
          </a>
        </nav>

        {/* Right Controls: Analyze Meal & Profile Drawer Trigger (Sign Out moved inside Profile) */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onScanClick}
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Analyze Meal</span>
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            title={userEmail ? `${userName} (${userEmail}) — Open Profile` : `${userName} — Open Profile`}
            aria-label="Open profile and settings"
            className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white/80 dark:bg-slate-900 hover:bg-white dark:hover:bg-slate-800 border border-neutral-200/80 dark:border-slate-700 text-xs text-neutral-800 dark:text-slate-100 shadow-xs transition-colors cursor-pointer"
          >
            {userPhoto && !imgFailed ? (
              <img
                src={userPhoto}
                alt={userName}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-5 h-5 rounded-full object-cover"
              />
            ) : (
              <div className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold text-[10px] flex items-center justify-center">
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
