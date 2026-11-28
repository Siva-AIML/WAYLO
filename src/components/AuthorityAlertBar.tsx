import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Construction,
  Megaphone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type {
  AppSettings,
  AuthorityAlert,
  AuthorityAlertCategory,
  AuthorityAlertSeverity,
} from '../types/transit.ts';

interface AuthorityAlertBarProps {
  settings: AppSettings;
  alerts: AuthorityAlert[];
  onDismissAlert: (alertId: string) => void;
}

export const AuthorityAlertBar: React.FC<AuthorityAlertBarProps> = ({
  settings,
  alerts,
  onDismissAlert,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (activeIndex >= alerts.length) {
      setActiveIndex(Math.max(0, alerts.length - 1));
    }
  }, [alerts.length, activeIndex]);

  if (alerts.length === 0) return null;

  const t = TRANSLATIONS[settings.language];
  const lang = settings.language;
  const current = alerts[activeIndex] ?? alerts[0];
  if (!current) return null;

  const getCategoryLabel = (category: AuthorityAlertCategory): string => {
    if (category === 'strike') return t.authorityAlertStrike;
    if (category === 'road_block') return t.authorityAlertRoadBlock;
    if (category === 'major_delay') return t.authorityAlertMajorDelay;
    return t.authorityAlertServiceNotice;
  };

  const getSeverityStyles = (severity: AuthorityAlertSeverity) => {
    if (severity === 'critical') {
      return {
        container:
          'bg-red-50 dark:bg-red-950/45 border-red-300 dark:border-red-700/70 text-red-950 dark:text-red-100',
        label: 'text-red-700 dark:text-red-300',
        iconBg: 'bg-red-600 text-white',
      };
    }
    if (severity === 'warning') {
      return {
        container:
          'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/70 text-amber-950 dark:text-amber-100',
        label: 'text-amber-800 dark:text-amber-300',
        iconBg: 'bg-amber-500 text-slate-950',
      };
    }
    return {
      container:
        'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700/70 text-blue-950 dark:text-blue-100',
      label: 'text-blue-700 dark:text-blue-300',
      iconBg: 'bg-blue-600 text-white',
    };
  };

  const renderCategoryIcon = (category: AuthorityAlertCategory) => {
    if (category === 'strike') {
      return <Megaphone className="w-4 h-4" aria-hidden="true" />;
    }
    if (category === 'road_block') {
      return <Construction className="w-4 h-4" aria-hidden="true" />;
    }
    if (category === 'major_delay') {
      return <AlertTriangle className="w-4 h-4" aria-hidden="true" />;
    }
    return <ShieldCheck className="w-4 h-4" aria-hidden="true" />;
  };

  const styles = getSeverityStyles(current.severity);
  const title = lang === 'ta' ? current.titleTa : current.titleEn;
  const message = lang === 'ta' ? current.messageTa : current.messageEn;

  return (
    <section
      role="region"
      aria-label={getCategoryLabel(current.category)}
      aria-live="polite"
      className={`rounded-2xl border p-3.5 sm:p-4 transition-colors ${styles.container}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${styles.iconBg}`}
        >
          {renderCategoryIcon(current.category)}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`text-[11px] font-bold uppercase tracking-wide ${styles.label}`}>
              {getCategoryLabel(current.category)} · {current.authorityName}
            </p>
            {alerts.length > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev - 1 + alerts.length) % alerts.length)
                  }
                  aria-label="Previous alert"
                  className="w-7 h-7 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="font-mono-tabular text-[11px] font-semibold">
                  {activeIndex + 1}/{alerts.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % alerts.length)}
                  aria-label="Next alert"
                  className="w-7 h-7 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <h2 className="font-display text-sm sm:text-base font-bold leading-snug">
            {title}
          </h2>

          <p className="text-xs opacity-90 leading-relaxed">{message}</p>

          {current.affectedRoutes.length > 0 && (
            <p className="text-[11px] font-mono-tabular font-semibold pt-0.5">
              {t.authorityAlertAffectedRoutes}: {current.affectedRoutes.join(', ')}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onDismissAlert(current.id)}
          aria-label={t.authorityAlertDismiss}
          title={t.authorityAlertDismiss}
          className="min-h-[44px] min-w-[44px] -mt-1 -mr-1 rounded-xl hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center shrink-0 transition-colors"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
