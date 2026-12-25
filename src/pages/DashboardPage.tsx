import React, { useEffect, useState } from 'react';
import { Heart, Plus, Printer, Trash2 } from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useApp } from '../contexts/AppContext';
import { getCopy } from '../i18n/translations';
import { APPLICATION_STATUS_LIST, GERMAN_LEVELS, GERMAN_STATES } from '../data/germany';
import {
  OperationType,
  clipStr,
  db,
  handleFirestoreError,
  sanitizeId,
} from '../lib/firebase';
import { ApplicationRecord, ApplicationStatus, SavedDocument } from '../types';

export const DashboardPage: React.FC = () => {
  const {
    language,
    user,
    profile,
    authReady,
    openAuthModal,
    saveUserProfile,
    deleteAccountAndData,
    notify,
    setLanguage,
  } = useApp();
  const t = getCopy(language);
  const isAr = language === 'ar';

  const [tab, setTab] = useState<'tracker' | 'docs' | 'profile'>('tracker');
  const [apps, setApps] = useState<ApplicationRecord[]>([]);
  const [docsList, setDocsList] = useState<SavedDocument[]>([]);
  const [printingDoc, setPrintingDoc] = useState<SavedDocument | null>(null);
  const [loading, setLoading] = useState(false);

  // Manual application entry form
  const [addingManual, setAddingManual] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newCity, setNewCity] = useState('');

  // Profile form
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [targetState, setTargetState] = useState(profile?.targetState || '');
  const [targetOccupation, setTargetOccupation] = useState(profile?.targetOccupation || '');
  const [germanLevel, setGermanLevel] = useState(profile?.germanLevel || '');
  const [city, setCity] = useState(profile?.city || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setTargetState(profile.targetState || '');
    setTargetOccupation(profile.targetOccupation || '');
    setGermanLevel(profile.germanLevel || '');
    setCity(profile.city || '');
    setPhone(profile.phone || '');
    setBio(profile.bio || '');
  }, [profile]);

  const loadUserData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const appsQ = query(
        collection(db, 'applications'),
        where('ownerId', '==', user.uid),
        limit(100)
      );
      const docsQ = query(
        collection(db, 'documents'),
        where('ownerId', '==', user.uid),
        limit(100)
      );
      const [appsSnap, docsSnap] = await Promise.all([getDocs(appsQ), getDocs(docsQ)]);
      setApps(
        appsSnap.docs.map((d) => ({ ...(d.data() as Omit<ApplicationRecord, 'id'>), id: d.id }))
      );
      setDocsList(
        docsSnap.docs.map((d) => ({ ...(d.data() as Omit<SavedDocument, 'id'>), id: d.id }))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'applications|documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && user) {
      void loadUserData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        ...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center azubi-fade-in">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mb-3">
          {t.dashboard.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mb-8">
          {t.auth.modalDesc}
        </p>
        <button
          type="button"
          onClick={openAuthModal}
          className="px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
        >
          {t.auth.signIn}
        </button>
      </div>
    );
  }

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newCompany.trim()) return;
    const id = sanitizeId(`app-${user.uid}-${Date.now()}`);
    try {
      await setDoc(doc(db, 'applications', id), {
        ownerId: user.uid,
        opportunityId: '',
        opportunityTitle: clipStr(newTitle, 220),
        companyName: clipStr(newCompany, 160),
        city: clipStr(newCity, 100),
        state: '',
        sourceUrl: '',
        sourceName: 'Manueller Eintrag',
        dataOrigin: 'manual',
        status: 'saved',
        isFavorite: false,
        appliedDate: '',
        reminderDate: '',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewTitle('');
      setNewCompany('');
      setNewCity('');
      setAddingManual(false);
      await loadUserData();
      notify(isAr ? 'تمت إضافة الطلب.' : 'Bewerbung hinzugefügt.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `applications/${id}`);
    }
  };

  const updateAppField = async (appId: string, patch: Record<string, unknown>) => {
    try {
      await updateDoc(doc(db, 'applications', appId), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      setApps((prev) =>
        prev.map((a) => (a.id === appId ? ({ ...a, ...patch } as ApplicationRecord) : a))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `applications/${appId}`);
    }
  };

  const removeApp = async (appId: string) => {
    try {
      await deleteDoc(doc(db, 'applications', appId));
      setApps((prev) => prev.filter((a) => a.id !== appId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `applications/${appId}`);
    }
  };

  const removeDoc = async (docId: string) => {
    try {
      await deleteDoc(doc(db, 'documents', docId));
      setDocsList((prev) => prev.filter((d) => d.id !== docId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `documents/${docId}`);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveUserProfile({
      displayName,
      targetState,
      targetOccupation,
      germanLevel: germanLevel as typeof profile extends { germanLevel?: infer L } ? L : '',
      city,
      phone,
      bio,
      preferredLanguage: language,
    });
    notify(t.dashboard.profileSaved, 'success');
  };

  const savedCount = apps.filter((a) => a.status === 'saved' || a.status === 'preparing').length;
  const appliedCount = apps.filter((a) => a.status === 'applied').length;
  const interviewCount = apps.filter((a) => a.status === 'interview' || a.status === 'offer').length;

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100';

  const handlePrintDoc = (d: SavedDocument) => {
    setPrintingDoc(d);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  return (
    <>
      {printingDoc && (
        <div
          dir="ltr"
          className="hidden print-only-sheet bg-white text-slate-900 font-sans text-sm leading-relaxed whitespace-pre-wrap"
        >
          <h2 className="text-lg font-bold mb-4">{printingDoc.title}</h2>
          <div>{printingDoc.contentDe}</div>
        </div>
      )}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 azubi-fade-in no-print">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-1">
            {t.dashboard.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {profile?.displayName || user.email} · {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTab('tracker');
            setAddingManual((p) => !p);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.dashboard.addManual}</span>
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: t.dashboard.savedStat, val: savedCount },
          { label: t.dashboard.appliedStat, val: appliedCount },
          { label: t.dashboard.interviewStat, val: interviewCount },
          { label: t.dashboard.docsStat, val: docsList.length },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{kpi.label}</p>
            <p className="font-mono-nums text-2xl font-bold text-slate-900 dark:text-white">
              {kpi.val}
            </p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 mb-6 gap-1">
        {(['tracker', 'docs', 'profile'] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {id === 'tracker'
              ? t.dashboard.tabTracker
              : id === 'docs'
                ? t.dashboard.tabDocs
                : t.dashboard.tabProfile}
          </button>
        ))}
      </div>

      {/* TRACKER TAB */}
      {tab === 'tracker' && (
        <div className="space-y-4">
          {addingManual && (
            <form
              onSubmit={(e) => void handleAddManual(e)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={isAr ? 'المسمى / المهنة *' : 'Ausbildungsstelle *'}
                className={inputCls}
              />
              <input
                required
                value={newCompany}
                onChange={(e) => setNewCompany(e.target.value)}
                placeholder={isAr ? 'اسم الشركة *' : 'Unternehmen *'}
                className={inputCls}
              />
              <input
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                placeholder={isAr ? 'المدينة' : 'Stadt'}
                className={inputCls}
              />
              <button
                type="submit"
                className="py-2 px-4 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold cursor-pointer"
              >
                {t.search.saveBtn}
              </button>
            </form>
          )}

          {loading ? (
            <div className="h-32 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
          ) : apps.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-600 dark:text-slate-400">
              {t.dashboard.emptyApps}
            </div>
          ) : (
            apps.map((appItem) => (
              <div
                key={appItem.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {appItem.opportunityTitle}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {appItem.companyName}
                      {appItem.city ? ` · ${appItem.city}` : ''}
                      {appItem.dataOrigin === 'demo_example'
                        ? ` · ${t.search.originDemo}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Favorite"
                      onClick={() =>
                        void updateAppField(appItem.id, { isFavorite: !appItem.isFavorite })
                      }
                      className={`w-9 h-9 inline-flex items-center justify-center rounded-lg border cursor-pointer ${
                        appItem.isFavorite
                          ? 'border-red-300 bg-red-50 text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400'
                          : 'border-slate-300 dark:border-slate-700 text-slate-400'
                      }`}
                    >
                      <Heart className="w-4 h-4" fill={appItem.isFavorite ? 'currentColor' : 'none'} />
                    </button>

                    <select
                      value={appItem.status}
                      onChange={(e) =>
                        void updateAppField(appItem.id, {
                          status: e.target.value as ApplicationStatus,
                        })
                      }
                      className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {APPLICATION_STATUS_LIST.map((st) => (
                        <option key={st} value={st}>
                          {t.status[st]}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      aria-label="Delete"
                      onClick={() => void removeApp(appItem.id)}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <label className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                    <span>{isAr ? 'تاريخ التذكير' : 'Erinnerung'}</span>
                    <input
                      type="date"
                      defaultValue={appItem.reminderDate || ''}
                      onBlur={(e) =>
                        void updateAppField(appItem.id, {
                          reminderDate: clipStr(e.target.value, 40),
                        })
                      }
                      className={inputCls}
                    />
                  </label>
                  <label className="sm:col-span-2 text-xs text-slate-500 dark:text-slate-400 space-y-1">
                    <span>{isAr ? 'ملاحظات شخصية' : 'Persönliche Notizen'}</span>
                    <input
                      type="text"
                      defaultValue={appItem.notes || ''}
                      placeholder={isAr ? 'اكتب ملاحظاتك...' : 'Notiz eingeben...'}
                      onBlur={(e) =>
                        void updateAppField(appItem.id, {
                          notes: clipStr(e.target.value, 3000),
                        })
                      }
                      className={inputCls}
                    />
                  </label>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* DOCUMENTS TAB */}
      {tab === 'docs' && (
        <div className="space-y-4">
          {docsList.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-600 dark:text-slate-400">
              {t.dashboard.emptyDocs}
            </div>
          ) : (
            docsList.map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{d.type}</p>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {d.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePrintDoc(d)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeDoc(d.id)}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <textarea
                  dir="ltr"
                  rows={6}
                  defaultValue={d.contentDe}
                  onBlur={async (e) => {
                    const nextVal = clipStr(e.target.value, 20000);
                    if (nextVal === d.contentDe) return;
                    try {
                      await updateDoc(doc(db, 'documents', d.id), {
                        contentDe: nextVal,
                        updatedAt: serverTimestamp(),
                      });
                      setDocsList((prev) =>
                        prev.map((x) => (x.id === d.id ? { ...x, contentDe: nextVal } : x))
                      );
                      notify(isAr ? 'تم حفظ التعديلات.' : 'Änderungen gespeichert.', 'success');
                    } catch (err) {
                      handleFirestoreError(err, OperationType.UPDATE, `documents/${d.id}`);
                    }
                  }}
                  className="w-full text-xs sm:text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-4 rounded-lg border border-slate-200 dark:border-slate-800 font-sans"
                />
              </div>
            ))
          )}
        </div>
      )}

      {/* PROFILE TAB */}
      {tab === 'profile' && (
        <div className="max-w-2xl space-y-8">
          <form
            onSubmit={(e) => void handleProfileSave(e)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400 space-y-1">
                <span>{isAr ? 'الاسم المعروض' : 'Anzeigename'}</span>
                <input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400 space-y-1">
                <span>{isAr ? 'لغة الواجهة المفضلة' : 'Sprache'}</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'de' | 'ar')}
                  className={inputCls}
                >
                  <option value="de">Deutsch (LTR)</option>
                  <option value="ar">العربية (RTL)</option>
                </select>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400 space-y-1">
                <span>{isAr ? 'الولاية المستهدفة' : 'Wunsch-Bundesland'}</span>
                <select
                  value={targetState}
                  onChange={(e) => setTargetState(e.target.value)}
                  className={inputCls}
                >
                  <option value="">—</option>
                  {GERMAN_STATES.map((s) => (
                    <option key={s.code} value={s.nameDe}>
                      {isAr ? `${s.nameAr} (${s.nameDe})` : s.nameDe}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400 space-y-1">
                <span>{t.guides.germanLevel}</span>
                <select
                  value={germanLevel}
                  onChange={(e) => setGermanLevel(e.target.value)}
                  className={inputCls}
                >
                  <option value="">—</option>
                  {GERMAN_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <input
              value={targetOccupation}
              onChange={(e) => setTargetOccupation(e.target.value)}
              placeholder={isAr ? 'المهنة المستهدفة' : 'Wunschberuf'}
              className={inputCls}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={isAr ? 'المدينة' : 'Stadt'}
                className={inputCls}
              />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={isAr ? 'رقم الهاتف' : 'Telefon'}
                className={inputCls}
              />
            </div>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={isAr ? 'نبذة مختصرة عنك...' : 'Kurze Beschreibung...'}
              className={inputCls}
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              {t.dashboard.saveProfile}
            </button>
          </form>

          {/* Secure Account Deletion */}
          <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 p-6 space-y-3">
            <h3 className="text-sm font-bold text-red-700 dark:text-red-400">
              {t.auth.deleteAccount}
            </h3>
            {!confirmDeleteOpen ? (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="px-4 py-2 rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                {t.auth.deleteAccount}
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-700 dark:text-slate-300">{t.auth.deleteConfirm}</p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void deleteAccountAndData()}
                    className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    {isAr ? 'تأكيد الحذف النهائي' : 'Endgültig löschen'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    {t.auth.cancel}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      </div>
    </>
  );
};
