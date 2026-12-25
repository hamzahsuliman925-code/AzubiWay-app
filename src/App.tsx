import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { AppProvider, useApp } from './contexts/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { OfflineBanner } from './components/OfflineBanner';
import { HomePage } from './pages/HomePage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { GuidesPage } from './pages/GuidesPage';
import { AssistantPage } from './pages/AssistantPage';
import { DashboardPage } from './pages/DashboardPage';
import { AdminPage } from './pages/AdminPage';
import { LegalPage } from './pages/LegalPage';
import { isNativeApp } from './lib/api';

const AppShell: React.FC = () => {
  const { page, navigate, theme, toast, dismissToast } = useApp();
  const pageRef = useRef(page);
  pageRef.current = page;

  // Native Android hardware back button, StatusBar theme sync & SplashScreen hide
  useEffect(() => {
    if (!isNativeApp()) return;
    let removeBackListener: (() => void) | undefined;

    void (async () => {
      try {
        const [{ App: CapApp }, { SplashScreen }] = await Promise.all([
          import('@capacitor/app'),
          import('@capacitor/splash-screen'),
        ]);
        await SplashScreen.hide();
        const sub = await CapApp.addListener('backButton', ({ canGoBack }) => {
          if (pageRef.current !== 'home') {
            if (canGoBack) {
              window.history.back();
            } else {
              navigate('home');
            }
          } else {
            void CapApp.exitApp();
          }
        });
        removeBackListener = () => {
          void sub.remove();
        };
      } catch {
        // Ignore on unsupported environments
      }
    })();

    return () => {
      removeBackListener?.();
    };
  }, [navigate]);

  useEffect(() => {
    if (!isNativeApp()) return;
    void (async () => {
      try {
        const { StatusBar, Style } = await import('@capacitor/status-bar');
        await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
        await StatusBar.setBackgroundColor({
          color: theme === 'dark' ? '#020617' : '#ffffff',
        });
      } catch {
        // Ignore
      }
    })();
  }, [theme]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-lg focus:bg-blue-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Zum Hauptinhalt / انتقل إلى المحتوى الرئيسي
      </a>
      <Header />
      <main id="main-content" className="flex-1">
        {page === 'home' && <HomePage />}
        {page === 'opportunities' && <OpportunitiesPage />}
        {page === 'guides' && <GuidesPage />}
        {page === 'assistant' && <AssistantPage />}
        {page === 'dashboard' && <DashboardPage />}
        {page === 'admin' && <AdminPage />}
        {page === 'impressum' && <LegalPage type="impressum" />}
        {page === 'datenschutz' && <LegalPage type="datenschutz" />}
      </main>
      <Footer />
      <AuthModal />
      <OfflineBanner />

      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-5 end-5 z-50 max-w-sm rounded-lg border px-4 py-3 shadow-lg flex items-center gap-3 text-sm azubi-fade-in ${
            toast.tone === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-100'
              : toast.tone === 'error'
                ? 'bg-red-50 border-red-300 text-red-950 dark:bg-red-950 dark:border-red-800 dark:text-red-100'
                : 'bg-white border-slate-300 text-slate-900 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100'
          }`}
        >
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            aria-label="Close"
            onClick={dismissToast}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
