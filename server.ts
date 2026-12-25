import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client using recommended telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MODEL_NAME = 'gemini-3.5-flash-lite';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// Security response headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  const origin = req.headers.origin;
  const allowedOrigins = new Set([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'https://azubiway.ai.studio',
  ]);
  if (
    origin &&
    (allowedOrigins.has(origin) ||
      /^https:\/\/ais-(dev|pre)-[a-z0-9-]+\.europe-west2\.run\.app$/i.test(origin))
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS' && req.path.startsWith('/api/')) {
    res.status(204).end();
    return;
  }
  next();
});

function requireApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
    return false;
  }
  return true;
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return 'Unexpected server error.';
}

function sendAiError(res: Response, err: unknown): void {
  const msg = extractErrorMessage(err);
  if (msg.includes('429') || /rate limit/i.test(msg)) {
    res.status(429).json({
      error: 'The AI service is momentarily busy (free-tier rate limit). Please wait a few seconds and try again.',
    });
    return;
  }
  res.status(502).json({ error: msg });
}

async function runJsonInteraction<T>(
  systemInstruction: string,
  userPrompt: string,
  schema: Record<string, unknown>
): Promise<T> {
  const interaction = await ai.interactions.create({
    model: MODEL_NAME,
    system_instruction: systemInstruction,
    input: userPrompt,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI service returned an empty response.');
  }
  return JSON.parse(text) as T;
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'AzubiWay API',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Official Bundesagentur für Arbeit Jobsuche v6 proxy (real data only — never fabricates vacancies)
const baQuerySchema = z.object({
  was: z.string().max(120).optional().default(''),
  wo: z.string().max(120).optional().default(''),
  bundesland: z.string().max(80).optional().default(''),
  umkreis: z.coerce.number().int().min(5).max(200).optional(),
  veroeffentlichtseit: z.coerce.number().int().min(1).max(100).optional(),
  page: z.coerce.number().int().min(1).max(50).optional().default(1),
  size: z.coerce.number().int().min(1).max(25).optional().default(12),
});

interface BaV6JobItem {
  referenznummer?: string;
  stellenangebotsTitel?: string;
  hauptberuf?: string;
  alleBerufe?: string[];
  firma?: string;
  stellenlokationen?: Array<{
    adresse?: {
      strasse?: string;
      hausnummer?: string;
      plz?: string;
      ort?: string;
      region?: string;
      land?: string;
    };
  }>;
  eintrittszeitraum?: { von?: string; bis?: string };
  veroeffentlichungszeitraum?: { von?: string; bis?: string };
  datumErsteVeroeffentlichung?: string;
  aenderungsdatum?: string;
  externeURL?: string;
  ausbildungsverguetungJahr1?: number;
  ausbildungsverguetungJahr2?: number;
  ausbildungsverguetungJahr3?: number;
  entfernung?: number;
  arbeitszeitVollzeit?: boolean;
  arbeitszeitTeilzeitFlexibel?: boolean;
  homeofficemoeglich?: boolean;
}

function safeExternalUrl(raw?: string): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function formatGermanRegion(raw?: string): string {
  if (!raw) return 'Deutschland';
  const map: Record<string, string> = {
    BADEN_WUERTTEMBERG: 'Baden-Württemberg',
    BAYERN: 'Bayern',
    BERLIN: 'Berlin',
    BRANDENBURG: 'Brandenburg',
    BREMEN: 'Bremen',
    HAMBURG: 'Hamburg',
    HESSEN: 'Hessen',
    MECKLENBURG_VORPOMMERN: 'Mecklenburg-Vorpommern',
    NIEDERSACHSEN: 'Niedersachsen',
    NORDRHEIN_WESTFALEN: 'Nordrhein-Westfalen',
    RHEINLAND_PFALZ: 'Rheinland-Pfalz',
    SAARLAND: 'Saarland',
    SACHSEN: 'Sachsen',
    SACHSEN_ANHALT: 'Sachsen-Anhalt',
    SCHLESWIG_HOLSTEIN: 'Schleswig-Holstein',
    THUERINGEN: 'Thüringen',
  };
  const key = raw.toUpperCase().replace(/[^A-Z_]/g, '');
  return map[key] || raw.replace(/_/g, ' ');
}

app.get('/api/jobs/ba-search', async (req: Request, res: Response) => {
  const parsed = baQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid search parameters.' });
    return;
  }

  const { was, wo, bundesland, umkreis, veroeffentlichtseit, page, size } = parsed.data;
  const searchLocation = wo.trim() || bundesland.trim();

  const url = new URL('https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs');
  url.searchParams.set('angebotsart', '4'); // 4 = Ausbildung / Duales Studium
  url.searchParams.set('page', String(page));
  url.searchParams.set('size', String(size));
  if (was.trim()) url.searchParams.set('was', was.trim());
  if (searchLocation) url.searchParams.set('wo', searchLocation);
  if (umkreis && searchLocation) url.searchParams.set('umkreis', String(umkreis));
  if (veroeffentlichtseit) url.searchParams.set('veroeffentlichtseit', String(veroeffentlichtseit));

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'X-API-Key': 'jobboerse-jobsuche',
        Accept: 'application/json',
        'User-Agent': 'AzubiWay-Career-Platform/1.0',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      res.status(200).json({
        available: false,
        source: 'Bundesagentur für Arbeit (Jobsuche API v6)',
        reason: `Official API responded with HTTP ${response.status}.`,
        listings: [],
        totalMatches: 0,
        page,
        size,
        fetchedAt: new Date().toISOString(),
      });
      return;
    }

    const data = (await response.json()) as {
      ergebnisliste?: BaV6JobItem[];
      maxErgebnisse?: number;
    };

    const items = Array.isArray(data.ergebnisliste) ? data.ergebnisliste : [];
    const seen = new Set<string>();
    const listings = [];

    for (let idx = 0; idx < items.length; idx += 1) {
      const item = items[idx];
      const refnr = (item.referenznummer || '').trim();
      const titleDe = (item.stellenangebotsTitel || item.hauptberuf || 'Ausbildungsplatz').trim();
      const companyName = (item.firma || 'Unternehmen (Bundesagentur für Arbeit)').trim();
      const addr = item.stellenlokationen?.[0]?.adresse;
      const city = (addr?.ort || 'Deutschland').trim();
      const state = formatGermanRegion(addr?.region);
      const dedupeKey = refnr || `${titleDe.toLowerCase()}|${companyName.toLowerCase()}|${city.toLowerCase()}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const safeExt = safeExternalUrl(item.externeURL);
      const baOfficialUrl = refnr
        ? `https://www.arbeitsagentur.de/jobsuche/jobdetail/${encodeURIComponent(refnr)}`
        : 'https://www.arbeitsagentur.de/jobsuche/suche?angebotsart=4';

      const salary1 =
        typeof item.ausbildungsverguetungJahr1 === 'number' && item.ausbildungsverguetungJahr1 > 0
          ? Math.round(item.ausbildungsverguetungJahr1)
          : 0;
      const salary2 =
        typeof item.ausbildungsverguetungJahr2 === 'number' && item.ausbildungsverguetungJahr2 > 0
          ? Math.round(item.ausbildungsverguetungJahr2)
          : 0;
      const salary3 =
        typeof item.ausbildungsverguetungJahr3 === 'number' && item.ausbildungsverguetungJahr3 > 0
          ? Math.round(item.ausbildungsverguetungJahr3)
          : 0;

      listings.push({
        id: `ba-${(refnr || `idx-${page}-${idx}`).replace(/[^a-zA-Z0-9_-]/g, '-')}`,
        referenceNumber: refnr,
        titleDe,
        titleAr: '',
        occupation: (item.hauptberuf || titleDe).trim(),
        sector: 'Offizielles Angebot',
        companyName,
        city,
        postalCode: addr?.plz || '',
        state,
        distanceKm: typeof item.entfernung === 'number' ? item.entfernung : undefined,
        startDate: item.eintrittszeitraum?.von || '',
        publishedDate:
          item.datumErsteVeroeffentlichung || item.veroeffentlichungszeitraum?.von || '',
        duration: '2–3,5 Jahre (je nach Beruf)',
        salaryYear1: salary1,
        salaryYear2: salary2,
        salaryYear3: salary3,
        germanLevel: 'B1',
        workingTime: item.arbeitszeitVollzeit ? 'Vollzeit' : item.arbeitszeitTeilzeitFlexibel ? 'Teilzeit' : '',
        schoolRequirement: 'Laut Stellenanzeige',
        descriptionDe: `Offizieller Ausbildungseintrag der Bundesagentur für Arbeit (Referenznummer: ${refnr || '—'}). Öffnen Sie die Detailansicht für die vollständige Beschreibung oder den Originallink.`,
        descriptionAr: `فرصة تدريب مهني حقيقية من وكالة العمل الاتحادية الألمانية (رقم المرجع: ${refnr || '—'}). افتح التفاصيل لعرض الوصف الكامل أو اضغط على "اشرح بالعربية".`,
        requirementsDe: 'Vollständige Anforderungen siehe Detailansicht bzw. Originalseite.',
        requirementsAr: 'يرجى الاطلاع على التفاصيل أو الرابط الرسمي للتحقق من الشروط الكاملة.',
        sourceName: 'Bundesagentur für Arbeit',
        sourceUrl: safeExt || baOfficialUrl,
        dataOrigin: 'official_api',
        status: 'published',
        updatedAt: item.aenderungsdatum || item.datumErsteVeroeffentlichung || new Date().toISOString(),
      });
    }

    res.json({
      available: true,
      source: 'Bundesagentur für Arbeit (Jobsuche API v6)',
      totalMatches: typeof data.maxErgebnisse === 'number' ? data.maxErgebnisse : listings.length,
      page,
      size,
      listings,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    res.status(200).json({
      available: false,
      source: 'Bundesagentur für Arbeit (Jobsuche API v6)',
      reason: extractErrorMessage(err),
      listings: [],
      totalMatches: 0,
      page,
      size,
      fetchedAt: new Date().toISOString(),
    });
  }
});

// Official Bundesagentur für Arbeit job details endpoint
const baDetailsSchema = z.object({
  refnr: z.string().regex(/^[a-zA-Z0-9-]{4,64}$/),
});

app.get('/api/jobs/ba-details', async (req: Request, res: Response) => {
  const parsed = baDetailsSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reference number.' });
    return;
  }

  const refnr = parsed.data.refnr;
  const encoded = Buffer.from(refnr, 'utf8').toString('base64');
  const url = `https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/jobdetails/${encodeURIComponent(encoded)}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-API-Key': 'jobboerse-jobsuche',
        Accept: 'application/json',
        'User-Agent': 'AzubiWay-Career-Platform/1.0',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      res.status(200).json({ available: false, reason: `HTTP ${response.status}` });
      return;
    }

    const d = (await response.json()) as {
      stellenangebotsBeschreibung?: string;
      geforderterBildungsabschluss?: string;
      ausbildungsverguetungJahr1?: number;
      ausbildungsverguetungJahr2?: number;
      ausbildungsverguetungJahr3?: number;
      allianzpartnerUrl?: string;
      externeURL?: string;
      aenderungsdatum?: string;
      datumErsteVeroeffentlichung?: string;
      eintrittszeitraum?: { von?: string };
      vertragsdauer?: string;
    };

    const extUrl = safeExternalUrl(d.externeURL);
    const partnerUrl = safeExternalUrl(d.allianzpartnerUrl);
    const isGenericBaRoot = (u: string) =>
      /^https?:\/\/(www\.)?arbeitsagentur\.de\/?$/i.test(u);
    const sourceUrl =
      (extUrl && !isGenericBaRoot(extUrl) ? extUrl : '') ||
      (partnerUrl && !isGenericBaRoot(partnerUrl) ? partnerUrl : '') ||
      `https://www.arbeitsagentur.de/jobsuche/jobdetail/${encodeURIComponent(refnr)}`;

    const formatSchool = (raw?: string): string => {
      if (!raw) return '';
      const map: Record<string, string> = {
        MITTLERE_REIFE_MITTLERER_BILDUNGSABSCHLUSS: 'Mittlere Reife / Mittlerer Bildungsabschluss',
        HAUPTSCHULABSCHLUSS: 'Hauptschulabschluss',
        QUALIFIZIERENDER_HAUPTSCHULABSCHLUSS: 'Qualifizierender Hauptschulabschluss',
        ABITUR_ALLGEMEINE_HOCHSCHULREIFE: 'Abitur / Allgemeine Hochschulreife',
        FACHHOCHSCHULREIFE: 'Fachhochschulreife',
        KEINE_ANGABE: '',
        OHNE_ABSCHLUSS: 'Ohne Schulabschluss möglich',
      };
      return map[raw] ?? raw.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
    };

    res.json({
      available: true,
      descriptionDe: d.stellenangebotsBeschreibung || '',
      schoolRequirement: formatSchool(d.geforderterBildungsabschluss),
      salaryYear1: typeof d.ausbildungsverguetungJahr1 === 'number' ? Math.round(d.ausbildungsverguetungJahr1) : 0,
      salaryYear2: typeof d.ausbildungsverguetungJahr2 === 'number' ? Math.round(d.ausbildungsverguetungJahr2) : 0,
      salaryYear3: typeof d.ausbildungsverguetungJahr3 === 'number' ? Math.round(d.ausbildungsverguetungJahr3) : 0,
      startDate: d.eintrittszeitraum?.von || '',
      publishedDate: d.datumErsteVeroeffentlichung || '',
      updatedAt: d.aenderungsdatum || '',
      sourceUrl,
    });
  } catch (err) {
    res.status(200).json({ available: false, reason: extractErrorMessage(err) });
  }
});

