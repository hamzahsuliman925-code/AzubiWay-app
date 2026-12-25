import React from 'react';
import { useApp } from '../contexts/AppContext';
import { getCopy } from '../i18n/translations';
import { BrandMark } from './Header';

export const Footer: React.FC = () => {
  const { language, navigate } = useApp();
  const t = getCopy(language);

  return (
    <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <BrandMark className="w-6 h-6" />
              <span className="font-display text-base font-extrabold text-slate-900 dark:text-slate-100">
                AzubiWay
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm">
              {t.footer.tagline}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-500 mt-2">
              {t.footer.sourceNotice}
            </p>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <button
              type="button"
              onClick={() => navigate('opportunities')}
              className="text-start text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              {t.nav.opportunities}
            </button>
            <button
              type="button"
              onClick={() => navigate('guides')}
              className="text-start text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              {t.nav.guides}
            </button>
            <button
              type="button"
              onClick={() => navigate('assistant')}
              className="text-start text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              {t.nav.assistant}
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="text-start text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              {t.nav.dashboard}
            </button>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <button
              type="button"
              onClick={() => navigate('impressum')}
              className="text-start text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              {t.footer.impressum}
            </button>
            <button
              type="button"
              onClick={() => navigate('datenschutz')}
              className="text-start text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              {t.footer.datenschutz}
            </button>
            <p className="text-xs text-slate-500 dark:text-slate-500 pt-2">
              © {new Date().getFullYear()} AzubiWay · Hamzah Suliman
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
