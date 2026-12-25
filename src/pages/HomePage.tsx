import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getCopy } from '../i18n/translations';
import { HERO_IMAGE, SECTOR_IMAGES } from '../data/germany';

export const HomePage: React.FC = () => {
  const { language, navigate } = useApp();
  const t = getCopy(language);
  const isRtl = language === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const [heroQuery, setHeroQuery] = useState('');
  const [heroLocation, setHeroLocation] = useState('');

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      sessionStorage.setItem(
        'azubiway_initial_search',
        JSON.stringify({ was: heroQuery.trim(), wo: heroLocation.trim() })
      );
    } catch {
      // Ignore storage failures
    }
    navigate('opportunities');
  };

  const sectorCards = [
    {
      key: 'it',
      image: SECTOR_IMAGES.it,
      title: isRtl ? 'تقنية المعلومات والرقمنة' : 'IT & Digitalisierung',
      meta: isRtl ? '3 سنوات · 1.100–1.320 يورو · B2' : '3 Jahre · 1.100–1.320 € · B2',
      desc: isRtl
        ? 'تطوير التطبيقات، الأنظمة والشبكات، والأمن الرقمي في شركات حديثة.'
        : 'Anwendungsentwicklung, Systemintegration und digitale Infrastruktur.',
    },
    {
      key: 'health',
      image: SECTOR_IMAGES.health,
      title: isRtl ? 'الصحة والتمريض' : 'Gesundheit & Pflege',
      meta: isRtl ? '3 سنوات · 1.340–1.503 يورو · B2' : '3 Jahre · 1.340–1.503 € · B2',
      desc: isRtl
        ? 'تمريض شامل معترف به أوروبياً ومساعدة أطباء الأسنان بطلب مرتفع في كل الولايات.'
        : 'Generalistische Pflegeausbildung und medizinische Fachberufe mit hoher Nachfrage.',
    },
    {
      key: 'trades',
      image: SECTOR_IMAGES.trades,
      title: isRtl ? 'الهندسة والطاقة والحرف' : 'Technik, Energie & Handwerk',
      meta: isRtl ? '3.5 سنوات · 950–1.340 يورو · B1' : '3,5 Jahre · 950–1.340 € · B1',
      desc: isRtl
        ? 'الميكاترونيكس، الطاقة الشمسية، الكهرباء، والتدفئة والتكييف الحديثة.'
        : 'Mechatronik, Photovoltaik, Gebäudetechnik und moderne Klimasysteme.',
    },
  ];

  const steps = [
    { num: '01', title: t.homeSections.step1Title, desc: t.homeSections.step1Desc },
    { num: '02', title: t.homeSections.step2Title, desc: t.homeSections.step2Desc },
    { num: '03', title: t.homeSections.step3Title, desc: t.homeSections.step3Desc },
    { num: '04', title: t.homeSections.step4Title, desc: t.homeSections.step4Desc },
  ];

  return (
    <div className="azubi-fade-in">
      {/* Split-Screen Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mb-4">
              {t.hero.kicker}
            </p>
            <h1
              className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12] mb-5"
              style={{ fontSize: 'clamp(2.15rem, 3.8vw, 3.5rem)', textWrap: 'balance' }}
            >
              {t.hero.title}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-6">
              {t.hero.subtitle}
            </p>
            <form
              onSubmit={handleHeroSearch}
              className="w-full max-w-xl rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 shadow-xs mb-6 grid grid-cols-1 sm:grid-cols-12 gap-2"
            >
              <div className="relative sm:col-span-5">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder={isRtl ? 'المهنة (مثال: Pflege)...' : 'Beruf (z. B. Pflege)...'}
                  className="w-full ps-9 pe-2.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <input
                type="text"
                value={heroLocation}
                onChange={(e) => setHeroLocation(e.target.value)}
                placeholder={isRtl ? 'المدينة / الرمز البريدي' : 'Stadt oder PLZ'}
                className="sm:col-span-4 px-3 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                className="sm:col-span-3 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.search.searchBtn}
              </button>
            </form>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('opportunities')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 hover:opacity-90 text-white dark:text-slate-900 text-sm font-semibold transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.hero.ctaPrimary}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('assistant')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.hero.ctaSecondary}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative w-full h-72 sm:h-96 lg:h-full min-h-[320px] rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800">
              <img
                src={HERO_IMAGE}
                alt={
                  isRtl
                    ? 'متدربون يتعاونون مع مدرب في مركز تدريب مهني حديث في ألمانيا'
                    : 'Auszubildende arbeiten gemeinsam mit einem Ausbilder in einer modernen Lehrwerkstatt in Deutschland'
                }
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>

        {/* Full-width 3-column trust row below split */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 pt-8 border-t border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
              {t.hero.trust1Title}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">{t.hero.trust1Desc}</p>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
              {t.hero.trust2Title}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">{t.hero.trust2Desc}</p>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
              {t.hero.trust3Title}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">{t.hero.trust3Desc}</p>
          </div>
        </div>
      </section>

      {/* Sectors Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-2">
              {t.homeSections.sectorsTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
              {t.homeSections.sectorsSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('guides')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.homeSections.exploreGuides}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {sectorCards.map((card) => (
            <button
              key={card.key}
              type="button"
              onClick={() => navigate('guides')}
              className="group text-start rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                <img
                  src={card.image}
                  alt={card.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
                  {card.meta}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
                  {card.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {card.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Four-Step Process */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 dark:border-slate-800">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-10">
          {t.homeSections.howTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step) => (
            <div key={step.num} className="pt-4 border-t border-slate-300 dark:border-slate-700">
              <p className="font-mono-nums text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">
                {step.num}.
              </p>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* About AzubiWay */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-3xl">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight mb-3">
            {isRtl ? 'عن AzubiWay' : 'Über AzubiWay'}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {isRtl
              ? 'تأسست منصة AzubiWay على يد حمزة سليمان (Hamzah Suliman) بهدف مساعدة الباحثين عن التدريب المهني في ألمانيا على الوصول لمعلومات موثوقة وواضحة باللغتين العربية والألمانية دون إعلانات أو رسوم أو اشتراكات.'
              : 'AzubiWay wurde von Hamzah Suliman gegründet, um Menschen in Deutschland den Weg in die Ausbildung klarer, fairer und zweisprachig (Deutsch & Arabisch) zugänglich zu machen — dauerhaft kostenlos, ohne Werbung und ohne Abos.'}
          </p>
        </div>
      </section>

      {/* Closing CTA Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
        <div className="rounded-2xl bg-slate-900 dark:bg-slate-900 border border-slate-800 px-6 py-12 sm:px-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-2">
              {t.homeSections.ctaBannerTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl">
              {t.homeSections.ctaBannerDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('opportunities')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.hero.ctaPrimary}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
