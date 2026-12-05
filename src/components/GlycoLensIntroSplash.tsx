import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface GlycoLensIntroSplashProps {
  onComplete: () => void;
}

const INTRO_DURATION_MS = 2400;
const REDUCED_MOTION_DURATION_MS = 750;

export const GlycoLensIntroSplash: React.FC<GlycoLensIntroSplashProps> = ({
  onComplete,
}) => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const triggerComplete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handleChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', handleChange);
    return () => mq.removeEventListener?.('change', handleChange);
  }, []);

  useEffect(() => {
    const duration = prefersReducedMotion ? REDUCED_MOTION_DURATION_MS : INTRO_DURATION_MS;
    const timer = window.setTimeout(() => {
      triggerComplete();
    }, duration);
    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion]);

  return (
    <motion.div
      key="glycolens-intro-splash"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={
        prefersReducedMotion
          ? { opacity: 0, transition: { duration: 0.25, ease: 'easeOut' } }
          : {
              opacity: 0,
              scale: 1.035,
              filter: 'blur(8px)',
              transition: { duration: 0.52, ease: [0.22, 1, 0.36, 1] },
            }
      }
      role="region"
      aria-label="GlycoLens Health welcome animation"
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-[#FAFBF9] dark:bg-slate-950 text-[#1C2E1E] dark:text-white select-none"
    >
      {/* Subtle radial dot texture */}
      <div
        className="absolute inset-0 opacity-35 dark:opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(rgba(52, 211, 153, 0.22) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }}
      />

      {/* Softly breathing ambient mint green & blush pink halos */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0.55 } : { opacity: 0, scale: 0.78 }}
        animate={
          prefersReducedMotion
            ? { opacity: 0.55 }
            : {
                opacity: [0, 0.8, 0.6],
                scale: [0.78, 1.12, 1],
              }
        }
        transition={{ duration: 2.1, ease: [0.22, 1, 0.36, 1] }}
        className="absolute w-[34rem] h-[34rem] -translate-x-20 -translate-y-14 rounded-full bg-emerald-300/35 dark:bg-emerald-500/20 blur-[130px] pointer-events-none"
      />
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0.45 } : { opacity: 0, scale: 0.78 }}
        animate={
          prefersReducedMotion
            ? { opacity: 0.45 }
            : {
                opacity: [0, 0.7, 0.55],
                scale: [0.78, 1.14, 1],
              }
        }
        transition={{ duration: 2.2, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        className="absolute w-[32rem] h-[32rem] translate-x-20 translate-y-16 rounded-full bg-rose-300/30 dark:bg-rose-500/18 blur-[130px] pointer-events-none"
      />

      {/* Unobtrusive Skip button in corner */}
      <motion.button
        type="button"
        onClick={triggerComplete}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, delay: 0.15 }}
        aria-label="Skip intro animation"
        className="absolute top-6 right-6 z-20 px-3.5 py-1.5 rounded-full bg-white/75 dark:bg-slate-900/75 hover:bg-white dark:hover:bg-slate-800 backdrop-blur-xl border border-neutral-200/80 dark:border-slate-700/80 text-xs font-medium text-neutral-600 dark:text-slate-300 hover:text-[#1C2E1E] dark:hover:text-white shadow-xs transition-all cursor-pointer"
      >
        Skip
      </motion.button>

      {/* Centerpiece: Smartphone Scan-Frame Silhouette & Concentric Lens Rings */}
      <div className="relative z-10 flex flex-col items-center px-6">
        <div className="relative flex items-center justify-center w-52 h-52 sm:w-56 sm:h-56 mb-7">
          {/* Outer glowing lens halo ring with subtle spring rebound */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0.85, scale: 1 } : { opacity: 0, scale: 0.62 }}
            animate={
              prefersReducedMotion
                ? { opacity: 0.85, scale: 1 }
                : { opacity: [0, 0.9, 0.75], scale: [0.62, 1.09, 1] }
            }
            transition={{
              duration: 1.5,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-0 rounded-full border border-emerald-400/40 dark:border-emerald-400/35 shadow-[0_0_55px_-8px_rgba(52,211,153,0.45),0_0_40px_-10px_rgba(244,114,182,0.3)] pointer-events-none"
          />

          {/* Secondary counter-rotating frosted lens arc */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0.7 } : { opacity: 0, scale: 1.18, rotate: -24 }}
            animate={
              prefersReducedMotion
                ? { opacity: 0.7 }
                : { opacity: 0.85, scale: 1, rotate: 0 }
            }
            transition={{
              type: 'spring',
              stiffness: 155,
              damping: 17,
              mass: 0.95,
              delay: 0.12,
            }}
            className="absolute inset-3.5 rounded-full border border-dashed border-rose-300/60 dark:border-rose-400/35 pointer-events-none"
          />

          {/* Sleek Smartphone / Scan-Frame Silhouette with Tactile Spring & Return Motion */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.74, y: 24, rotateX: 14 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 1, scale: 1, y: 0, rotateX: 0 }
            }
            transition={{
              type: 'spring',
              stiffness: 190,
              damping: 15,
              mass: 0.9,
              delay: 0.1,
            }}
            className="relative w-28 h-44 sm:w-32 sm:h-48 rounded-[2rem] p-[1.5px] bg-gradient-to-br from-emerald-400/80 via-white/90 to-rose-400/75 dark:from-emerald-400/65 dark:via-teal-300/25 dark:to-rose-400/65 shadow-[0_22px_55px_-12px_rgba(16,185,129,0.36),0_12px_36px_-10px_rgba(244,114,182,0.28)]"
          >
            {/* Frosted Inner Device Glass */}
            <div className="relative w-full h-full rounded-[30px] bg-white/85 dark:bg-slate-900/90 backdrop-blur-2xl overflow-hidden flex flex-col items-center justify-center p-3.5">
              {/* Top Speaker / Camera Notch */}
              <div className="w-9 h-1 rounded-full bg-neutral-300/80 dark:bg-slate-700/80 mb-auto mt-0.5" />

              {/* Inner Optical Scan Reticle */}
              <div className="relative w-18 h-18 sm:w-20 sm:h-20 flex items-center justify-center my-auto">
                {/* Corner Reticle Brackets */}
                <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-emerald-500 dark:border-emerald-400 rounded-tl-md" />
                <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-emerald-500 dark:border-emerald-400 rounded-tr-md" />
                <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-rose-400 dark:border-rose-400 rounded-bl-md" />
                <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-rose-400 dark:border-rose-400 rounded-br-md" />

                {/* Central Optical Lens Core with Return Pulse */}
                <motion.div
                  initial={prefersReducedMotion ? { scale: 1 } : { scale: 0.5, opacity: 0 }}
                  animate={
                    prefersReducedMotion
                      ? { scale: 1, opacity: 1 }
                      : { scale: [0.5, 1.14, 1], opacity: 1 }
                  }
                  transition={{
                    duration: 1.05,
                    delay: 0.28,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-500/25 via-teal-400/20 to-rose-400/25 border border-emerald-300/70 dark:border-emerald-400/45 flex items-center justify-center shadow-[0_0_24px_rgba(52,211,153,0.45)]"
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 shadow-[0_0_16px_#34d399]" />
                </motion.div>

                {/* Gentle Scan Beam Sweep Inside Reticle */}
                {!prefersReducedMotion && (
                  <motion.div
                    initial={{ y: -32, opacity: 0 }}
                    animate={{ y: [-32, 32, -8], opacity: [0, 0.95, 0] }}
                    transition={{
                      duration: 1.45,
                      delay: 0.48,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="absolute inset-x-1 h-[2px] rounded-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_14px_#34d399]"
                  />
                )}
              </div>

              {/* Bottom Home Indicator Bar */}
              <div className="w-8 h-1 rounded-full bg-gradient-to-r from-emerald-400/70 via-teal-400/70 to-rose-400/70 mt-auto" />

              {/* Specular Diagonal Light Sweep across the Device Glass */}
              {!prefersReducedMotion && (
                <motion.div
                  initial={{ x: '-140%', opacity: 0 }}
                  animate={{ x: '160%', opacity: [0, 0.65, 0] }}
                  transition={{ duration: 1.2, delay: 0.65, ease: 'easeInOut' }}
                  className="absolute inset-y-0 w-16 -skew-x-20 bg-gradient-to-r from-transparent via-white/70 dark:via-white/20 to-transparent pointer-events-none"
                />
              )}
            </div>
          </motion.div>
        </div>

        {/* Brand Wordmark & Subtle Subtitle */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            type: 'spring',
            stiffness: 200,
            damping: 22,
            delay: prefersReducedMotion ? 0 : 0.42,
          }}
          className="text-center space-y-2"
        >
          <div className="flex items-center justify-center gap-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-light tracking-tight text-[#1C2E1E] dark:text-white dark:drop-shadow-[0_0_24px_rgba(52,211,153,0.28)]">
              GlycoLens
            </h1>
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/65 px-2.5 py-0.5 rounded-full border border-emerald-200/80 dark:border-emerald-700/60 shadow-[0_0_18px_-4px_rgba(52,211,153,0.45)]">
              Health
            </span>
          </div>

          <p className="text-xs sm:text-sm text-neutral-500 dark:text-slate-400 tracking-wide">
            Illuminating glycemic balance &amp; daily nutrition
          </p>
        </motion.div>

        {/* Delicate Luminous Progress Track */}
        <div className="w-36 h-1 rounded-full bg-neutral-200/75 dark:bg-slate-800/80 overflow-hidden mt-6">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: prefersReducedMotion ? 0.55 : 2.15,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ transformOrigin: 'left' }}
            className="w-full h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-rose-400 shadow-[0_0_12px_rgba(52,211,153,0.75)]"
          />
        </div>
      </div>
    </motion.div>
  );
};
