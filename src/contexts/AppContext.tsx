import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  deleteUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OWNER_ADMIN_EMAIL,
  OperationType,
  auth,
  clipStr,
  db,
  googleProvider,
  handleFirestoreError,
  testFirestoreConnection,
} from '../lib/firebase';
import { Language, PageId, Theme, UserProfile } from '../types';

interface Toast {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  theme: Theme;
  toggleTheme: () => void;
  page: PageId;
  navigate: (page: PageId) => void;
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
  saveUserProfile: (patch: Partial<UserProfile>) => Promise<void>;
  deleteAccountAndData: () => Promise<void>;
  notify: (message: string, tone?: 'info' | 'success' | 'error') => void;
  toast: Toast | null;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('azubiway_lang');
    return saved === 'ar' || saved === 'de' ? saved : 'de';
  });

  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('azubiway_theme');
    return saved === 'dark' || saved === 'light' ? saved : 'light';
  });

  const validPages: PageId[] = [
    'home',
    'opportunities',
    'guides',
    'assistant',
    'dashboard',
    'admin',
    'impressum',
    'datenschutz',
  ];

  const [page, setPage] = useState<PageId>(() => {
    const hash = window.location.hash.replace(/^#\/?/, '') as PageId;
    return validPages.includes(hash) ? hash : 'home';
  });

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '') as PageId;
      if (validPages.includes(hash)) {
        setPage(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  const notify = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Sync HTML dir/lang with active language
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('azubiway_lang', language);
  }, [language]);

  // Sync Tailwind v4 .dark class on root element
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('azubiway_theme', theme);
  }, [theme]);

  // Boot Firestore connection probe once
  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  // Auth listener & profile/admin sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (!fbUser) {
        setProfile(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      // Check admin status: verified owner email OR server-managed admins/{uid} doc
      let adminFlag =
        fbUser.emailVerified && fbUser.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase();

      if (!adminFlag) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
          if (adminSnap.exists()) {
            adminFlag = true;
          }
        } catch {
          // Non-admin read denial is expected when doc doesn't exist
        }
      }
      setIsAdmin(adminFlag);

      // Load or create user profile (only when email verified, matching security rules)
      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else if (fbUser.emailVerified && fbUser.email) {
          const newProfile: UserProfile = {
            uid: fbUser.uid,
            displayName: clipStr(fbUser.displayName || fbUser.email.split('@')[0], 120) || 'AzubiWay User',
            email: clipStr(fbUser.email, 200),
            preferredLanguage: language,
            targetState: '',
            targetOccupation: '',
            germanLevel: '',
            city: '',
            phone: '',
            bio: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          setProfile(newProfile);
        }
      } catch (err) {
        console.error('Profile sync error:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'de' ? 'ar' : 'de'));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const navigate = useCallback((nextPage: PageId) => {
    setPage(nextPage);
    if (window.location.hash !== `#${nextPage}`) {
      window.location.hash = nextPage;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      notify(language === 'ar' ? 'تم تسجيل الدخول بنجاح.' : 'Erfolgreich angemeldet.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Anmeldung fehlgeschlagen.';
      notify(msg, 'error');
    }
  }, [language, notify]);

  const logOut = useCallback(async () => {
    try {
      await signOut(auth);
      if (page === 'dashboard' || page === 'admin') {
        setPage('home');
      }
      notify(language === 'ar' ? 'تم تسجيل الخروج.' : 'Erfolgreich abgemeldet.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Logout error', 'error');
    }
  }, [language, notify, page]);

  const saveUserProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!user) return;
      const userPath = `users/${user.uid}`;
      try {
        const ref = doc(db, 'users', user.uid);
        const updatePayload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (patch.displayName !== undefined) updatePayload.displayName = clipStr(patch.displayName, 120) || 'AzubiWay User';
        if (patch.preferredLanguage === 'de' || patch.preferredLanguage === 'ar') {
          updatePayload.preferredLanguage = patch.preferredLanguage;
        }
        if (patch.targetState !== undefined) updatePayload.targetState = clipStr(patch.targetState, 64);
        if (patch.targetOccupation !== undefined) updatePayload.targetOccupation = clipStr(patch.targetOccupation, 160);
        if (patch.germanLevel !== undefined) updatePayload.germanLevel = patch.germanLevel;
        if (patch.city !== undefined) updatePayload.city = clipStr(patch.city, 100);
        if (patch.phone !== undefined) updatePayload.phone = clipStr(patch.phone, 40);
        if (patch.bio !== undefined) updatePayload.bio = clipStr(patch.bio, 1000);

        await updateDoc(ref, updatePayload);
        setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }
    },
    [user]
  );

  const deleteAccountAndData = useCallback(async () => {
    if (!user) return;
    const uid = user.uid;
    try {
      // Remove user-owned applications (bounded)
      const appsQ = query(collection(db, 'applications'), where('ownerId', '==', uid), limit(100));
      const appsSnap = await getDocs(appsQ);
      await Promise.all(appsSnap.docs.map((d) => deleteDoc(d.ref)));

      // Remove user-owned documents (bounded)
      const docsQ = query(collection(db, 'documents'), where('ownerId', '==', uid), limit(100));
      const docsSnap = await getDocs(docsQ);
      await Promise.all(docsSnap.docs.map((d) => deleteDoc(d.ref)));

      // Remove profile document
      await deleteDoc(doc(db, 'users', uid));

      // Remove Auth account (may require recent login)
      await deleteUser(user);
      setProfile(null);
      setUser(null);
      setIsAdmin(false);
      setPage('home');
      notify(
        language === 'ar'
          ? 'تم حذف حسابك وجميع بياناتك بنجاح.'
          : 'Ihr Konto und alle gespeicherten Daten wurden gelöscht.',
        'success'
      );
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('requires-recent-login')
          ? language === 'ar'
            ? 'لأسباب أمنية يرجى تسجيل الخروج والدخول مرة أخرى ثم إعادة محاولة الحذف.'
            : 'Aus Sicherheitsgründen bitte kurz ab- und wieder anmelden und den Löschvorgang erneut starten.'
          : err instanceof Error
            ? err.message
            : 'Account deletion failed.';
      notify(message, 'error');
    }
  }, [language, notify, user]);

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        theme,
        toggleTheme,
        page,
        navigate,
        user,
        profile,
        authReady,
        isAdmin,
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        signInWithGoogle,
        logOut,
        saveUserProfile,
        deleteAccountAndData,
        notify,
        toast,
        dismissToast: () => setToast(null),
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
