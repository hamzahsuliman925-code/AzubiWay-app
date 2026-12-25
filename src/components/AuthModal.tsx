import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getCopy } from '../i18n/translations';
import { BrandMark } from './Header';

export const AuthModal: React.FC = () => {
  const { language, authModalOpen, closeAuthModal, signInWithGoogle } = useApp();
  const t = getCopy(language);

  if (!authModalOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xl azubi-fade-in">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label={t.auth.cancel}
          className="absolute top-4 end-4 w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-5">
          <BrandMark className="w-7 h-7" />
          <span className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-100">
            AzubiWay
          </span>
        </div>

        <h2
          id="auth-modal-title"
          className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 mb-2"
        >
          {t.auth.modalTitle}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
          {t.auth.modalDesc}
        </p>

        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="w-full py-3 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          {t.auth.continueGoogle}
        </button>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t.auth.emailNoteTitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {t.auth.emailNoteDesc}
          </p>
        </div>
      </div>
    </div>
  );
};
