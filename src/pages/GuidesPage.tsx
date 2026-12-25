import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getCopy } from '../i18n/translations';
import { PROFESSION_GUIDES } from '../data/professions';
import { ProfessionGuide } from '../types';

export const GuidesPage: React.FC = () => {
  const { language, navigate } = useApp();
  const t = getCopy(language);
  const isAr = language === 'ar';

  const [query, setQuery] = useState('');
  const [chamber, setChamber] = useState<'all' | 'IHK' | 'HWK' | 'Staatlich'>('all');
  const [activeGuide, setActiveGuide] = useState<ProfessionGuide | null>(null);

  const filtered = useMemo(() => {
    return PROFESSION_GUIDES.filter((g) => {
      if (chamber !== 'all' && g.chamberDe !== chamber) return false;
      if (!query.trim()) return true;
      const needle = query.trim().toLowerCase();
      return (
        g.titleDe.toLowerCase().includes(needle) ||
        g.titleAr.toLowerCase().includes(needle) ||
        g.sectorDe.toLowerCase().includes(needle) ||
        g.sectorAr.toLowerCase().includes(needle)
      );
    });
  }, [chamber, query]);

  const roadmap = isAr
    ? [
        {
          n: '01',
          title: 'معادلة الشهادات واللغة',
          body: 'جهّز ترجمة محلفة لشهاداتك المدرسية واحصل على شهادة لغة ألمانية B1 أو B2 حسب المهنة.',
        },
        {
          n: '02',
          title: 'إعداد ملف التقديم الألماني',
          body: 'رسالة تقديم (Anschreiben)، سيرة ذاتية مرتبة (tabellarischer Lebenslauf)، والشهادات في ملف PDF واحد.',
        },
        {
          n: '03',
          title: 'التقديم المبكر (قبل 6–12 شهراً)',
          body: 'تبدأ أغلب برامج Ausbildung في 1 أغسطس أو 1 سبتمبر من كل عام، لذا يُنصح بالتقديم المبكر.',
        },
        {
          n: '04',
          title: 'المقابلة وعقد التدريب',
          body: 'بعد اجتياز المقابلة توقّع عقد التدريب الرسمي (Ausbildungsvertrag) الذي يحدد الراتب وساعات العمل وفترة التجربة.',
        },
      ]
    : [
        {
          n: '01',
          title: 'Zeugnisse & Sprachniveau klären',
          body: 'Schulzeugnisse anerkennen bzw. übersetzen lassen und je nach Beruf Deutschzertifikat B1 oder B2 vorbereiten.',
        },
        {
          n: '02',
          title: 'Vollständige Bewerbungsmappe',
          body: 'Anschreiben, tabellarischer Lebenslauf und Zeugnisse ordentlich als PDF zusammenstellen.',
        },
        {
          n: '03',
          title: 'Frühzeitig bewerben (6–12 Monate vorher)',
          body: 'Viele Ausbildungen starten am 1. August oder 1. September. Eine frühe Bewerbung erhöht Ihre Chancen deutlich.',
        },
        {
          n: '04',
          title: 'Vorstellungsgespräch & Vertrag',
          body: 'Nach der Zusage regelt der Ausbildungsvertrag Vergütung, Arbeitszeit, Urlaub und Probezeit rechtssicher.',
        },
      ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 azubi-fade-in">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-2">
          {t.guides.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
          {t.guides.subtitle}
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.guides.searchPlaceholder}
            className="w-full ps-9 pe-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          {(['all', 'IHK', 'HWK', 'Staatlich'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setChamber(item)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                chamber === item
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item === 'all' ? (isAr ? 'الكل' : 'Alle') : item}
            </button>
          ))}
        </div>
      </div>

      {/* Profession Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
        {filtered.map((guide) => (
          <button
            key={guide.id}
            type="button"
            onClick={() => setActiveGuide(guide)}
            className="text-start rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                {isAr ? guide.sectorAr : guide.sectorDe} · {guide.chamberDe}
              </p>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
                {isAr ? guide.titleAr : guide.titleDe}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
                {isAr ? guide.summaryAr : guide.summaryDe}
              </p>
            </div>
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              <span>{isAr ? guide.durationAr : guide.durationDe}</span>
              <span className="font-semibold text-slate-900 dark:text-slate-200">
                {guide.salaryRange[0]}–{guide.salaryRange[2]} € · {guide.germanLevel}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Application Roadmap */}
      <section className="pt-12 border-t border-slate-200 dark:border-slate-800">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-8">
          {t.guides.roadmapTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {roadmap.map((step) => (
            <div key={step.n} className="pt-4 border-t border-slate-300 dark:border-slate-700">
              <p className="font-mono-nums text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">
                {step.n}.
              </p>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Profession Detail Modal */}
      {activeGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xl azubi-fade-in">
            <button
              type="button"
              onClick={() => setActiveGuide(null)}
              aria-label="Close"
              className="absolute top-4 end-4 w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              {isAr ? activeGuide.sectorAr : activeGuide.sectorDe} · {activeGuide.chamberDe}
            </p>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white pe-8 mb-1">
              {isAr ? activeGuide.titleAr : activeGuide.titleDe}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              {isAr ? activeGuide.titleDe : activeGuide.titleAr}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-200 dark:border-slate-800 mb-6 text-sm">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.guides.duration}</p>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {isAr ? activeGuide.durationAr : activeGuide.durationDe}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.guides.germanLevel}</p>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {activeGuide.germanLevel}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.guides.school}</p>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {isAr ? activeGuide.schoolAr : activeGuide.schoolDe}
                </p>
              </div>
            </div>

            <div className="mb-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2">
                {t.guides.salary}
              </h3>
              <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
                {activeGuide.salaryRange.map((amt, i) => (
                  <div
                    key={i}
                    className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {i + 1}. {t.search.year}
                    </p>
                    <p className="text-base font-bold text-slate-900 dark:text-white">{amt} €</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mb-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2">
                {t.guides.tasks}
              </h3>
              <ul className="list-disc ps-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {(isAr ? activeGuide.tasksAr : activeGuide.tasksDe).map((task, idx) => (
                  <li key={idx}>{task}</li>
                ))}
              </ul>
            </div>

            <div className="mb-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
                {t.guides.career}
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {isAr ? activeGuide.careerAr : activeGuide.careerDe}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveGuide(null);
                  navigate('assistant');
                }}
                className="px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                {t.nav.assistant}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveGuide(null);
                  navigate('opportunities');
                }}
                className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold cursor-pointer"
              >
                {t.hero.ctaPrimary}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
