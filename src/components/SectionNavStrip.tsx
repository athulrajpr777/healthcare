import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MessageSquareText, Sparkles, Footprints, Utensils } from 'lucide-react';

export type DashboardSectionId =
  | 'meal-analyzer'
  | 'ai-coach-section'
  | 'tracker-section'
  | 'food-logs-section';

interface SectionNavStripProps {
  savedFoodCount?: number;
}

const SECTIONS: Array<{
  id: DashboardSectionId;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'meal-analyzer', label: 'Meal Chat', Icon: MessageSquareText },
  { id: 'ai-coach-section', label: 'AI Coach', Icon: Sparkles },
  { id: 'tracker-section', label: 'Steps & Chart', Icon: Footprints },
  { id: 'food-logs-section', label: 'Food Logs', Icon: Utensils },
];

export const SectionNavStrip: React.FC<SectionNavStripProps> = ({
  savedFoodCount = 0,
}) => {
  const [activeSection, setActiveSection] = useState<DashboardSectionId>('meal-analyzer');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const elements = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const id = visible[0].target.id as DashboardSectionId;
          setActiveSection(id);
        }
      },
      {
        rootMargin: '-22% 0px -55% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [savedFoodCount]);

  const handleSelectSection = (id: DashboardSectionId) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="md:sticky md:top-20 z-30 flex justify-center">
      <nav
        aria-label="Dashboard sections"
        className="inline-flex items-center gap-1.5 p-1.5 rounded-full bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border border-white/90 dark:border-slate-700/80 shadow-[0_12px_32px_-12px_rgba(16,185,129,0.22)] dark:shadow-[0_12px_32px_-10px_rgba(0,0,0,0.6)] max-w-full overflow-x-auto no-scrollbar"
      >
        {SECTIONS.map(({ id, label, Icon }) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectSection(id)}
              aria-current={isActive ? 'location' : undefined}
              className={`relative px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'text-white'
                  : 'text-neutral-600 dark:text-slate-300 hover:text-[#1C2E1E] dark:hover:text-white'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="dashboard-section-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 glow-cta-emerald"
                />
              )}
              <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" />
              <span className="relative z-10">{label}</span>
              {id === 'food-logs-section' && savedFoodCount > 0 && (
                <span
                  className={`relative z-10 text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-100/80 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {savedFoodCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