// --- AI Career Assistant Endpoints (Free tier gemini-3.5-flash-lite, fast thinking_level: "low", store: false) ---

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1).max(3000),
      })
    )
    .min(1)
    .max(20),
  preferredLanguage: z.enum(['de', 'ar']).default('ar'),
});

app.post('/api/ai/chat', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid message.' });
    return;
  }
  const { messages, preferredLanguage } = parsed.data;
  const transcript = messages
    .map((m) => `${m.role === 'user' ? 'User' : 'AzubiWay AI'}: ${m.content}`)
    .join('\n\n');

  const sysInstruction =
    preferredLanguage === 'ar'
      ? `أنت "مساعد AzubiWay الذكي" — مستشار مهني متخصص في التدريب المهني (Ausbildung) في ألمانيا.
افهم الأسئلة بالعربية أو الألمانية وأجب أساساً باللغة العربية الواضحة والمنظمة مع ذكر المصطلحات الألمانية المهمة بين قوسين عند الحاجة.
ساعد المستخدمين في: اختيار المهن المناسبة، شروط التقديم واللغة (B1/B2)، معادلة الشهادات، عقود التدريب (Ausbildungsvertrag / Probezeit / Berufsschule)، المقابلات، صياغة الرسائل الألمانية، شرح الوثائق الألمانية، والترجمة بين العربية والألمانية.
لا تخترع أبداً وظائف شاغرة حقيقية أو رواتب مضمونة أو أرقاماً قانونية غير مؤكدة، ووجّه المستخدم دائماً للتحقق من الشروط الرسمية (مثل Bundesagentur für Arbeit أو IHK/HWK).`
      : `Du bist der "AzubiWay KI-Berater" — ein erfahrener Berufsberater für die duale und schulische Ausbildung in Deutschland.
Verstehe Fragen auf Deutsch und Arabisch und antworte klar, strukturiert und praxisnah auf Deutsch (mit arabischen Begriffserklärungen, wenn hilfreich).
Hilf bei Berufswahl, Voraussetzungen, Sprachniveau (B1/B2), Bewerbungsverfahren, deutschen Arbeitsbegriffen (Ausbildungsvertrag, Probezeit, Berufsschule), Vorstellungsgesprächen, Dokumentenerklärung, formellen Nachrichten und Übersetzungen.
Erfinde niemals reale freie Stellen, garantierte Gehälter oder unbestätigte Rechtsauskünfte.`;

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: sysInstruction,
      input: transcript,
      generation_config: { thinking_level: 'low' },
      store: false,
    });
    const reply = interaction.output_text?.trim();
    if (!reply) {
      throw new Error('Empty response from AI assistant.');
    }
    res.json({ reply });
  } catch (err) {
    sendAiError(res, err);
  }
});

