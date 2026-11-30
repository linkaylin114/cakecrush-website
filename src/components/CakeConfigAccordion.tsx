import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { EDITORIAL_EASE } from './EditorialMotion';

export interface CakeConfigAccordionProps {
  stepLabel: string;
  title: string;
  summary: string;
  priceHint?: string;
  priceHintTone?: 'default' | 'pink' | 'muted';
  isOpen: boolean;
  isSelected?: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export function CakeConfigAccordion({
  stepLabel,
  title,
  summary,
  priceHint,
  priceHintTone = 'default',
  isOpen,
  isSelected = true,
  onToggle,
  children,
}: CakeConfigAccordionProps) {
  const hintColorClass =
    priceHintTone === 'pink'
      ? 'text-brand-pink'
      : priceHintTone === 'muted'
        ? 'text-text-muted'
        : 'text-brand-blue';

  return (
    <div
      className={`rounded-3xl border bg-white transition-colors duration-150 ${
        isOpen
          ? 'border-brand-blue/30 shadow-xs'
          : 'border-brand-blue/12 hover:border-brand-pink/50'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left min-h-[60px] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-pink rounded-3xl"
      >
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <span
            className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 tabular-nums transition-colors ${
              isOpen
                ? 'bg-brand-blue text-white'
                : isSelected
                  ? 'bg-brand-pink-soft text-brand-pink'
                  : 'bg-brand-cream text-text-muted'
            }`}
          >
            {!isOpen && isSelected ? <Check className="w-3.5 h-3.5" /> : stepLabel}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-bold text-text-muted">{title}</span>
              {priceHint && !isOpen && (
                <span className={`text-xs font-extrabold tabular-nums shrink-0 ${hintColorClass}`}>
                  {priceHint}
                </span>
              )}
            </div>
            <p className="text-sm font-extrabold text-brand-blue truncate mt-0.5">{summary}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isOpen && (
            <span className="hidden sm:inline text-[11px] font-semibold text-brand-pink">
              Đổi
            </span>
          )}
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              isOpen ? 'bg-brand-cream text-brand-blue' : 'text-brand-blue/60'
            }`}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-1 border-t border-brand-blue/8 space-y-4">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
