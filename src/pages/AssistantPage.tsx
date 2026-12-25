import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  MessageSquare,
  Mic,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Send,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useApp } from '../contexts/AppContext';
import { PROFESSION_GUIDES } from '../data/professions';
import {
  OperationType,
  clipStr,
  db,
  handleFirestoreError,
  sanitizeId,
} from '../lib/firebase';
import { apiUrl } from '../lib/api';
import { DocumentType } from '../types';

type MainTool = 'ask' | 'cv' | 'anschreiben' | 'interview';
type CvTemplate = 'classic' | 'modern' | 'split';
type LetterSubMode = 'letter' | 'email';
type InterviewSubMode = 'questions' | 'practice';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface CvEntry {
  period: string;
  title: string;
  place: string;
}

const CHAT_STORAGE_KEY = 'azubiway_ai_chat_v1';

export const AssistantPage: React.FC = () => {
  const { language, user, profile, openAuthModal, notify } = useApp();
  const isAr = language === 'ar';

  const [activeTool, setActiveTool] = useState<MainTool>('ask');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastFailedAction, setLastFailedAction] = useState<(() => Promise<void>) | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // ---- TOOL 1: ASK AI (CONVERSATIONAL CHAT) ----
  const [chatLang, setChatLang] = useState<'ar' | 'de'>(language);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(CHAT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore invalid local storage
    }
    return [];
  });
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setChatLang(language);
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Ignore quota errors
    }
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ---- TOOL 2: CV BUILDER ----
  const [cvTemplate, setCvTemplate] = useState<CvTemplate>('classic');
  const [cvName, setCvName] = useState('');
  const [cvTarget, setCvTarget] = useState('');
  const [cvAddress, setCvAddress] = useState('');
  const [cvBirth, setCvBirth] = useState('');
  const [cvEmail, setCvEmail] = useState('');
  const [cvPhone, setCvPhone] = useState('');
  const [cvEducation, setCvEducation] = useState<CvEntry[]>([
    { period: '2019 – 2023', title: 'Schulabschluss / الشهادة المدرسية', place: 'Stadt, Land' },
  ]);
  const [cvWork, setCvWork] = useState<CvEntry[]>([]);
  const [cvInternships, setCvInternships] = useState<CvEntry[]>([
    { period: '2024', title: 'Praktikum / تدريب عملي', place: 'Betrieb, Stadt' },
  ]);
  const [cvCertificates, setCvCertificates] = useState<CvEntry[]>([]);
  const [cvLanguages, setCvLanguages] = useState('Arabisch (Muttersprache), Deutsch (B1)');
  const [cvSkills, setCvSkills] = useState('MS Office, Teamfähigkeit, Zuverlässigkeit');
  const [cvReviewResult, setCvReviewResult] = useState<{
    improvedSummaryDe: string;
    feedbackAr: string[];
    missingItemsDe: string[];
  } | null>(null);

  // ---- TOOL 3: ANSCHREIBEN & APPLICATION EMAIL ----
  const [letterSubMode, setLetterSubMode] = useState<LetterSubMode>('letter');
  const [ansName, setAnsName] = useState('');
  const [ansCity, setAnsCity] = useState('');
  const [ansEmail, setAnsEmail] = useState('');
  const [ansPhone, setAnsPhone] = useState('');
  const [ansOccupation, setAnsOccupation] = useState('');
  const [ansCompany, setAnsCompany] = useState('');
  const [ansCompanyCity, setAnsCompanyCity] = useState('');
  const [ansLevel, setAnsLevel] = useState<string>('B1');
  const [ansStart, setAnsStart] = useState('01.09.2027');
  const [ansBackground, setAnsBackground] = useState('');
  const [ansStrengths, setAnsStrengths] = useState('');
  const [ansMotivation, setAnsMotivation] = useState('');
  const [ansJobAd, setAnsJobAd] = useState('');
  const [ansLetterDe, setAnsLetterDe] = useState('');
  const [ansExplainAr, setAnsExplainAr] = useState('');
  const [ansChecklist, setAnsChecklist] = useState<string[]>([]);

  // Email sub-mode
  const [mailType, setMailType] = useState<
    'application' | 'inquiry' | 'followup' | 'thankyou' | 'reschedule'
  >('application');
  const [mailName, setMailName] = useState('');
  const [mailOcc, setMailOcc] = useState('');
  const [mailCompany, setMailCompany] = useState('');
  const [mailContact, setMailContact] = useState('');
  const [mailNote, setMailNote] = useState('');
  const [mailResult, setMailResult] = useState<{
    subjectDe: string;
    bodyDe: string;
    translationAr: string;
    explanationAr?: string;
  } | null>(null);

  // ---- TOOL 4: INTERVIEW COACH ----
  const [intSubMode, setIntSubMode] = useState<InterviewSubMode>('questions');
  const [intOcc, setIntOcc] = useState('');
  const [intCompany, setIntCompany] = useState('');
  const [intLevel, setIntLevel] = useState<string>('B1');
  const [intExtra, setIntExtra] = useState('');
  const [intQuestions, setIntQuestions] = useState<
    Array<{ questionDe: string; questionAr: string; sampleAnswerDe: string; coachingAr: string }>
  >([]);
  const [practiceQuestion, setPracticeQuestion] = useState(
    'Warum möchten Sie genau diese Ausbildung bei uns machen?'
  );
  const [practiceAnswer, setPracticeAnswer] = useState('');
  const [practiceResult, setPracticeResult] = useState<{
    correctedDe: string;
    suggestedDe: string;
    mistakesAr: string[];
    clarityFeedbackAr: string;
    relevanceFeedbackAr: string;
  } | null>(null);

  // Sync user profile defaults cleanly when signed in
  useEffect(() => {
    if (!profile) return;
    setCvName((v) => v || profile.displayName || '');
    setCvEmail((v) => v || profile.email || '');
    setCvPhone((v) => v || profile.phone || '');
    setCvAddress((v) => v || profile.city || '');
    setCvTarget((v) => v || profile.targetOccupation || '');
    setAnsName((v) => v || profile.displayName || '');
    setAnsEmail((v) => v || profile.email || '');
    setAnsPhone((v) => v || profile.phone || '');
    setAnsCity((v) => v || profile.city || '');
    setAnsOccupation((v) => v || profile.targetOccupation || '');
    setAnsLevel((v) => profile.germanLevel || v || 'B1');
    setMailName((v) => v || profile.displayName || '');
    setMailOcc((v) => v || profile.targetOccupation || '');
    setIntOcc((v) => v || profile.targetOccupation || '');
    setIntLevel((v) => profile.germanLevel || v || 'B1');
  }, [profile]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      notify(isAr ? 'تعذر النسخ التلقائي.' : 'Kopieren fehlgeschlagen.', 'error');
    }
  };

  const saveDocumentToFirestore = async (
    type: DocumentType,
    title: string,
    contentDe: string,
    contentAr: string
  ) => {
    if (!user) {
      openAuthModal();
      return;
    }
    const id = sanitizeId(`${type}-${user.uid}-${Date.now()}`);
    try {
      await setDoc(doc(db, 'documents', id), {
        ownerId: user.uid,
        type,
        title: clipStr(title, 200) || 'AzubiWay Dokument',
        contentDe: clipStr(contentDe, 20000),
        contentAr: clipStr(contentAr, 20000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      notify(
        isAr ? 'تم حفظ المستند في حسابك بنجاح.' : 'Dokument sicher im Konto gespeichert.',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `documents/${id}`);
    }
  };

  const postAi = async <T,>(
    url: string,
    payload: Record<string, unknown>,
    retryFn: () => Promise<void>
  ): Promise<T | null> => {
    setBusy(true);
    setErrorMsg('');
    setLastFailedAction(() => retryFn);
    try {
      const res = await fetch(apiUrl(url), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as T & { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || `HTTP ${res.status}`);
        return null;
      }
      setLastFailedAction(null);
      return data;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error');
      return null;
    } finally {
      setBusy(false);
    }
  };

  // --- Handlers ---
  const sendChatMessage = async (textOverride?: string) => {
    const content = (textOverride ?? chatInput).trim();
    if (!content || busy) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', content };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textOverride) setChatInput('');

    const res = await postAi<{ reply: string }>(
      '/api/ai/chat',
      {
        messages: nextHistory.slice(-12).map((m) => ({ role: m.role, content: m.content })),
        preferredLanguage: chatLang,
      },
      async () => {
        await sendChatMessage(content);
      }
    );

    if (res?.reply) {
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', content: res.reply },
      ]);
    }
  };

  const runCvReview = async () => {
    const summary = [
      `Name: ${cvName}`,
      `Ziel-Ausbildung: ${cvTarget}`,
      `Schulbildung: ${cvEducation.map((e) => `${e.period} ${e.title} (${e.place})`).join('; ')}`,
      `Berufserfahrung: ${cvWork.map((e) => `${e.period} ${e.title} (${e.place})`).join('; ')}`,
      `Praktika: ${cvInternships.map((e) => `${e.period} ${e.title} (${e.place})`).join('; ')}`,
      `Zertifikate: ${cvCertificates.map((e) => `${e.period} ${e.title} (${e.place})`).join('; ')}`,
      `Sprachen: ${cvLanguages}`,
      `Kenntnisse: ${cvSkills}`,
    ].join('\n');

    const res = await postAi<{
      improvedSummaryDe: string;
      feedbackAr: string[];
      missingItemsDe: string[];
    }>(
      '/api/ai/cv-review',
      { targetOccupation: cvTarget || 'Ausbildung', cvSummary: summary },
      runCvReview
    );
    if (res) setCvReviewResult(res);
  };

  const runAnschreiben = async () => {
    const res = await postAi<{
      letterDe: string;
      explanationAr: string;
      checklistAr: string[];
    }>(
      '/api/ai/anschreiben',
      {
        fullName: ansName,
        city: ansCity,
        email: ansEmail,
        phone: ansPhone,
        occupation: ansOccupation,
        companyName: ansCompany,
        companyCity: ansCompanyCity,
        germanLevel: ansLevel,
        startDate: ansStart,
        background: ansBackground,
        strengths: ansStrengths,
        motivation: ansMotivation,
        jobAdText: ansJobAd,
      },
      runAnschreiben
    );
    if (res) {
      setAnsLetterDe(res.letterDe);
      setAnsExplainAr(res.explanationAr);
      setAnsChecklist(res.checklistAr || []);
    }
  };

  const runEmail = async () => {
    const res = await postAi<{
      subjectDe: string;
      bodyDe: string;
      translationAr: string;
      explanationAr: string;
    }>(
      '/api/ai/email',
      {
        fullName: mailName,
        occupation: mailOcc,
        companyName: mailCompany,
        contactPerson: mailContact,
        emailType: mailType,
        note: mailNote,
      },
      runEmail
    );
    if (res) setMailResult(res);
  };

  const runInterviewQuestions = async () => {
    const res = await postAi<{
      questions: Array<{
        questionDe: string;
        questionAr: string;
        sampleAnswerDe: string;
        coachingAr: string;
      }>;
    }>(
      '/api/ai/interview',
      {
        occupation: intOcc,
        companyName: intCompany,
        germanLevel: intLevel,
        userQuestion: intExtra,
      },
      runInterviewQuestions
    );
    if (res) setIntQuestions(res.questions || []);
  };

  const runInterviewFeedback = async () => {
    const res = await postAi<{
      correctedDe: string;
      suggestedDe: string;
      mistakesAr: string[];
      clarityFeedbackAr: string;
      relevanceFeedbackAr: string;
    }>(
      '/api/ai/interview-feedback',
      {
        occupation: intOcc || 'Ausbildung',
        questionDe: practiceQuestion,
        userAnswerDe: practiceAnswer,
        germanLevel: intLevel,
      },
      runInterviewFeedback
    );
    if (res) setPracticeResult(res);
  };

  const serializeCvText = () =>
    [
      `${cvName} — Lebenslauf`,
      cvTarget ? `Ziel-Ausbildung: ${cvTarget}` : '',
      `${cvAddress} | ${cvEmail} | ${cvPhone}${cvBirth ? ` | Geb.: ${cvBirth}` : ''}`,
      `\nSchulbildung:\n${cvEducation.map((e) => `${e.period} - ${e.title} (${e.place})`).join('\n')}`,
      cvWork.length
        ? `\nBerufserfahrung:\n${cvWork.map((e) => `${e.period} - ${e.title} (${e.place})`).join('\n')}`
        : '',
      cvInternships.length
        ? `\nPraktika:\n${cvInternships.map((e) => `${e.period} - ${e.title} (${e.place})`).join('\n')}`
        : '',
      cvCertificates.length
        ? `\nZertifikate:\n${cvCertificates.map((e) => `${e.period} - ${e.title} (${e.place})`).join('\n')}`
        : '',
      `\nSprachen: ${cvLanguages}`,
      `Kenntnisse: ${cvSkills}`,
    ]
      .filter(Boolean)
      .join('\n');

  const starterPrompts = isAr
    ? [
        'ما الفرق بين IHK و HWK وأيهما أفضل لي؟',
        'اشرح لي شروط Ausbildungsvertrag و Probezeit بالبساطة.',
        'ما هي أنسب مهن Ausbildung لمستوى لغة B1؟',
        'ترجم واشرح هذه الجملة: "Bitte senden Sie uns Ihre vollständigen Bewerbungsunterlagen."',
      ]
    : [
        'Welche Ausbildung passt zu Deutsch B1?',
        'Erkläre mir Probezeit und Ausbildungsvertrag einfach.',
        'Was gehört in eine vollständige Bewerbungsmappe?',
        'Übersetze ins Arabische: "Wir freuen uns auf Ihre aussagekräftige Bewerbung."',
      ];

  const mainTools: Array<{
    id: MainTool;
    title: string;
    desc: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'ask',
      title: isAr ? '1. اسأل المساعد الذكي' : '1. Ask AI / KI fragen',
      desc: isAr
        ? 'محادثة مباشرة حول المهن والشروط والترجمة والوثائق'
        : 'Fragen, Beratung, Begriffe & Übersetzungen',
      icon: MessageSquare,
    },
    {
      id: 'cv',
      title: isAr ? '2. إنشاء السيرة الذاتية' : '2. Create Lebenslauf',
      desc: isAr
        ? 'قوالب ألمانية جاهزة مع تصدير PDF وفحص ذكي'
        : '3 Vorlagen, KI-Check & A4 PDF-Export',
      icon: FileText,
    },
    {
      id: 'anschreiben',
      title: isAr ? '3. إنشاء رسالة التقديم' : '3. Create Anschreiben',
      desc: isAr
        ? 'رسالة تقديم وإيميل رسمي مع شرح عربي كامل'
        : 'Anschreiben & E-Mail mit arabischer Erklärung',
      icon: UserCheck,
    },
    {
      id: 'interview',
      title: isAr ? '4. التحضير للمقابلات' : '4. Prepare for Interviews',
      desc: isAr
        ? 'أسئلة متوقعة وتصحيح القواعد والأسلوب بالعربية'
        : 'Fragen, Antwort-Check & Grammatik-Feedback',
      icon: Mic,
    },
  ];

  const inputCls =
    'w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  const renderEntryEditor = (
    label: string,
    items: CvEntry[],
    setItems: React.Dispatch<React.SetStateAction<CvEntry[]>>,
    placeholders: [string, string, string]
  ) => (
    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{label}</p>
        <button
          type="button"
          onClick={() => setItems((prev) => [...prev, { period: '', title: '', place: '' }])}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> {isAr ? 'إضافة' : 'Hinzufügen'}
        </button>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400">{isAr ? 'لا توجد بنود بعد.' : 'Noch keine Einträge.'}</p>
      ) : (
        items.map((item, idx) => (
          <div key={idx} className="grid grid-cols-12 gap-2 items-center">
            <input
              value={item.period}
              onChange={(e) => {
                const next = [...items];
                next[idx] = { ...next[idx], period: e.target.value };
                setItems(next);
              }}
              placeholder={placeholders[0]}
              className={`${inputCls} col-span-3`}
            />
            <input
              value={item.title}
              onChange={(e) => {
                const next = [...items];
                next[idx] = { ...next[idx], title: e.target.value };
                setItems(next);
              }}
              placeholder={placeholders[1]}
              className={`${inputCls} col-span-4`}
            />
            <input
              value={item.place}
              onChange={(e) => {
                const next = [...items];
                next[idx] = { ...next[idx], place: e.target.value };
                setItems(next);
              }}
              placeholder={placeholders[2]}
              className={`${inputCls} col-span-4`}
            />
            <button
              type="button"
              aria-label="Remove"
              onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
              className="col-span-1 inline-flex justify-center text-slate-400 hover:text-red-600 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 azubi-fade-in">
      {/* Header */}
      <div className="no-print mb-8">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          {isAr
            ? 'مجاني للمستخدمين · معالجة آمنة عبر الخادم · لا يخترع مؤهلات وهمية'
            : 'Kostenlos für Nutzer · Serverseitig & sicher · Ohne erfundene Angaben'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">
          AzubiWay AI Career Assistant
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
          {isAr
            ? 'أربع أدوات متكاملة بالعربية والألمانية لمساعدتك في فهم التدريب المهني وكتابة السيرة الذاتية ورسالة التقديم والتدريب على المقابلات.'
            : 'Vier integrierte Werkzeuge auf Deutsch und Arabisch für Berufsberatung, Lebenslauf, Anschreiben und Vorstellungsgespräche.'}
        </p>
        <div
          role="note"
          className="mt-4 rounded-xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed max-w-4xl"
        >
          {isAr
            ? 'شفافية الذكاء الاصطناعي (EU AI Act): أنت تتفاعل هنا مع نظام ذكاء اصطناعي (Gemini API عبر الخادم). قد تحتوي الردود على أخطاء ولا تشكّل استشارة قانونية أو مهنية مضمونة — راجع كل مستند قبل إرساله ولا تُدخل أرقام هويات أو بيانات صحية أو حساسة.'
            : 'KI-Transparenzhinweis (EU AI Act): Sie interagieren hier mit einem KI-System (Gemini API, serverseitig verarbeitet). KI-Ausgaben können Fehler enthalten und ersetzen keine verbindliche Rechts- oder Berufsberatung. Bitte prüfen Sie jedes Dokument vor dem Versand und geben Sie keine Ausweisnummern oder sensiblen Gesundheitsdaten ein.'}
        </div>
      </div>

      {/* Four Main Tool Cards Selector */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        {mainTools.map((tool) => {
          const Icon = tool.icon;
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => {
                setActiveTool(tool.id);
                setErrorMsg('');
              }}
              className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
                active
                  ? 'border-blue-700 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <Icon
                className={`w-5 h-5 mb-2 ${
                  active ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              />
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {tool.title}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{tool.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Unified Error & Retry Bar */}
      {errorMsg && (
        <div className="no-print rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-red-900 dark:text-red-200">{errorMsg}</p>
          {lastFailedAction && (
            <button
              type="button"
              onClick={() => void lastFailedAction()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-700 text-white cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isAr ? 'إعادة المحاولة' : 'Erneut versuchen'}</span>
            </button>
          )}
        </div>
      )}

      {/* ==================== TOOL 1: ASK AI ==================== */}
      {activeTool === 'ask' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col min-h-[540px]">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? 'لغة الرد:' : 'Antwortsprache:'}
              </span>
              <button
                type="button"
                onClick={() => setChatLang('ar')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  chatLang === 'ar'
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => setChatLang('de')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  chatLang === 'de'
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Deutsch
              </button>
            </div>

            <div className="flex items-center gap-2">
              {messages.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      void saveDocumentToFirestore(
                        'translation',
                        `Chat-Notizen ${new Date().toISOString().slice(0, 10)}`,
                        messages.map((m) => `${m.role === 'user' ? 'Frage' : 'AzubiWay AI'}: ${m.content}`).join('\n\n'),
                        ''
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isAr ? 'حفظ المحادثة' : 'Speichern'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      localStorage.removeItem(CHAT_STORAGE_KEY);
                    }}
                    className="text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer"
                  >
                    {isAr ? 'مسح السجل' : 'Verlauf leeren'}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[500px]">
            {messages.length === 0 ? (
              <div className="py-6 space-y-5">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {isAr
                    ? 'اسأل أي سؤال بالعربية أو الألمانية حول التدريب المهني، الشروط، العقود، الوثائق أو الترجمة:'
                    : 'Stellen Sie Fragen auf Deutsch oder Arabisch zu Berufen, Voraussetzungen, Verträgen, Dokumenten oder Übersetzungen:'}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendChatMessage(prompt)}
                      className="text-start p-3.5 text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-blue-500 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))
            )}
            {busy && (
              <div className="flex justify-start">
                <div className="rounded-xl px-4 py-3 text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800">
                  {isAr ? 'جارٍ صياغة الإجابة...' : 'Antwort wird erstellt...'}
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendChatMessage();
            }}
            className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-end gap-2"
          >
            <textarea
              rows={2}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendChatMessage();
                }
              }}
              placeholder={
                isAr
                  ? 'اكتب سؤالك هنا أو الصق نصاً ألمانياً لشرحه أو ترجمته...'
                  : 'Frage eingeben oder deutschen Text zum Erklären einfügen...'
              }
              className={inputCls}
            />
            <button
              type="submit"
              disabled={busy || !chatInput.trim()}
              className="px-4 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white shrink-0 cursor-pointer"
              aria-label="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* ==================== TOOL 2: CREATE LEBENSLAUF ==================== */}
      {activeTool === 'cv' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="no-print lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {isAr ? 'بيانات السيرة الذاتية' : 'Lebenslauf-Editor'}
              </h2>
              <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
                {(['classic', 'modern', 'split'] as const).map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setCvTemplate(tpl)}
                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                      cvTemplate === tpl
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {tpl === 'classic' ? 'DIN' : tpl === 'modern' ? 'Modern' : 'Split'}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 p-3 rounded-lg leading-relaxed">
              {isAr
                ? 'دليل مصطلحات السيرة الذاتية: Schulbildung = التعليم المدرسي · Praktika = تدريب عملي · Berufserfahrung = خبرة عمل · Zertifikate = شهادات ودورات. لا تضع معلومات غير حقيقية.'
                : 'Begriffshilfe: Schulbildung · Berufserfahrung · Praktika · Zertifikate · Kenntnisse. Erfinden Sie keine Abschlüsse oder Erfahrungen.'}
            </div>

            <input
              value={cvName}
              onChange={(e) => setCvName(e.target.value)}
              placeholder={isAr ? 'الاسم الكامل' : 'Vor- und Nachname'}
              className={inputCls}
            />
            <input
              list="azubiway-occupations"
              value={cvTarget}
              onChange={(e) => setCvTarget(e.target.value)}
              placeholder={isAr ? 'التدريب المستهدف' : 'Ziel-Ausbildung'}
              className={inputCls}
            />
            <datalist id="azubiway-occupations">
              {PROFESSION_GUIDES.map((g) => (
                <option key={g.id} value={g.titleDe} />
              ))}
            </datalist>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={cvAddress}
                onChange={(e) => setCvAddress(e.target.value)}
                placeholder={isAr ? 'المدينة / العنوان' : 'Wohnort / Adresse'}
                className={inputCls}
              />
              <input
                value={cvBirth}
                onChange={(e) => setCvBirth(e.target.value)}
                placeholder={isAr ? 'تاريخ الميلاد (اختياري)' : 'Geburtsdatum (opt.)'}
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={cvEmail}
                onChange={(e) => setCvEmail(e.target.value)}
                placeholder="E-Mail"
                className={inputCls}
              />
              <input
                value={cvPhone}
                onChange={(e) => setCvPhone(e.target.value)}
                placeholder={isAr ? 'الهاتف' : 'Telefon'}
                className={inputCls}
              />
            </div>

            {renderEntryEditor('Schulbildung / التعليم المدرسي', cvEducation, setCvEducation, [
              '2019–2023',
              'Abschluss',
              'Schule / Ort',
            ])}
            {renderEntryEditor('Berufserfahrung / خبرة العمل', cvWork, setCvWork, [
              '2024',
              'Position',
              'Firma / Ort',
            ])}
            {renderEntryEditor('Praktika / التدريب العملي', cvInternships, setCvInternships, [
              '2024',
              'Bereich',
              'Betrieb / Ort',
            ])}
            {renderEntryEditor('Zertifikate / الشهادات والدورات', cvCertificates, setCvCertificates, [
              '2025',
              'Zertifikat',
              'Institut',
            ])}

            <input
              value={cvLanguages}
              onChange={(e) => setCvLanguages(e.target.value)}
              placeholder="Sprachen / اللغات"
              className={inputCls}
            />
            <input
              value={cvSkills}
              onChange={(e) => setCvSkills(e.target.value)}
              placeholder="Kenntnisse / المهارات"
              className={inputCls}
            />

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void runCvReview()}
                className="flex-1 py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {busy
                  ? isAr
                    ? 'جارٍ المراجعة...'
                    : 'Wird geprüft...'
                  : isAr
                    ? 'مراجعة ذكية بالذكاء الاصطناعي'
                    : 'KI-Prüfung starten'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>A4 PDF</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div
              dir="ltr"
              className={`print-only-sheet rounded-xl border border-slate-200 dark:border-slate-800 bg-white text-slate-900 p-8 sm:p-10 shadow-xs ${
                cvTemplate === 'split' ? 'grid grid-cols-1 md:grid-cols-12 gap-6' : ''
              }`}
            >
              <div className={`no-print flex justify-end mb-4 ${cvTemplate === 'split' ? 'md:col-span-12' : ''}`}>
                <button
                  type="button"
                  onClick={() =>
                    void saveDocumentToFirestore(
                      'lebenslauf',
                      `Lebenslauf (${cvTemplate}): ${cvName || 'Vorlage'}`,
                      serializeCvText(),
                      ''
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حفظ في حسابي' : 'Im Konto speichern'}</span>
                </button>
              </div>

              {cvTemplate === 'split' ? (
                <>
                  <div className="md:col-span-4 bg-slate-100 rounded-lg p-5 space-y-4 text-xs">
                    <div>
                      <h2 className="font-display text-lg font-extrabold text-slate-900 leading-tight">
                        {cvName || 'Vor- und Nachname'}
                      </h2>
                      {cvTarget && <p className="text-blue-800 font-semibold mt-1">{cvTarget}</p>}
                    </div>
                    <div className="space-y-1 text-slate-700">
                      <p className="font-bold text-slate-900">Kontakt</p>
                      <p>{cvAddress || '—'}</p>
                      <p>{cvEmail || '—'}</p>
                      <p>{cvPhone || '—'}</p>
                      {cvBirth && <p className="tabular-nums">Geb.: {cvBirth}</p>}
                    </div>
                    <div className="space-y-1 text-slate-700">
                      <p className="font-bold text-slate-900">Sprachen</p>
                      <p>{cvLanguages}</p>
                    </div>
                    <div className="space-y-1 text-slate-700">
                      <p className="font-bold text-slate-900">Kenntnisse</p>
                      <p>{cvSkills}</p>
                    </div>
                  </div>
                  <div className="md:col-span-8 space-y-5 text-sm">
                    <CvBlock title="Schulbildung" entries={cvEducation} />
                    {cvWork.length > 0 && <CvBlock title="Berufserfahrung" entries={cvWork} />}
                    {cvInternships.length > 0 && <CvBlock title="Praktika" entries={cvInternships} />}
                    {cvCertificates.length > 0 && <CvBlock title="Zertifikate" entries={cvCertificates} />}
                  </div>
                </>
              ) : (
                <>
                  <div
                    className={`pb-4 mb-6 ${
                      cvTemplate === 'classic'
                        ? 'border-b-2 border-slate-900'
                        : 'border-b border-blue-700'
                    }`}
                  >
                    <h2 className="font-display text-2xl font-bold text-slate-900">
                      {cvName || 'Vor- und Nachname'}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Lebenslauf {cvTarget ? `· Bewerbung als ${cvTarget}` : ''}
                    </p>
                    <p className="text-xs text-slate-500 mt-2">
                      {[cvAddress, cvEmail, cvPhone, cvBirth ? `Geb.: ${cvBirth}` : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="space-y-5 text-sm">
                    <CvBlock title="Schulbildung" entries={cvEducation} accent={cvTemplate === 'modern'} />
                    {cvWork.length > 0 && (
                      <CvBlock title="Berufserfahrung" entries={cvWork} accent={cvTemplate === 'modern'} />
                    )}
                    {cvInternships.length > 0 && (
                      <CvBlock title="Praktika" entries={cvInternships} accent={cvTemplate === 'modern'} />
                    )}
                    {cvCertificates.length > 0 && (
                      <CvBlock title="Zertifikate" entries={cvCertificates} accent={cvTemplate === 'modern'} />
                    )}
                    <div>
                      <h3 className="text-xs font-bold text-blue-800 mb-2">Sprachen & Kenntnisse</h3>
                      <p className="text-slate-800 mb-1">
                        <strong>Sprachen:</strong> {cvLanguages}
                      </p>
                      <p className="text-slate-800">
                        <strong>Kenntnisse:</strong> {cvSkills}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            {cvReviewResult && (
              <div className="no-print rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {isAr ? 'توصيات تحسين السيرة الذاتية' : 'KI-Rückmeldung'}
                </h3>
                <p
                  dir="ltr"
                  className="text-sm text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 p-3.5 rounded-lg"
                >
                  {cvReviewResult.improvedSummaryDe}
                </p>
                <ul dir="rtl" className="list-disc ps-5 space-y-1 text-sm text-slate-700 dark:text-slate-300">
                  {cvReviewResult.feedbackAr.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TOOL 3: CREATE ANSCHREIBEN & EMAIL ==================== */}
      {activeTool === 'anschreiben' && (
        <div className="space-y-6">
          <div className="no-print inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 gap-1">
            <button
              type="button"
              onClick={() => setLetterSubMode('letter')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md cursor-pointer ${
                letterSubMode === 'letter'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isAr ? 'رسالة التقديم (Anschreiben PDF)' : 'Anschreiben (PDF)'}
            </button>
            <button
              type="button"
              onClick={() => setLetterSubMode('email')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md cursor-pointer ${
                letterSubMode === 'email'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isAr ? 'رسالة بريد إلكتروني رسمية' : 'Bewerbungs-E-Mail'}
            </button>
          </div>

          {letterSubMode === 'letter' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runAnschreiben();
                }}
                className="no-print lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={ansName}
                    onChange={(e) => setAnsName(e.target.value)}
                    placeholder={isAr ? 'الاسم الكامل *' : 'Vollständiger Name *'}
                    className={inputCls}
                  />
                  <input
                    value={ansCity}
                    onChange={(e) => setAnsCity(e.target.value)}
                    placeholder={isAr ? 'مدينتك' : 'Wohnort'}
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="email"
                    value={ansEmail}
                    onChange={(e) => setAnsEmail(e.target.value)}
                    placeholder="E-Mail"
                    className={inputCls}
                  />
                  <input
                    value={ansPhone}
                    onChange={(e) => setAnsPhone(e.target.value)}
                    placeholder={isAr ? 'الهاتف' : 'Telefon'}
                    className={inputCls}
                  />
                </div>
                <input
                  required
                  list="azubiway-occupations"
                  value={ansOccupation}
                  onChange={(e) => setAnsOccupation(e.target.value)}
                  placeholder={isAr ? 'المهنة المطلوبة *' : 'Ausbildungsberuf *'}
                  className={inputCls}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={ansCompany}
                    onChange={(e) => setAnsCompany(e.target.value)}
                    placeholder={isAr ? 'اسم الشركة *' : 'Unternehmen *'}
                    className={inputCls}
                  />
                  <input
                    value={ansCompanyCity}
                    onChange={(e) => setAnsCompanyCity(e.target.value)}
                    placeholder={isAr ? 'مدينة الشركة' : 'Ort'}
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={ansLevel}
                    onChange={(e) => setAnsLevel(e.target.value)}
                    className={inputCls}
                  >
                    {['A2', 'B1', 'B2', 'C1', 'C2'].map((l) => (
                      <option key={l} value={l}>
                        Deutsch {l}
                      </option>
                    ))}
                  </select>
                  <input
                    value={ansStart}
                    onChange={(e) => setAnsStart(e.target.value)}
                    placeholder={isAr ? 'تاريخ البدء' : 'Startdatum'}
                    className={inputCls}
                  />
                </div>
                <textarea
                  rows={2}
                  value={ansBackground}
                  onChange={(e) => setAnsBackground(e.target.value)}
                  placeholder={
                    isAr
                      ? 'مؤهلك الدراسي وخبراتك الحقيقية فقط...'
                      : 'Echte Schulbildung & Erfahrung...'
                  }
                  className={inputCls}
                />
                <input
                  value={ansStrengths}
                  onChange={(e) => setAnsStrengths(e.target.value)}
                  placeholder={isAr ? 'نقاط القوة' : 'Stärken'}
                  className={inputCls}
                />
                <textarea
                  rows={2}
                  value={ansMotivation}
                  onChange={(e) => setAnsMotivation(e.target.value)}
                  placeholder={isAr ? 'دافعك لاختيار هذه المهنة والشركة' : 'Motivation'}
                  className={inputCls}
                />
                <textarea
                  rows={3}
                  value={ansJobAd}
                  onChange={(e) => setAnsJobAd(e.target.value)}
                  placeholder={
                    isAr
                      ? 'اختياري: الصق نص إعلان التدريب لتخصيص الرسالة بدقة'
                      : 'Optional: Text der Stellenanzeige einfügen'
                  }
                  className={inputCls}
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {busy
                    ? isAr
                      ? 'جارٍ الكتابة...'
                      : 'Wird erstellt...'
                    : ansLetterDe
                      ? isAr
                        ? 'إعادة الإنشاء'
                        : 'Neu erstellen'
                      : isAr
                        ? 'إنشاء رسالة التقديم'
                        : 'Anschreiben erstellen'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-6">
                <div className="print-only-sheet rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <div className="no-print flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      Anschreiben (Deutsch — DIN 5008)
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!ansLetterDe}
                        onClick={() => void handleCopy(ansLetterDe, 'ans')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                      >
                        {copiedKey === 'ans' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{isAr ? 'نسخ' : 'Kopieren'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!ansLetterDe}
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                      <button
                        type="button"
                        disabled={!ansLetterDe}
                        onClick={() =>
                          void saveDocumentToFirestore(
                            'anschreiben',
                            `Anschreiben: ${ansOccupation || 'Ausbildung'} – ${ansCompany || ''}`,
                            ansLetterDe,
                            ansExplainAr
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-40 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isAr ? 'حفظ' : 'Speichern'}</span>
                      </button>
                    </div>
                  </div>
                  <textarea
                    dir="ltr"
                    rows={17}
                    value={ansLetterDe}
                    onChange={(e) => setAnsLetterDe(e.target.value)}
                    placeholder={
                      isAr
                        ? 'ستظهر هنا رسالة التقديم الألمانية الجاهزة للتعديل والطباعة كـ PDF...'
                        : 'Ihr personalisiertes deutsches Anschreiben erscheint hier...'
                    }
                    className="w-full p-4 text-sm leading-relaxed rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans"
                  />
                </div>

                {ansExplainAr && (
                  <div
                    dir="rtl"
                    className="no-print rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
                  >
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      الشرح باللغة العربية
                    </h3>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {ansExplainAr}
                    </p>
                    {ansChecklist.length > 0 && (
                      <ul className="list-disc ps-5 space-y-1 text-sm text-slate-600 dark:text-slate-400">
                        {ansChecklist.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runEmail();
                }}
                className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3.5"
              >
                <select
                  value={mailType}
                  onChange={(e) => setMailType(e.target.value as typeof mailType)}
                  className={inputCls}
                >
                  <option value="application">{isAr ? 'إرسال طلب تدريب (Bewerbung)' : 'Bewerbungs-E-Mail'}</option>
                  <option value="inquiry">{isAr ? 'استفسار عن مكان شاغر' : 'Anfrage nach freiem Platz'}</option>
                  <option value="followup">{isAr ? 'متابعة بعد التقديم' : 'Rückfrage nach Bewerbung'}</option>
                  <option value="thankyou">{isAr ? 'رسالة شكر بعد المقابلة' : 'Dankesmail nach Gespräch'}</option>
                  <option value="reschedule">{isAr ? 'طلب تأجيل موعد مقابلة بلباقة' : 'Terminverschiebung anfragen'}</option>
                </select>
                <input
                  required
                  value={mailName}
                  onChange={(e) => setMailName(e.target.value)}
                  placeholder={isAr ? 'الاسم الكامل *' : 'Ihr Name *'}
                  className={inputCls}
                />
                <input
                  required
                  value={mailOcc}
                  onChange={(e) => setMailOcc(e.target.value)}
                  placeholder={isAr ? 'المهنة *' : 'Ausbildungsberuf *'}
                  className={inputCls}
                />
                <input
                  required
                  value={mailCompany}
                  onChange={(e) => setMailCompany(e.target.value)}
                  placeholder={isAr ? 'اسم الشركة *' : 'Unternehmen *'}
                  className={inputCls}
                />
                <input
                  value={mailContact}
                  onChange={(e) => setMailContact(e.target.value)}
                  placeholder={isAr ? 'اسم مسؤول التوظيف (اختياري)' : 'Ansprechpartner/in (opt.)'}
                  className={inputCls}
                />
                <textarea
                  rows={3}
                  value={mailNote}
                  onChange={(e) => setMailNote(e.target.value)}
                  placeholder={isAr ? 'تفاصيل إضافية' : 'Zusätzlicher Kontext'}
                  className={inputCls}
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {busy ? (isAr ? 'جارٍ الإنشاء...' : 'Wird erstellt...') : isAr ? 'إنشاء البريد' : 'E-Mail erstellen'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-4">
                {mailResult ? (
                  <>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p dir="ltr" className="text-sm font-bold text-slate-900 dark:text-white">
                          Betreff: {mailResult.subjectDe}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(`Betreff: ${mailResult.subjectDe}\n\n${mailResult.bodyDe}`, 'mail')
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                        >
                          {copiedKey === 'mail' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{isAr ? 'نسخ' : 'Kopieren'}</span>
                        </button>
                      </div>
                      <pre
                        dir="ltr"
                        className="whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 p-4 rounded-lg font-sans leading-relaxed"
                      >
                        {mailResult.bodyDe}
                      </pre>
                      <button
                        type="button"
                        onClick={() =>
                          void saveDocumentToFirestore(
                            'email',
                            `E-Mail: ${mailResult.subjectDe}`,
                            `Betreff: ${mailResult.subjectDe}\n\n${mailResult.bodyDe}`,
                            mailResult.translationAr
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isAr ? 'حفظ' : 'Speichern'}</span>
                      </button>
                    </div>
                    <div
                      dir="rtl"
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2"
                    >
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        الترجمة والشرح بالعربية
                      </h3>
                      <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                        {mailResult.translationAr}
                      </p>
                      {mailResult.explanationAr && (
                        <p className="text-xs text-blue-800 dark:text-blue-300 pt-2">
                          {mailResult.explanationAr}
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
                    {isAr
                      ? 'اختر الموقف الرسمي واملأ البيانات لتجهيز البريد الألماني مع ترجمته.'
                      : 'Wählen Sie eine Situation und erstellen Sie Ihre professionelle E-Mail.'}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TOOL 4: INTERVIEW COACH ==================== */}
      {activeTool === 'interview' && (
        <div className="space-y-6">
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 gap-1">
            <button
              type="button"
              onClick={() => setIntSubMode('questions')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md cursor-pointer ${
                intSubMode === 'questions'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isAr ? 'أسئلة متوقعة وإجابات نموذجية' : 'Typische Fragen'}
            </button>
            <button
              type="button"
              onClick={() => setIntSubMode('practice')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md cursor-pointer ${
                intSubMode === 'practice'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {isAr ? 'اكتب إجابتك واحصل على تصحيح' : 'Eigene Antwort prüfen'}
            </button>
          </div>

          {intSubMode === 'questions' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runInterviewQuestions();
                }}
                className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3.5"
              >
                <input
                  required
                  list="azubiway-occupations"
                  value={intOcc}
                  onChange={(e) => setIntOcc(e.target.value)}
                  placeholder={isAr ? 'المهنة *' : 'Ausbildungsberuf *'}
                  className={inputCls}
                />
                <input
                  value={intCompany}
                  onChange={(e) => setIntCompany(e.target.value)}
                  placeholder={isAr ? 'اسم الشركة (اختياري)' : 'Unternehmen (opt.)'}
                  className={inputCls}
                />
                <select
                  value={intLevel}
                  onChange={(e) => setIntLevel(e.target.value)}
                  className={inputCls}
                >
                  {['A2', 'B1', 'B2', 'C1'].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Deutsch {lvl}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  value={intExtra}
                  onChange={(e) => setIntExtra(e.target.value)}
                  placeholder={isAr ? 'سؤال أو محور محدد (اختياري)' : 'Schwerpunkt (opt.)'}
                  className={inputCls}
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {busy ? (isAr ? 'جارٍ التجهيز...' : 'Wird erstellt...') : isAr ? 'توليد 5 أسئلة' : '5 Fragen erstellen'}
                </button>
              </form>

              <div className="lg:col-span-8 space-y-4">
                {intQuestions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
                    {isAr
                      ? 'احصل على أسئلة مقابلة واقعية لمهنتك ويمكنك نقل أي سؤال مباشرة للتدرّب على كتابة إجابتك وتصحيحها.'
                      : 'Erhalten Sie 5 realistische Fragen und wechseln Sie per Klick in den Antwort-Check.'}
                  </div>
                ) : (
                  intQuestions.map((q, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p dir="ltr" className="font-display text-base font-bold text-slate-900 dark:text-white">
                          {idx + 1}. {q.questionDe}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setPracticeQuestion(q.questionDe);
                            setPracticeResult(null);
                            setIntSubMode('practice');
                          }}
                          className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                        >
                          {isAr ? 'تدرّب على هذا السؤال' : 'Antwort üben'}
                        </button>
                      </div>
                      <p dir="rtl" className="text-sm text-slate-600 dark:text-slate-400">
                        {q.questionAr}
                      </p>
                      <div
                        dir="ltr"
                        className="rounded-lg bg-slate-50 dark:bg-slate-950 p-3.5 text-sm text-slate-800 dark:text-slate-200 leading-relaxed"
                      >
                        {q.sampleAnswerDe}
                      </div>
                      <p dir="rtl" className="text-xs sm:text-sm text-blue-800 dark:text-blue-300">
                        {q.coachingAr}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runInterviewFeedback();
                }}
                className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
              >
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 space-y-1.5">
                  <span>{isAr ? 'سؤال المقابلة (بالألمانية)' : 'Frage (Deutsch)'}</span>
                  <input
                    required
                    dir="ltr"
                    value={practiceQuestion}
                    onChange={(e) => setPracticeQuestion(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 space-y-1.5">
                  <span>{isAr ? 'إجابتك بالألمانية' : 'Ihre Antwort (Deutsch)'}</span>
                  <textarea
                    required
                    dir="ltr"
                    rows={6}
                    value={practiceAnswer}
                    onChange={(e) => setPracticeAnswer(e.target.value)}
                    placeholder="Ich möchte diese Ausbildung machen, weil..."
                    className={inputCls}
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {busy
                    ? isAr
                      ? 'جارٍ التحليل والتصحيح...'
                      : 'Wird geprüft...'
                    : isAr
                      ? 'تصحيح القواعد وتقييم الإجابة'
                      : 'Antwort prüfen & korrigieren'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-4">
                {practiceResult ? (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                    <div>
                      <h3 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1.5">
                        {isAr ? 'إجابتك بعد تصحيح القواعد' : 'Grammatisch korrigierte Fassung'}
                      </h3>
                      <p dir="ltr" className="text-sm text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-950 p-3.5 rounded-lg leading-relaxed">
                        {practiceResult.correctedDe}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-1.5">
                        {isAr ? 'صياغة أكثر احترافية مقترحة' : 'Professionellerer Formulierungsvorschlag'}
                      </h3>
                      <p dir="ltr" className="text-sm text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-950 p-3.5 rounded-lg leading-relaxed">
                        {practiceResult.suggestedDe}
                      </p>
                    </div>
                    <div dir="rtl" className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        شرح الأخطاء والملاحظات بالعربية
                      </h3>
                      {practiceResult.mistakesAr.length > 0 && (
                        <ul className="list-disc ps-5 space-y-1 text-sm text-slate-700 dark:text-slate-300">
                          {practiceResult.mistakesAr.map((m, idx) => (
                            <li key={idx}>{m}</li>
                          ))}
                        </ul>
                      )}
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        <strong>الوضوح والأسلوب:</strong> {practiceResult.clarityFeedbackAr}
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        <strong>الصلة بالسؤال:</strong> {practiceResult.relevanceFeedbackAr}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void saveDocumentToFirestore(
                          'interview',
                          `Interview-Übung: ${practiceQuestion.slice(0, 60)}`,
                          `Frage: ${practiceQuestion}\n\nKorrigiert:\n${practiceResult.correctedDe}\n\nVorschlag:\n${practiceResult.suggestedDe}`,
                          practiceResult.mistakesAr.join('\n')
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حفظ التمرين' : 'Übung speichern'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
                    {isAr
                      ? 'اكتب إجابتك بالألمانية للحصول على تصحيح دقيق للقواعد وشرح الأخطاء بالعربية واقتراح إجابة أقوى.'
                      : 'Schreiben Sie Ihre Antwort auf Deutsch, um Grammatik-Korrekturen und professionelle Tipps auf Arabisch zu erhalten.'}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const CvBlock: React.FC<{ title: string; entries: CvEntry[]; accent?: boolean }> = ({
  title,
  entries,
  accent,
}) => (
  <div>
    <h3 className={`text-xs font-bold mb-2 ${accent ? 'text-blue-700' : 'text-slate-900'}`}>
      {title}
    </h3>
    <div className="space-y-2">
      {entries.map((item, idx) => (
        <div key={idx} className="grid grid-cols-3 gap-2">
          <span className="text-slate-500 tabular-nums text-xs sm:text-sm">{item.period}</span>
          <div className="col-span-2">
            <p className="font-semibold text-slate-900">{item.title}</p>
            <p className="text-xs text-slate-600">{item.place}</p>
          </div>
        </div>
      ))}
    </div>
  </div>
);
