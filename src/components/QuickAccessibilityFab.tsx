import React, { useEffect, useRef, useState } from 'react';
import { Accessibility, AudioLines, Contrast, Type, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { AccessibilitySettings, AppSettings } from '../types/transit.ts';

interface QuickAccessibilityFabProps {
  settings: AppSettings;
  onToggleSetting: (key: keyof AccessibilitySettings) => void;
}

export const QuickAccessibilityFab: React.FC<QuickAccessibilityFabProps> = ({
  settings,
  onToggleSetting,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const t = TRANSLATIONS[settings.language];
  const { highContrast, largeFont, screenReaderAssist } = settings.accessibility;
  const activeCount = [highContrast, largeFont, screenReaderAssist].filter(Boolean).length;

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (ev: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        ev.target instanceof Node &&
        !containerRef.current.contains(ev.target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [open]);

  const items: {
    key: keyof AccessibilitySettings;
    label: string;
    desc: string;
    active: boolean;
    icon: typeof Contrast;
  }[] = [
    {
      key: 'highContrast',
      label: t.highContrastLabel,
      desc: t.highContrastDesc,
      active: highContrast,
      icon: Contrast,
    },
    {
      key: 'largeFont',
      label: t.increaseFontLabel,
      desc: t.increaseFontDesc,
      active: largeFont,
      icon: Type,
    },
    {
      key: 'screenReaderAssist',
      label: t.screenReaderAssistLabel,
      desc: t.screenReaderAssistDesc,
      active: screenReaderAssist,
      icon: AudioLines,
    },
  ];

  return (
    <div
      ref={containerRef}
      className="fixed right-4 bottom-20 lg:bottom-6 z-40 flex flex-col items-end gap-2.5"
    >
      {open && (
        <section
          id="quick-accessibility-panel"
          role="dialog"
          aria-label={t.quickAccessibilityTitle}
          className="w-[calc(100vw-2rem)] max-w-[320px] rounded-3xl bg-white dark:bg-[#080A10] border-2 border-[#007BA7] dark:border-[#FF2E7E] text-slate-950 dark:text-slate-100 p-4 shadow-2xl space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold flex items-center gap-2">
              <Accessibility
                className="w-4 h-4 text-[#007BA7] dark:text-[#FF4D94] shrink-0"
                aria-hidden="true"
              />
              <span>{t.quickAccessibilityTitle}</span>
            </h2>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close Quick Accessibility"
              className="min-h-[36px] min-w-[36px] rounded-xl hover:bg-slate-200 dark:hover:bg-[#111726] flex items-center justify-center"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-2">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="switch"
                  aria-checked={item.active}
                  onClick={() => onToggleSetting(item.key)}
                  className={`w-full min-h-[54px] rounded-2xl border p-3 flex items-center justify-between gap-3 text-left transition-colors ${
                    item.active
                      ? 'bg-[#FF2E7E]/12 dark:bg-[#FF2E7E]/15 border-[#FF2E7E] text-slate-950 dark:text-white'
                      : 'bg-slate-50 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7]'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        item.active
                          ? 'text-[#C81259] dark:text-[#FF4D94]'
                          : 'text-[#007BA7] dark:text-[#38BDF8]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block text-xs font-bold leading-snug">
                        {item.label}
                      </span>
                      <span className="block text-[11px] opacity-80 leading-tight mt-0.5">
                        {item.desc}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                      item.active
                        ? 'bg-[#FF2E7E] text-black'
                        : 'bg-slate-200 dark:bg-[#111726] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.active ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="quick-accessibility-panel"
        aria-label={t.quickAccessibilityLabel}
        title={t.quickAccessibilityLabel}
        className={`min-h-[52px] min-w-[52px] px-3.5 rounded-2xl border-2 shadow-xl flex items-center justify-center gap-2 font-display text-xs font-bold transition-colors ${
          activeCount > 0 || open
            ? 'bg-[#FF2E7E] hover:bg-[#FF4D94] border-black text-black'
            : 'bg-[#007BA7] hover:bg-[#0090C1] border-white/20 text-white'
        }`}
      >
        <Accessibility className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline whitespace-nowrap">
          {t.quickAccessibilityLabel}
        </span>
        {activeCount > 0 && (
          <span className="font-mono-tabular text-[11px] font-bold px-1.5 py-0.5 rounded bg-black text-[#FF4D94]">
            {activeCount}
          </span>
        )}
      </button>
    </div>
  );
};
