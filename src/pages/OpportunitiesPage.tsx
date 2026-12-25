import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flag,
  Languages,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  collection,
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
import { GERMAN_STATES, SECTORS } from '../data/germany';
import { DEMO_REFERENCE_OPPORTUNITIES } from '../data/professions';
import {
  OperationType,
  clipStr,
  db,
  handleFirestoreError,
  sanitizeId,
} from '../lib/firebase';
import { Opportunity } from '../types';
import { apiUrl } from '../lib/api';

const PAGE_SIZE = 12;

export const OpportunitiesPage: React.FC = () => {
  const { language, user, openAuthModal, notify } = useApp();
  const t = getCopy(language);
  const isAr = language === 'ar';

  // Default to genuine live search from Bundesagentur für Arbeit
  const [sourceMode, setSourceMode] = useState<'live' | 'catalog'>('live');
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [radiusKm, setRadiusKm] = useState<string>('50');
  const [publishedDays, setPublishedDays] = useState<string>('');
  const [sectorFilter, setSectorFilter] = useState('');
  const [minSalary, setMinSalary] = useState<number>(0);

  const [page, setPage] = useState(1);
  const [totalMatches, setTotalMatches] = useState(0);
  const [lastFetchedAt, setLastFetchedAt] = useState('');

  const [catalogListings, setCatalogListings] = useState<Opportunity[]>([]);
  const [liveListings, setLiveListings] = useState<Opportunity[]>([]);
  const [liveAvailable, setLiveAvailable] = useState<boolean | null>(null);
  const [liveReason, setLiveReason] = useState('');
  const [loading, setLoading] = useState(false);

  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);

  // Full live job details + Arabic explanation
  const [detailLoading, setDetailLoading] = useState(false);
  const [liveDetailDesc, setLiveDetailDesc] = useState('');
  const [liveDetailSchool, setLiveDetailSchool] = useState('');
  const [liveDetailUrl, setLiveDetailUrl] = useState('');
  const [liveDetailSalaries, setLiveDetailSalaries] = useState<[number, number, number]>([0, 0, 0]);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainResult, setExplainResult] = useState<{
    translation: string;
    explanationAr: string;
    keyTerms: Array<{ termDe: string; meaningAr: string }>;
  } | null>(null);
  const [explainError, setExplainError] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const runLiveSearch = async (opts?: {
    targetPage?: number;
    was?: string;
    wo?: string;
    bundesland?: string;
    umkreis?: string;
    days?: string;
  }) => {
    const nextPage = opts?.targetPage ?? 1;
    const qWas = opts?.was ?? searchQuery;
    const qWo = opts?.wo ?? cityFilter;
    const qState = opts?.bundesland ?? stateFilter;
    const qRadius = opts?.umkreis ?? radiusKm;
    const qDays = opts?.days ?? publishedDays;

    setLoading(true);
    setLiveAvailable(null);
    setLiveReason('');
    setPage(nextPage);

    try {
      const params = new URLSearchParams();
      if (qWas.trim()) params.set('was', qWas.trim());
      if (qWo.trim()) params.set('wo', qWo.trim());
      if (qState.trim()) params.set('bundesland', qState.trim());
      if ((qWo.trim() || qState.trim()) && qRadius) params.set('umkreis', qRadius);
      if (qDays) params.set('veroeffentlichtseit', qDays);
      params.set('page', String(nextPage));
      params.set('size', String(PAGE_SIZE));

      const res = await fetch(apiUrl(`/api/jobs/ba-search?${params.toString()}`));
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        available: boolean;
        reason?: string;
        totalMatches?: number;
        fetchedAt?: string;
        listings: Opportunity[];
      };

      setLiveAvailable(Boolean(data.available));
      setLiveReason(data.reason || '');
      setTotalMatches(typeof data.totalMatches === 'number' ? data.totalMatches : 0);
      setLastFetchedAt(data.fetchedAt || '');
      setLiveListings(Array.isArray(data.listings) ? data.listings : []);
    } catch (err) {
      setLiveAvailable(false);
      setLiveReason(err instanceof Error ? err.message : 'Network error');
      setLiveListings([]);
      setTotalMatches(0);
    } finally {
      setLoading(false);
    }
  };

  // Pick up optional quick search handed off from HomePage
  useEffect(() => {
    let initialWas = '';
    let initialWo = '';
    try {
      const raw = sessionStorage.getItem('azubiway_initial_search');
      if (raw) {
        sessionStorage.removeItem('azubiway_initial_search');
        const parsed = JSON.parse(raw) as { was?: string; wo?: string };
        initialWas = parsed.was || '';
        initialWo = parsed.wo || '';
        if (initialWas) setSearchQuery(initialWas);
        if (initialWo) setCityFilter(initialWo);
      }
    } catch {
      // Ignore storage errors
    }
    void runLiveSearch({ targetPage: 1, was: initialWas, wo: initialWo });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load published opportunities from Firestore for the separate curated/demo tab
  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      try {
        const q = query(
          collection(db, 'opportunities'),
          where('status', '==', 'published'),
          limit(50)
        );
        const snap = await getDocs(q);
        const dbItems: Opportunity[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<Opportunity, 'id'>),
          id: d.id,
        }));
        if (active) {
          setCatalogListings(dbItems);
        }
      } catch (err) {
        console.error('Failed to read published opportunities:', err);
      }
    };
    void loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  // Fetch user saved IDs if signed in
  useEffect(() => {
    if (!user) {
      setSavedIds(new Set());
      return;
    }
    let active = true;
    const loadSaved = async () => {
      try {
        const q = query(
          collection(db, 'applications'),
          where('ownerId', '==', user.uid),
          limit(100)
        );
        const snap = await getDocs(q);
        const ids = new Set<string>();
        snap.docs.forEach((d) => {
          const oppId = (d.data() as { opportunityId?: string }).opportunityId;
          if (oppId) ids.add(oppId);
        });
        if (active) setSavedIds(ids);
      } catch {
        // Non-fatal UI hint failure
      }
    };
    void loadSaved();
    return () => {
      active = false;
    };
  }, [user]);

  const openOpportunityModal = async (opp: Opportunity) => {
    setSelectedOpp(opp);
    setReportOpen(false);
    setExplainResult(null);
    setExplainError('');
    setLiveDetailDesc('');
    setLiveDetailSchool('');
    setLiveDetailUrl(opp.sourceUrl || '');
    setLiveDetailSalaries([opp.salaryYear1 || 0, opp.salaryYear2 || 0, opp.salaryYear3 || 0]);

    if (opp.dataOrigin === 'official_api' && opp.referenceNumber) {
      setDetailLoading(true);
      try {
        const res = await fetch(
          apiUrl(`/api/jobs/ba-details?refnr=${encodeURIComponent(opp.referenceNumber)}`)
        );
        const d = (await res.json()) as {
          available?: boolean;
          descriptionDe?: string;
          schoolRequirement?: string;
          salaryYear1?: number;
          salaryYear2?: number;
          salaryYear3?: number;
          sourceUrl?: string;
        };
        if (d.available) {
          if (d.descriptionDe) setLiveDetailDesc(d.descriptionDe);
          if (d.schoolRequirement) setLiveDetailSchool(d.schoolRequirement);
          if (d.sourceUrl) setLiveDetailUrl(d.sourceUrl);
          if (d.salaryYear1 || d.salaryYear2 || d.salaryYear3) {
            setLiveDetailSalaries([d.salaryYear1 || 0, d.salaryYear2 || 0, d.salaryYear3 || 0]);
          }
        }
      } catch {
        // Keep base summary visible
      } finally {
        setDetailLoading(false);
      }
    }
  };

  const handleExplainInArabic = async () => {
    if (!selectedOpp) return;
    const sourceText = (liveDetailDesc || selectedOpp.descriptionDe || selectedOpp.titleDe).slice(
      0,
      3600
    );
    setExplainLoading(true);
    setExplainError('');
    try {
      const res = await fetch(apiUrl('/api/ai/translate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sourceText, direction: 'de-to-ar' }),
      });
      const data = (await res.json()) as {
        translation?: string;
        explanationAr?: string;
        keyTerms?: Array<{ termDe: string; meaningAr: string }>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setExplainResult({
        translation: data.translation || '',
        explanationAr: data.explanationAr || '',
        keyTerms: Array.isArray(data.keyTerms) ? data.keyTerms : [],
      });
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setExplainLoading(false);
    }
  };

  const allCatalog = useMemo(() => {
    return [...catalogListings, ...DEMO_REFERENCE_OPPORTUNITIES];
  }, [catalogListings]);

  const displayedListings = useMemo(() => {
    if (sourceMode === 'live') return liveListings;
    return allCatalog.filter((item) => {
      if (searchQuery.trim()) {
        const needle = searchQuery.trim().toLowerCase();
        const hay = [
          item.titleDe,
          item.titleAr,
          item.occupation,
          item.companyName,
          item.city,
          item.state,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      if (cityFilter.trim()) {
        if (!item.city.toLowerCase().includes(cityFilter.trim().toLowerCase())) return false;
      }
      if (stateFilter) {
        if (!item.state.toLowerCase().includes(stateFilter.toLowerCase())) return false;
      }
      if (sectorFilter) {
        const sectorObj = SECTORS.find((s) => s.id === sectorFilter);
        if (sectorObj && item.sector && item.sector !== sectorObj.de) return false;
      }
      if (minSalary > 0) {
        if ((item.salaryYear1 || 0) < minSalary) return false;
      }
      return true;
    });
  }, [allCatalog, cityFilter, liveListings, minSalary, searchQuery, sectorFilter, sourceMode, stateFilter]);

  const handleSaveOpportunity = async (opp: Opportunity) => {
    if (!user) {
      openAuthModal();
      return;
    }
    const appDocId = sanitizeId(`${user.uid}_${opp.id}`);
    const path = `applications/${appDocId}`;
    try {
      if (savedIds.has(opp.id)) {
        await updateDoc(doc(db, 'applications', appDocId), {
          isFavorite: true,
          updatedAt: serverTimestamp(),
        });
        notify(isAr ? 'الفرصة محفوظة بالفعل في حسابك.' : 'Bereits im Konto gespeichert.', 'info');
        return;
      }
      await setDoc(doc(db, 'applications', appDocId), {
        ownerId: user.uid,
        opportunityId: clipStr(opp.id, 160),
        opportunityTitle: clipStr(opp.titleDe, 220),
        companyName: clipStr(opp.companyName, 160),
        city: clipStr(opp.city, 100),
        state: clipStr(opp.state, 64),
        sourceUrl: clipStr(opp.sourceUrl, 500),
        sourceName: clipStr(opp.sourceName, 160),
        dataOrigin: opp.dataOrigin,
        status: 'saved',
        isFavorite: true,
        appliedDate: '',
        reminderDate: '',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSavedIds((prev) => new Set(prev).add(opp.id));
      notify(isAr ? 'تم حفظ الفرصة في لوحة التحكم.' : 'Ausbildungsplatz gespeichert.', 'success');
    } catch (err) {
      handleFirestoreError(err, savedIds.has(opp.id) ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedOpp || !reportReason.trim()) {
      if (!user) openAuthModal();
      return;
    }
    setSubmittingReport(true);
    const revId = sanitizeId(`rev-${user.uid}-${Date.now()}`);
    try {
      await setDoc(doc(db, 'contentReviews', revId), {
        reporterId: user.uid,
        targetType: 'opportunity',
        targetId: clipStr(selectedOpp.id, 160),
        reason: clipStr(reportReason, 1000),
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReportOpen(false);
      setReportReason('');
      notify(
        isAr ? 'تم إرسال ملاحظتك لفريق المراجعة.' : 'Vielen Dank — Ihr Hinweis wurde übermittelt.',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `contentReviews/${revId}`);
    } finally {
      setSubmittingReport(false);
    }
  };

  const originText = (origin: Opportunity['dataOrigin']) => {
    if (origin === 'official_api') return t.search.originOfficial;
    if (origin === 'admin_verified') return t.search.originVerified;
    return t.search.originDemo;
  };

  const totalPages = Math.max(1, Math.min(50, Math.ceil(totalMatches / PAGE_SIZE)));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 azubi-fade-in">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-2">
          {t.search.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
          {t.search.subtitle}
        </p>
      </div>

      {/* Source switcher segmented control */}
      <div className="inline-flex flex-wrap items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 mb-6 gap-1">
        <button
          type="button"
          onClick={() => setSourceMode('live')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            sourceMode === 'live'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t.search.sourceLive}
        </button>
        <button
          type="button"
          onClick={() => setSourceMode('catalog')}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            sourceMode === 'catalog'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t.search.sourceCatalog}
        </button>
      </div>

      {/* Filter Toolbar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (sourceMode === 'live') void runLiveSearch({ targetPage: 1 });
        }}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 mb-8"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.search.queryPlaceholder}
              className="w-full ps-9 pe-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <input
            type="text"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            placeholder={t.search.cityPlaceholder}
            className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            aria-label={t.search.allStates}
            className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="">{t.search.allStates}</option>
            {GERMAN_STATES.map((st) => (
              <option key={st.code} value={st.nameDe}>
                {isAr ? `${st.nameAr} (${st.nameDe})` : st.nameDe}
              </option>
            ))}
          </select>

          {sourceMode === 'live' ? (
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {loading ? '...' : t.search.searchBtn}
            </button>
          ) : (
            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              aria-label={t.search.allSectors}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">{t.search.allSectors}</option>
              {SECTORS.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {isAr ? sec.ar : sec.de}
                </option>
              ))}
            </select>
          )}
        </div>

        {sourceMode === 'live' ? (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              <label className="flex items-center gap-2">
                <span>{isAr ? 'نطاق المسافة:' : 'Umkreis:'}</span>
                <select
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(e.target.value)}
                  className="px-2.5 py-1.5 text-xs sm:text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="25">25 km</option>
                  <option value="50">50 km</option>
                  <option value="100">100 km</option>
                  <option value="200">200 km</option>
                </select>
              </label>

              <label className="flex items-center gap-2">
                <span>{isAr ? 'تاريخ النشر:' : 'Veröffentlicht:'}</span>
                <select
                  value={publishedDays}
                  onChange={(e) => setPublishedDays(e.target.value)}
                  className="px-2.5 py-1.5 text-xs sm:text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="">{isAr ? 'الكل' : 'Alle'}</option>
                  <option value="7">{isAr ? 'آخر 7 أيام' : 'Letzte 7 Tage'}</option>
                  <option value="30">{isAr ? 'آخر 30 يوماً' : 'Letzte 30 Tage'}</option>
                </select>
              </label>
            </div>

            {liveAvailable && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                {totalMatches.toLocaleString(isAr ? 'ar-DE' : 'de-DE')}{' '}
                {isAr ? 'فرصة حقيقية من وكالة العمل' : 'echte Plätze (Bundesagentur für Arbeit)'}
                {lastFetchedAt ? ` · ${lastFetchedAt.slice(0, 10)}` : ''}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <label className="flex items-center gap-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              <span>{t.search.minSalary}:</span>
              <input
                type="number"
                min={0}
                max={2500}
                step={50}
                value={minSalary || ''}
                onChange={(e) => setMinSalary(Number(e.target.value) || 0)}
                placeholder="0"
                className="w-24 px-2.5 py-1.5 text-sm font-mono-nums rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </label>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {displayedListings.length} {t.search.resultsCount}
            </p>
          </div>
        )}
      </form>

      {/* Catalog transparency notice */}
      {sourceMode === 'catalog' && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs sm:text-sm text-amber-950 dark:text-amber-200 mb-6">
          {isAr
            ? 'تنبيه: يعرض هذا القسم العروض الموثّقة من الإدارة بالإضافة إلى أمثلة توضيحية مكتوب عليها بوضوح "مثال توضيحي (ليس شاغراً حقيقياً)". للبحث عن شواغر حقيقية مباشرة، استخدم تبويب "بحث مباشر (وكالة العمل الاتحادية)".'
            : 'Hinweis: Hier werden admin-verifizierte Einträge sowie ausdrücklich markierte Beispieldaten angezeigt. Für echte, aktuelle Stellenanzeigen nutzen Sie bitte den Tab „Live-Suche (Bundesagentur für Arbeit)“.'}
        </div>
      )}

      {/* Live API Transparency Notice if unreachable */}
      {sourceMode === 'live' && liveAvailable === false && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/30 p-5 mb-8 space-y-3">
          <p className="text-sm text-amber-950 dark:text-amber-200 leading-relaxed">
            {t.search.liveUnavailable}
          </p>
          {liveReason && (
            <p className="text-xs text-amber-800 dark:text-amber-300/80">
              {isAr ? 'التفاصيل التقنية:' : 'Technische Rückmeldung:'} {liveReason}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void runLiveSearch({ targetPage: page })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-800 text-white text-xs font-semibold hover:bg-amber-900 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isAr ? 'إعادة المحاولة' : 'Erneut versuchen'}</span>
            </button>
            <a
              href="https://www.arbeitsagentur.de/jobsuche/suche?angebotsart=4"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              <span>arbeitsagentur.de/jobsuche</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      )}

      {/* Results List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
            />
          ))}
        </div>
      ) : displayedListings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.search.empty}</p>
          {sourceMode === 'live' && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCityFilter('');
                setStateFilter('');
                setPublishedDays('');
                void runLiveSearch({ targetPage: 1, was: '', wo: '', bundesland: '', days: '' });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isAr ? 'مسح الفلاتر وعرض الكل' : 'Filter zurücksetzen'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {displayedListings.map((opp) => {
            const isSaved = savedIds.has(opp.id);
            const title = isAr && opp.titleAr ? opp.titleAr : opp.titleDe;
            const originColor =
              opp.dataOrigin === 'official_api'
                ? 'text-emerald-700 dark:text-emerald-400'
                : opp.dataOrigin === 'admin_verified'
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-amber-700 dark:text-amber-400';

            return (
              <article
                key={opp.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className={`font-semibold ${originColor}`}>
                        {originText(opp.dataOrigin)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {opp.postalCode ? `${opp.postalCode} ` : ''}
                        {opp.city}, {opp.state}
                      </span>
                      {typeof opp.distanceKm === 'number' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{opp.distanceKm} km</span>
                        </>
                      )}
                      {opp.startDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {isAr ? 'البدء:' : 'Start:'} {opp.startDate}
                          </span>
                        </>
                      )}
                    </p>

                    <button
                      type="button"
                      onClick={() => void openOpportunityModal(opp)}
                      className="text-start font-display text-lg font-bold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
                    >
                      {title}
                    </button>

                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {opp.companyName}
                      {opp.salaryYear1 ? (
                        <span className="tabular-nums">
                          {' '}
                          · {opp.salaryYear1.toLocaleString(isAr ? 'ar-DE' : 'de-DE')} € /{' '}
                          {isAr ? 'السنة 1' : '1. Jahr'}
                        </span>
                      ) : null}
                      {opp.publishedDate ? (
                        <span className="tabular-nums">
                          {' '}
                          · {isAr ? 'نُشر:' : 'Vom'} {opp.publishedDate}
                        </span>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleSaveOpportunity(opp)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        isSaved
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{isSaved ? t.search.savedLabel : t.search.saveBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void openOpportunityModal(opp)}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                    >
                      {isAr ? 'التفاصيل' : 'Details'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {/* Real Pagination for Live Search */}
          {sourceMode === 'live' && totalMatches > PAGE_SIZE && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => void runLiveSearch({ targetPage: page - 1 })}
                className="inline-flex items-center gap-1 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                <span>{isAr ? 'السابق' : 'Zurück'}</span>
              </button>
              <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                {isAr ? `صفحة ${page} من ${totalPages}` : `Seite ${page} von ${totalPages}`}
              </span>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => void runLiveSearch({ targetPage: page + 1 })}
                className="inline-flex items-center gap-1 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <span>{isAr ? 'التالي' : 'Weiter'}</span>
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Opportunity Detail Modal */}
      {selectedOpp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xl azubi-fade-in">
            <button
              type="button"
              onClick={() => {
                setSelectedOpp(null);
                setReportOpen(false);
              }}
              aria-label="Close"
              className="absolute top-4 end-4 w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
              {originText(selectedOpp.dataOrigin)}
              {selectedOpp.referenceNumber ? ` · Ref: ${selectedOpp.referenceNumber}` : ''}
            </p>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-1 pe-8">
              {isAr && selectedOpp.titleAr ? selectedOpp.titleAr : selectedOpp.titleDe}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              {selectedOpp.companyName} ·{' '}
              {selectedOpp.postalCode ? `${selectedOpp.postalCode} ` : ''}
              {selectedOpp.city}, {selectedOpp.state}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-slate-200 dark:border-slate-800 mb-6 text-sm">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.search.startDate}</p>
                <p className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {selectedOpp.startDate || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.guides.school}</p>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {liveDetailSchool || selectedOpp.schoolRequirement || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.search.updated}</p>
                <p className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {typeof selectedOpp.updatedAt === 'string'
                    ? selectedOpp.updatedAt.slice(0, 10)
                    : '—'}
                </p>
              </div>
            </div>

            {(liveDetailSalaries[0] || selectedOpp.salaryYear1) ? (
              <div className="mb-6">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2">
                  {t.search.salaryLabel}
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 tabular-nums">
                  1. {t.search.year}: {liveDetailSalaries[0] || selectedOpp.salaryYear1 || '—'} € ·
                  2. {t.search.year}: {liveDetailSalaries[1] || selectedOpp.salaryYear2 || '—'} € ·
                  3. {t.search.year}: {liveDetailSalaries[2] || selectedOpp.salaryYear3 || '—'} €
                </p>
              </div>
            ) : null}

            <div className="mb-6 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t.search.detailsTitle}
                </h3>
                {selectedOpp.dataOrigin === 'official_api' && (
                  <button
                    type="button"
                    disabled={explainLoading || detailLoading}
                    onClick={() => void handleExplainInArabic()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 disabled:opacity-50 cursor-pointer"
                  >
                    <Languages className="w-3.5 h-3.5" />
                    <span>
                      {explainLoading
                        ? isAr
                          ? 'جارٍ الشرح...'
                          : 'Erkläre...'
                        : isAr
                          ? 'اشرح الوصف بالعربية'
                          : 'Auf Arabisch erklären'}
                    </span>
                  </button>
                )}
              </div>

              {detailLoading ? (
                <div className="h-20 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ) : (
                <p
                  dir={liveDetailDesc ? 'ltr' : undefined}
                  className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap"
                >
                  {liveDetailDesc ||
                    (isAr && selectedOpp.descriptionAr
                      ? selectedOpp.descriptionAr
                      : selectedOpp.descriptionDe)}
                </p>
              )}
            </div>

            {explainError && (
              <div className="mb-5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300">
                {explainError}
              </div>
            )}

            {explainResult && (
              <div
                dir="rtl"
                className="mb-6 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4 space-y-3 text-sm"
              >
                <p className="font-bold text-blue-950 dark:text-blue-200">
                  شرح مبسّط باللغة العربية
                </p>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {explainResult.translation}
                </p>
                {explainResult.explanationAr && (
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {explainResult.explanationAr}
                  </p>
                )}
                {explainResult.keyTerms.length > 0 && (
                  <div className="pt-2 border-t border-blue-200 dark:border-blue-800 space-y-1">
                    {explainResult.keyTerms.map((term, i) => (
                      <p key={i} className="text-xs text-slate-800 dark:text-slate-200">
                        <strong dir="ltr" className="inline-block">
                          {term.termDe}
                        </strong>
                        : {term.meaningAr}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              {selectedOpp.sourceName}
              {selectedOpp.publishedDate ? ` · ${isAr ? 'نُشر:' : 'Veröffentlicht:'} ${selectedOpp.publishedDate}` : ''}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleSaveOpportunity(selectedOpp)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                <Bookmark className="w-4 h-4" />
                <span>{savedIds.has(selectedOpp.id) ? t.search.savedLabel : t.search.saveBtn}</span>
              </button>

              {(liveDetailUrl || selectedOpp.sourceUrl) &&
                /^https?:\/\//i.test(liveDetailUrl || selectedOpp.sourceUrl || '') && (
                  <a
                    href={liveDetailUrl || selectedOpp.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold"
                  >
                    <span>{t.search.openOriginal}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}

              <button
                type="button"
                onClick={() => setReportOpen((p) => !p)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 ms-auto cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{t.search.reportBtn}</span>
              </button>
            </div>

            {reportOpen && (
              <form
                onSubmit={(e) => void handleReportSubmit(e)}
                className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3"
              >
                <textarea
                  rows={3}
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder={
                    isAr
                      ? 'اكتب سبب الملاحظة أو الخطأ في هذا الإعلان...'
                      : 'Beschreiben Sie den Fehler oder Hinweis...'
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={submittingReport}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                >
                  {isAr ? 'إرسال البلاغ' : 'Hinweis senden'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