const anschreibenSchema = z.object({
  fullName: z.string().min(1).max(120),
  city: z.string().max(100).optional().default(''),
  email: z.string().max(180).optional().default(''),
  phone: z.string().max(40).optional().default(''),
  occupation: z.string().min(1).max(160),
  companyName: z.string().min(1).max(160),
  companyCity: z.string().max(100).optional().default(''),
  germanLevel: z.string().max(40).optional().default('B1'),
  background: z.string().max(2500).optional().default(''),
  strengths: z.string().max(1000).optional().default(''),
  motivation: z.string().max(1500).optional().default(''),
  jobAdText: z.string().max(4000).optional().default(''),
  startDate: z.string().max(60).optional().default(''),
});

app.post('/api/ai/anschreiben', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  const parsed = anschreibenSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide your name, target occupation, and company name.' });
    return;
  }

  const d = parsed.data;
  try {
    const result = await runJsonInteraction<{
      letterDe: string;
      explanationAr: string;
      checklistAr: string[];
    }>(
      'You are an experienced German Ausbildung career coach fluent in German and Arabic. Write natural, individual, DIN 5008-formatted German cover letters (Anschreiben) using REAL newline characters (\\n) between sender lines, recipient lines, date, Betreff, greeting, paragraphs, and closing. Never use "---" or "|" separators. Never invent fake degrees, jobs, or certificates.',
      `Create a customized German Anschreiben for an Ausbildung application.
Applicant Name: ${d.fullName}
City: ${d.city || '[Stadt]'}
Email: ${d.email || '[E-Mail]'}
Phone: ${d.phone || '[Telefon]'}
Target Occupation: ${d.occupation}
Company: ${d.companyName} (${d.companyCity || 'Deutschland'})
Target Start Date: ${d.startDate || 'nächstmöglichen Zeitpunkt'}
German Level: ${d.germanLevel}
Background / Education / Experience (use ONLY what is stated here): ${d.background || 'Keine weiteren Angaben'}
Strengths: ${d.strengths || 'Zuverlässigkeit, Teamfähigkeit, Lernbereitschaft'}
Personal Motivation: ${d.motivation || 'Keine weiteren Angaben'}
Job Advertisement Text (align letter gently if provided): ${d.jobAdText || 'Nicht angegeben'}

Return JSON with:
- letterDe: Complete clean German Anschreiben formatted with genuine line breaks (\\n).
- explanationAr: Clear Arabic explanation of what each paragraph communicates and what placeholders to verify.
- checklistAr: 4 concise Arabic tips before submitting.`,
      {
        type: 'object',
        properties: {
          letterDe: { type: 'string' },
          explanationAr: { type: 'string' },
          checklistAr: { type: 'array', items: { type: 'string' } },
        },
        required: ['letterDe', 'explanationAr', 'checklistAr'],
      }
    );
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

const emailSchema = z.object({
  fullName: z.string().min(1).max(120),
  occupation: z.string().min(1).max(160),
  companyName: z.string().min(1).max(160),
  contactPerson: z.string().max(120).optional().default(''),
  emailType: z.enum(['application', 'inquiry', 'followup', 'thankyou', 'reschedule']).default('application'),
  note: z.string().max(1000).optional().default(''),
});

app.post('/api/ai/email', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  const parsed = emailSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid email template input.' });
    return;
  }
  const d = parsed.data;
  try {
    const result = await runJsonInteraction<{
      subjectDe: string;
      bodyDe: string;
      translationAr: string;
      explanationAr: string;
    }>(
      'You write concise, formal, courteous German application emails for Ausbildung candidates with real newline formatting and clear Arabic translation plus brief etiquette guidance.',
      `Write a German email for an Ausbildung applicant.
Type: ${d.emailType} (application = Bewerbung, inquiry = Nachfrage nach freiem Platz, followup = Rückfrage nach Bewerbung, thankyou = Dankesmail nach Gespräch, reschedule = Terminverschiebung freundlich anfragen)
Applicant: ${d.fullName}
Occupation: ${d.occupation}
Company: ${d.companyName}
Contact Person: ${d.contactPerson || 'Damen und Herren'}
Additional context: ${d.note || 'none'}`,
      {
        type: 'object',
        properties: {
          subjectDe: { type: 'string' },
          bodyDe: { type: 'string' },
          translationAr: { type: 'string' },
          explanationAr: { type: 'string' },
        },
        required: ['subjectDe', 'bodyDe', 'translationAr', 'explanationAr'],
      }
    );
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

const interviewSchema = z.object({
  occupation: z.string().min(1).max(160),
  companyName: z.string().max(160).optional().default(''),
  germanLevel: z.string().max(40).optional().default('B1'),
  userQuestion: z.string().max(1000).optional().default(''),
});

app.post('/api/ai/interview', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  const parsed = interviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please specify the target occupation.' });
    return;
  }
  const d = parsed.data;
  try {
    const result = await runJsonInteraction<{
      questions: Array<{
        questionDe: string;
        questionAr: string;
        sampleAnswerDe: string;
        coachingAr: string;
      }>;
    }>(
      'You prepare Arabic-speaking applicants for German Ausbildung job interviews (Vorstellungsgespräch). Use clear natural German matching the candidate level and practical Arabic coaching.',
      `Prepare 5 realistic interview questions for an Ausbildung in "${d.occupation}"${d.companyName ? ` at "${d.companyName}"` : ''}. Candidate German level: ${d.germanLevel}. ${d.userQuestion ? `Extra focus requested: ${d.userQuestion}` : ''}`,
      {
        type: 'object',
        properties: {
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                questionDe: { type: 'string' },
                questionAr: { type: 'string' },
                sampleAnswerDe: { type: 'string' },
                coachingAr: { type: 'string' },
              },
              required: ['questionDe', 'questionAr', 'sampleAnswerDe', 'coachingAr'],
            },
          },
        },
        required: ['questions'],
      }
    );
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

