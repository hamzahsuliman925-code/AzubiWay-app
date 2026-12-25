import { Capacitor } from '@capacitor/core';

/**
 * Resolves backend API URLs cleanly across Web and native Capacitor Android.
 * - On web/PWA: uses relative paths ('/api/...') hitting the same-origin Express server.
 * - On native Android: routes '/api/...' over HTTPS to VITE_API_BASE_URL (defaulting to https://azubiway.ai.studio).
 */
const DEFAULT_NATIVE_API_ORIGIN = 'https://azubiway.ai.studio';

export function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (Capacitor.isNativePlatform()) {
    return (configured || DEFAULT_NATIVE_API_ORIGIN).replace(/\/+$/, '');
  }
  return configured ? configured.replace(/\/+$/, '') : '';
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalized}`;
}

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}
