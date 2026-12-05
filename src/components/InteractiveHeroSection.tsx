import React, { useEffect, useRef } from 'react';
import { useTypewriter } from '../hooks/useTypewriter';
import { Sparkles, Camera, ArrowDown, Footprints, Flame, Activity } from 'lucide-react';

interface InteractiveHeroSectionProps {
  steps: number;
  metabolicScore?: number;
  isIntroDone?: boolean;
  onScanClick: () => void;
  onScrollDown: () => void;
}

export const InteractiveHeroSection: React.FC<InteractiveHeroSectionProps> = ({
  steps,
  metabolicScore = 89,
  isIntroDone = true,
  onScanClick,
  onScrollDown,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { displayed, done } = useTypewriter('Nourish to flourish.', 55, 220, isIntroDone);

  // Silky-Smooth Mouse Scrubbing Loop
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Mobile / Touch devices fallback: auto-play smooth loop
    if (window.innerWidth < 1024) {
      video.autoplay = true;
      video.loop = true;
      video.play().catch(() => {});
      return;
    }

    video.pause();

    let targetTime = 0;
    let currentTime = 0;
    let rafId: number | null = null;
    let isSeeking = false;

    // Smooth physics-based interpolation loop (lerp)
    const renderLoop = () => {
      if (video && !isNaN(video.duration) && video.duration > 0) {
        const diff = targetTime - currentTime;
        if (Math.abs(diff) > 0.002) {
          currentTime += diff * 0.18; // Smooth damping factor
          if (!isSeeking) {
            isSeeking = true;
            video.currentTime = Math.max(0, Math.min(video.duration - 0.02, currentTime));
          }
        }
      }
      rafId = requestAnimationFrame(renderLoop);
    };

    const handleSeeked = () => {
      isSeeking = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (window.innerWidth < 1024) return;
      if (!video || isNaN(video.duration) || video.duration <= 0) return;

      // Map horizontal cursor position across the entire viewport to video duration
      const progress = Math.max(0, Math.min(1, e.clientX / window.innerWidth));
      targetTime = progress * video.duration;
    };

    video.addEventListener('seeked', handleSeeked);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    rafId = requestAnimationFrame(renderLoop);

    return () => {
      video.removeEventListener('seeked', handleSeeked);
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const caloriesBurned = Math.round(steps * 0.04);

  return (
    <section id="hero-section" className="relative w-full min-h-[90vh] lg:min-h-screen flex items-center overflow-hidden">
      {/* 3D ANIMATION VIDEO: Full-bleed background layer */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none w-full h-full">
        <video
          ref={videoRef}
          src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260601_110537_3a579fa0-7bbc-4d94-9d25-0e816c7840f5.mp4"
          className="w-full h-full object-cover object-center lg:object-right"
          muted
          playsInline
          preload="auto"
          loop
        />
        {/* Soft pearl / dark scrim overlays: layered with opacity transitions for smooth theme cross-fade */}
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 to-white/20 lg:to-transparent opacity-100 dark:opacity-0 transition-opacity duration-300 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#FAFBF9] via-transparent to-transparent opacity-100 dark:opacity-0 transition-opacity duration-300 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/35 lg:to-slate-950/20 opacity-0 dark:opacity-100 transition-opacity duration-300 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-0 dark:opacity-100 transition-opacity duration-300 pointer-events-none" />
      </div>

      {/* CONTENT OVERLAY: Directly positioned over the 3D video */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 pt-28 pb-16 flex flex-col justify-center min-h-[90vh] lg:min-h-screen">
        {/* Ambient soft mint halo behind hero typography */}
        <div className="animate-aura-breathe absolute top-1/3 left-10 w-80 h-80 bg-emerald-300/20 dark:bg-emerald-500/15 rounded-full blur-[110px] pointer-events-none" />

        <div className="relative max-w-2xl">
          {/* Typewriter Daily Health Quote Headline */}
          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl xl:text-[78px] font-light tracking-tight text-[#1C2E1E] dark:text-white leading-[1.06] mb-6 whitespace-pre-wrap select-none dark:drop-shadow-[0_0_32px_rgba(52,211,153,0.18)]">
            {displayed}
            {!done && (
              <span className="inline-block w-[3px] h-[0.9em] bg-[#1C2E1E] dark:bg-emerald-400 dark:shadow-[0_0_12px_#34d399] ml-1.5 align-middle animate-blink" />
            )}
          </h1>

          {/* Description */}
          <p className="text-base sm:text-lg text-neutral-600 dark:text-slate-300 font-normal leading-relaxed mb-8 max-w-xl">
            Analyze meals by text, camera, or photo upload, check blood sugar impact, and balance daily intake with live step tracking.
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3.5 mb-10">
            <button
              onClick={onScanClick}
              className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs sm:text-sm tracking-wide glow-cta-emerald flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Analyze a Meal</span>
            </button>

            <button
              onClick={onScrollDown}
              className="px-5 py-3.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-800 backdrop-blur-xl border border-white/90 dark:border-slate-700/80 text-neutral-800 dark:text-slate-100 font-semibold text-xs sm:text-sm glyco-tile flex items-center gap-2 cursor-pointer"
            >
              <span>View Dashboard</span>
              <ArrowDown className="w-4 h-4 text-neutral-500 dark:text-slate-400" />
            </button>
          </div>

          {/* Quick HUD Metrics Strip on the Overlay */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 pt-5 border-t border-neutral-200/70 dark:border-slate-800/80 max-w-lg">
            <div className="p-3.5 rounded-2xl bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border border-white/90 dark:border-slate-700/70 glyco-tile">
              <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-slate-400 mb-1">
                <Footprints className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 drop-shadow-[0_0_8px_rgba(244,114,182,0.5)]" />
                <span>Steps Today</span>
              </div>
              <div className="text-xl font-bold text-[#1C2E1E] dark:text-white tabular-nums font-display">
                {steps.toLocaleString()}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border border-rose-200/70 dark:border-rose-500/25 glyco-tile glow-blush">
              <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 mb-1">
                <Flame className="w-3.5 h-3.5 drop-shadow-[0_0_8px_rgba(244,114,182,0.6)]" />
                <span>Walking Burn</span>
              </div>
              <div className="text-xl font-bold text-rose-600 dark:text-rose-400 tabular-nums font-display">
                -{caloriesBurned}{' '}
                <span className="text-xs font-normal text-neutral-500 dark:text-slate-400">kcal</span>
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 p-3.5 rounded-2xl bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border border-emerald-200/80 dark:border-emerald-500/30 glyco-tile glow-mint">
              <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 mb-1">
                <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                <span>Metabolic Score</span>
              </div>
              <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums font-display">
                {metabolicScore} <span className="text-xs font-normal text-neutral-500 dark:text-slate-400">/ 100</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