const interviewFeedbackSchema = z.object({
  occupation: z.string().max(160).optional().default('Ausbildung'),
  questionDe: z.string().min(1).max(600),
  userAnswerDe: z.string().min(1).max(2500),
  germanLevel: z.string().max(40).optional().default('B1'),
});

app.post('/api/ai/interview-feedback', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  const parsed = interviewFeedbackSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter the interview question and your answer.' });
    return;
  }
  const d = parsed.data;
  try {
    const result = await runJsonInteraction<{
      correctedDe: string;
      suggestedDe: string;
      mistakesAr: string[];
      clarityFeedbackAr: string;
      relevanceFeedbackAr: string;
    }>(
      'You are an encouraging German Ausbildung interview coach and German grammar tutor for Arabic speakers. Correct grammar accurately without inventing false facts about the candidate, explain mistakes clearly in Arabic, and suggest a more professional yet natural German answer.',
      `Target Ausbildung: ${d.occupation}
Candidate German Level: ${d.germanLevel}
Interview Question (German): ${d.questionDe}
Candidate's Answer (German): ${d.userAnswerDe}

Return JSON with:
- correctedDe: The candidate's own answer corrected grammatically.
- suggestedDe: A more professional, natural sample improvement keeping the candidate's facts.
- mistakesAr: Specific grammar/word-order/vocabulary mistakes explained clearly in Arabic.
- clarityFeedbackAr: Brief constructive feedback in Arabic on clarity & tone.
- relevanceFeedbackAr: Brief constructive feedback in Arabic on relevance to the question.`,
      {
        type: 'object',
        properties: {
          correctedDe: { type: 'string' },
          suggestedDe: { type: 'string' },
          mistakesAr: { type: 'array', items: { type: 'string' } },
          clarityFeedbackAr: { type: 'string' },
          relevanceFeedbackAr: { type: 'string' },
        },
        required: [
          'correctedDe',
          'suggestedDe',
          'mistakesAr',
          'clarityFeedbackAr',
          'relevanceFeedbackAr',
        ],
      }
    );
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

const translateSchema = z.object({
  text: z.string().min(1).max(4000),
  direction: z.enum(['de-to-ar', 'ar-to-de']).default('de-to-ar'),
});

app.post('/api/ai/translate', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  const parsed = translateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter text to translate.' });
    return;
  }
  const { text, direction } = parsed.data;
  try {
    const result = await runJsonInteraction<{
      translation: string;
      explanationAr: string;
      keyTerms: Array<{ termDe: string; meaningAr: string }>;
    }>(
      'You translate German Ausbildung documents, job ads, and formal letters into natural Arabic or vice versa, and explain important vocational/legal German terms clearly in Arabic.',
      `Direction: ${direction === 'de-to-ar' ? 'German to Arabic' : 'Arabic to formal German suitable for Ausbildung applications'}.
Input text:
${text}`,
      {
        type: 'object',
        properties: {
          translation: { type: 'string' },
          explanationAr: { type: 'string' },
          keyTerms: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                termDe: { type: 'string' },
                meaningAr: { type: 'string' },
              },
              required: ['termDe', 'meaningAr'],
            },
          },
        },
        required: ['translation', 'explanationAr', 'keyTerms'],
      }
    );
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

