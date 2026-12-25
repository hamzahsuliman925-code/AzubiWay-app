import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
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
} from 'firebase/firestore';
import { useApp } from '../contexts/AppContext';
import { getCopy } from '../i18n/translations';
import { GERMAN_STATES, SECTORS } from '../data/germany';
import {
  OperationType,
  clipStr,
  db,
  handleFirestoreError,
  sanitizeId,
} from '../lib/firebase';
import { Company, ContentReview, Opportunity, UserProfile } from '../types';

export const AdminPage: React.FC = () => {
  const { language, user, isAdmin, authReady, notify } = useApp();
  const t = getCopy(language);
  const isAr = language === 'ar';

  const [tab, setTab] = useState<'overview' | 'opportunities' | 'companies' | 'reviews' | 'users'>(
    'overview'
  );
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [reviews, setReviews] = useState<ContentReview[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);

  // New Opportunity form
  const [oppTitle, setOppTitle] = useState('');
  const [oppOcc, setOppOcc] = useState('');
  const [oppCompany, setOppCompany] = useState('');
  const [oppCity, setOppCity] = useState('');
  const [oppState, setOppState] = useState('Berlin');
  const [oppSector, setOppSector] = useState(SECTORS[0].de);
  const [oppSalary1, setOppSalary1] = useState('1100');
  const [oppOrigin, setOppOrigin] = useState<'admin_verified' | 'demo_example'>('admin_verified');
  const [oppSourceUrl, setOppSourceUrl] = useState('');

  // New Company form
  const [compName, setCompName] = useState('');
  const [compSector, setCompSector] = useState(SECTORS[0].de);
  const [compCity, setCompCity] = useState('');
  const [compState, setCompState] = useState('Berlin');

  const loadAdminData = async () => {
    if (!isAdmin) return;
    try {
      const [oppsSnap, compSnap, revSnap, usersSnap] = await Promise.all([
        getDocs(query(collection(db, 'opportunities'), limit(100))),
        getDocs(query(collection(db, 'companies'), limit(100))),
        getDocs(query(collection(db, 'contentReviews'), limit(100))),
        getDocs(query(collection(db, 'users'), limit(100))),
      ]);
      setOpps(oppsSnap.docs.map((d) => ({ ...(d.data() as Omit<Opportunity, 'id'>), id: d.id })));
      setCompanies(compSnap.docs.map((d) => ({ ...(d.data() as Omit<Company, 'id'>), id: d.id })));
      setReviews(
        revSnap.docs.map((d) => ({ ...(d.data() as Omit<ContentReview, 'id'>), id: d.id }))
      );
      setUsersList(usersSnap.docs.map((d) => d.data() as UserProfile));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin-collections');
    }
  };

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isAdmin]);

  if (!authReady) return null;

  if (!isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-2">
          {t.admin.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.admin.accessDenied}</p>
      </div>
    );
  }

  const handleCreateOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const id = sanitizeId(`opp-${Date.now()}`);
    try {
      await setDoc(doc(db, 'opportunities', id), {
        titleDe: clipStr(oppTitle, 200),
        titleAr: '',
        occupation: clipStr(oppOcc || oppTitle, 160),
        sector: clipStr(oppSector, 80),
        companyName: clipStr(oppCompany, 160),
        companyId: '',
        city: clipStr(oppCity, 100),
        state: clipStr(oppState, 64),
        startDate: '2027-09-01',
        duration: '3 Jahre',
        salaryYear1: Math.max(0, Number(oppSalary1) || 0),
        salaryYear2: 0,
        salaryYear3: 0,
        germanLevel: 'B1',
        schoolRequirement: 'Realschulabschluss',
        descriptionDe: '',
        descriptionAr: '',
        requirementsDe: '',
        requirementsAr: '',
        sourceName: oppOrigin === 'admin_verified' ? 'AzubiWay Admin' : 'Beispieldaten',
        sourceUrl: clipStr(oppSourceUrl, 500),
        dataOrigin: oppOrigin,
        status: 'draft',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setOppTitle('');
      setOppOcc('');
      setOppCompany('');
      setOppCity('');
      setOppSourceUrl('');
      await loadAdminData();
      notify(isAr ? 'تم إنشاء المسودة بنجاح.' : 'Entwurf erstellt.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `opportunities/${id}`);
    }
  };

  const setOppStatus = async (oppId: string, status: Opportunity['status']) => {
    try {
      await updateDoc(doc(db, 'opportunities', oppId), {
        status,
        updatedAt: serverTimestamp(),
      });
      setOpps((prev) => prev.map((o) => (o.id === oppId ? { ...o, status } : o)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `opportunities/${oppId}`);
    }
  };

  const deleteOpp = async (oppId: string) => {
    try {
      await deleteDoc(doc(db, 'opportunities', oppId));
      setOpps((prev) => prev.filter((o) => o.id !== oppId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `opportunities/${oppId}`);
    }
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const id = sanitizeId(`comp-${Date.now()}`);
    try {
      await setDoc(doc(db, 'companies', id), {
        name: clipStr(compName, 160),
        sector: clipStr(compSector, 100),
        city: clipStr(compCity, 100),
        state: clipStr(compState, 64),
        website: '',
        descriptionDe: '',
        descriptionAr: '',
        verified: false,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCompName('');
      setCompCity('');
      await loadAdminData();
      notify(isAr ? 'تمت إضافة الشركة.' : 'Unternehmen angelegt.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `companies/${id}`);
    }
  };

  const updateReview = async (revId: string, status: ContentReview['status']) => {
    try {
      await updateDoc(doc(db, 'contentReviews', revId), {
        status,
        updatedAt: serverTimestamp(),
      });
      setReviews((prev) => prev.map((r) => (r.id === revId ? { ...r, status } : r)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `contentReviews/${revId}`);
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 azubi-fade-in">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-2">
          {t.admin.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.admin.subtitle}</p>
      </div>

      {/* Tabs */}
      <div className="overflow-x-auto pb-2 mb-6">
        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 gap-1">
          {(['overview', 'opportunities', 'companies', 'reviews', 'users'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                tab === id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {id === 'overview'
                ? t.admin.tabOverview
                : id === 'opportunities'
                  ? t.admin.tabOpportunities
                  : id === 'companies'
                    ? t.admin.tabCompanies
                    : id === 'reviews'
                      ? t.admin.tabReviews
                      : t.admin.tabUsers}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: t.admin.tabOpportunities, value: opps.length },
            { label: t.admin.tabCompanies, value: companies.length },
            { label: t.admin.tabReviews, value: reviews.filter((r) => r.status === 'open').length },
            { label: t.admin.tabUsers, value: usersList.length },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{stat.label}</p>
              <p className="font-mono-nums text-3xl font-bold text-slate-900 dark:text-white">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === 'opportunities' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleCreateOpp(e)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {t.admin.createOpp}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={oppTitle}
                onChange={(e) => setOppTitle(e.target.value)}
                placeholder="Titel (Deutsch) *"
                className={inputCls}
              />
              <input
                value={oppOcc}
                onChange={(e) => setOppOcc(e.target.value)}
                placeholder="Beruf"
                className={inputCls}
              />
              <input
                required
                value={oppCompany}
                onChange={(e) => setOppCompany(e.target.value)}
                placeholder="Unternehmen *"
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                required
                value={oppCity}
                onChange={(e) => setOppCity(e.target.value)}
                placeholder="Stadt *"
                className={inputCls}
              />
              <select
                value={oppState}
                onChange={(e) => setOppState(e.target.value)}
                className={inputCls}
              >
                {GERMAN_STATES.map((s) => (
                  <option key={s.code} value={s.nameDe}>
                    {s.nameDe}
                  </option>
                ))}
              </select>
              <select
                value={oppSector}
                onChange={(e) => setOppSector(e.target.value)}
                className={inputCls}
              >
                {SECTORS.map((s) => (
                  <option key={s.id} value={s.de}>
                    {s.de}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={oppSalary1}
                onChange={(e) => setOppSalary1(e.target.value)}
                placeholder="Gehalt Jahr 1"
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={oppOrigin}
                onChange={(e) => setOppOrigin(e.target.value as typeof oppOrigin)}
                className={inputCls}
              >
                <option value="admin_verified">admin_verified</option>
                <option value="demo_example">demo_example</option>
              </select>
              <input
                value={oppSourceUrl}
                onChange={(e) => setOppSourceUrl(e.target.value)}
                placeholder="Original-URL (https://...)"
                className={inputCls}
              />
              <button
                type="submit"
                className="py-2 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                {t.admin.createOpp}
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="p-4 text-start font-semibold">Titel</th>
                  <th className="p-4 text-start font-semibold">Ort</th>
                  <th className="p-4 text-start font-semibold">Quelle</th>
                  <th className="p-4 text-start font-semibold">Status</th>
                  <th className="p-4 text-end font-semibold">Aktionen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {opps.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500">
                      —
                    </td>
                  </tr>
                ) : (
                  opps.map((o) => (
                    <tr key={o.id}>
                      <td className="p-4 font-medium text-slate-900 dark:text-white">
                        {o.titleDe}
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-400">
                        {o.city}, {o.state}
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-400">{o.dataOrigin}</td>
                      <td className="p-4 font-semibold text-slate-800 dark:text-slate-200">
                        {o.status}
                      </td>
                      <td className="p-4 text-end space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void setOppStatus(o.id, 'published')}
                          className="text-xs font-semibold text-blue-700 dark:text-blue-400 cursor-pointer"
                        >
                          {t.admin.publish}
                        </button>
                        <button
                          type="button"
                          onClick={() => void setOppStatus(o.id, 'archived')}
                          className="text-xs font-semibold text-slate-600 dark:text-slate-400 cursor-pointer"
                        >
                          {t.admin.archive}
                        </button>
                        <button
                          type="button"
                          aria-label="Delete"
                          onClick={() => void deleteOpp(o.id)}
                          className="inline-flex align-middle text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'companies' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleCreateCompany(e)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 grid grid-cols-1 sm:grid-cols-5 gap-3"
          >
            <input
              required
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
              placeholder="Unternehmensname *"
              className={inputCls}
            />
            <select
              value={compSector}
              onChange={(e) => setCompSector(e.target.value)}
              className={inputCls}
            >
              {SECTORS.map((s) => (
                <option key={s.id} value={s.de}>
                  {s.de}
                </option>
              ))}
            </select>
            <input
              required
              value={compCity}
              onChange={(e) => setCompCity(e.target.value)}
              placeholder="Stadt *"
              className={inputCls}
            />
            <select
              value={compState}
              onChange={(e) => setCompState(e.target.value)}
              className={inputCls}
            >
              {GERMAN_STATES.map((s) => (
                <option key={s.code} value={s.nameDe}>
                  {s.nameDe}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="py-2 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              {t.admin.createCompany}
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
            {companies.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">—</p>
            ) : (
              companies.map((c) => (
                <div key={c.id} className="p-4 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{c.name}</p>
                    <p className="text-xs text-slate-500">
                      {c.sector} · {c.city}, {c.state} · {c.verified ? 'Verifiziert' : 'Ungeprüft'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, 'companies', c.id), {
                            verified: !c.verified,
                            updatedAt: serverTimestamp(),
                          });
                          setCompanies((prev) =>
                            prev.map((x) => (x.id === c.id ? { ...x, verified: !x.verified } : x))
                          );
                        } catch (err) {
                          handleFirestoreError(err, OperationType.UPDATE, `companies/${c.id}`);
                        }
                      }}
                      className="text-xs font-semibold text-blue-700 dark:text-blue-400 cursor-pointer"
                    >
                      {c.verified ? 'Aufheben' : 'Verifizieren'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteDoc(doc(db, 'companies', c.id));
                          setCompanies((prev) => prev.filter((x) => x.id !== c.id));
                        } catch (err) {
                          handleFirestoreError(err, OperationType.DELETE, `companies/${c.id}`);
                        }
                      }}
                      className="text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
          {reviews.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">—</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {r.targetType} · {r.targetId || '—'} · {r.status}
                  </p>
                  <p className="text-sm text-slate-900 dark:text-white mt-1">{r.reason}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void updateReview(r.id, 'resolved')}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-700 text-white cursor-pointer"
                  >
                    Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateReview(r.id, 'dismissed')}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="p-4 text-start font-semibold">Name</th>
                <th className="p-4 text-start font-semibold">E-Mail</th>
                <th className="p-4 text-start font-semibold">Sprache</th>
                <th className="p-4 text-start font-semibold">Bundesland</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {usersList.map((u) => (
                <tr key={u.uid}>
                  <td className="p-4 font-medium text-slate-900 dark:text-white">
                    {u.displayName}
                  </td>
                  <td className="p-4 text-slate-600 dark:text-slate-400">{u.email}</td>
                  <td className="p-4 text-slate-600 dark:text-slate-400">{u.preferredLanguage}</td>
                  <td className="p-4 text-slate-600 dark:text-slate-400">
                    {u.targetState || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
