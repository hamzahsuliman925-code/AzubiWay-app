import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const OfflineBanner: React.FC = () => {
  const { language } = useApp();
  const isAr = language === 'ar';
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    let cleanupNative: (() => void) | undefined;
    void (async () => {
      try {
        const { Network } = await import('@capacitor/network');
        const status = await Network.getStatus();
        setIsOnline(status.connected);
        const listener = await Network.addListener('networkStatusChange', (s) => {
          setIsOnline(s.connected);
        });
        cleanupNative = () => {
          void listener.remove();
        };
      } catch {
        // Fallback to window online/offline events on web
      }
    })();

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      cleanupNative?.();
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 start-4 end-4 sm:start-auto sm:end-4 sm:max-w-sm z-50 flex items-center gap-2.5 rounded-xl bg-amber-600 text-white px-4 py-3 text-xs sm:text-sm font-semibold shadow-lg no-print"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {isAr
          ? 'لا يوجد اتصال بالإنترنت — قد لا تعمل بعض الميزات الحية مؤقتاً.'
          : 'Keine Internetverbindung — Live-Suche und KI sind vorübergehend nicht verfügbar.'}
      </span>
    </div>
  );
};