const cvReviewSchema = z.object({
  targetOccupation: z.string().min(1).max(160),
  cvSummary: z.string().min(1).max(6000),
});

app.post('/api/ai/cv-review', async (req: Request, res: Response) => {
  if (!requireApiKey(res)) return;
  const parsed = cvReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide your target occupation and CV details.' });
    return;
  }
  const { targetOccupation, cvSummary } = parsed.data;
  try {
    const result = await runJsonInteraction<{
      improvedSummaryDe: string;
      feedbackAr: string[];
      missingItemsDe: string[];
    }>(
      'You review German tabular CVs (tabellarischer Lebenslauf) for Ausbildung candidates. Provide constructive, realistic phrasing improvements WITHOUT inventing or inferring fake qualifications, degrees (NEVER write "Abitur", "Realschulabschluss", or "Bachelor" unless explicitly stated by the user), experience, or certificates.',
      `Target Ausbildung: ${targetOccupation}
Current CV Content:
${cvSummary}`,
      {
        type: 'object',
        properties: {
          improvedSummaryDe: { type: 'string' },
          feedbackAr: { type: 'array', items: { type: 'string' } },
          missingItemsDe: { type: 'array', items: { type: 'string' } },
        },
        required: ['improvedSummaryDe', 'feedbackAr', 'missingItemsDe'],
      }
    );
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname);
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AzubiWay server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AzubiWay server:', err);
  process.exit(1);
});
