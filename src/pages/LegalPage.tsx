import React from 'react';
import { useApp } from '../contexts/AppContext';

export const LegalPage: React.FC<{ type: 'impressum' | 'datenschutz' }> = ({ type }) => {
  const { language, navigate } = useApp();
  const isAr = language === 'ar';

  if (type === 'impressum') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 azubi-fade-in space-y-6">
        <div
          role="note"
          className="rounded-xl border border-amber-300 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-950 dark:text-amber-200 leading-relaxed"
        >
          {isAr
            ? 'تنبيه قبل الإطلاق العام: لم يتم اختلاق أي عنوان أو رقم هاتف أو سجل تجاري. يجب على المشغّل (حمزة سليمان - شخص طبيعي) إضافة عنوان بريدي قابل للاستلام القانوني وبريد إلكتروني فعال ومراجعة هذه الصفحة قانونياً قبل النشر العام الواسع في ألمانيا.'
            : 'Hinweis vor dem öffentlichen Betrieb: Es wurden keine fiktiven Adressen, Telefonnummern, Handelsregisterdaten oder USt-IdNr. eingetragen. Bitte ergänzen Sie als natürliche Person (Hamzah Suliman) Ihre tatsächliche ladungsfähige Anschrift und direkte Kontaktmöglichkeit und lassen Sie die Angaben vor dem breiten Produktivbetrieb rechtlich prüfen.'}
        </div>

        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Impressum (§ 5 DDG)
        </h1>

        <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {isAr ? 'بيانات المشغّل (شخص طبيعي)' : 'Angaben gemäß § 5 DDG (natürliche Person)'}
          </h2>
          <p>
            <strong>Projekt / Plattform:</strong> AzubiWay (https://azubiway.ai.studio/)
          </p>
          <p>
            <strong>Betreiber / Verantwortlicher:</strong> Hamzah Suliman
          </p>
          <p>
            <strong>Rechtsform:</strong>{' '}
            {isAr
              ? 'مشغل فردي (شخص طبيعي — ليست شركة مسجلة حالياً)'
              : 'Privat / Einzelbetreiber (natürliche Person, keine eingetragene Gesellschaft — soweit nicht rechtlich anders einzuordnen)'}
          </p>
          <p>
            <strong>Anschrift:</strong>{' '}
            <em>[Ladungsfähige Postanschrift in Deutschland durch Hamzah Suliman zu ergänzen]</em>
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {isAr ? 'التواصل السريع' : 'Kontaktmöglichkeit (§ 5 Abs. 1 Nr. 2 DDG)'}
          </h2>
          <p>
            <strong>E-Mail:</strong>{' '}
            <em>[Aktive offizielle Kontakt-E-Mail-Adresse durch Hamzah Suliman zu ergänzen]</em>
          </p>
          <p>
            <strong>Telefon / Alternative schnelle Kommunikation:</strong>{' '}
            <em>[Telefonnummer oder gleichwertiges Online-Kontaktmittel durch Hamzah Suliman zu ergänzen]</em>
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {isAr ? 'المسؤول التحريري' : 'Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV'}
          </h2>
          <p>
            Hamzah Suliman ·{' '}
            <em>[Ladungsfähige Anschrift wie oben — nur erforderlich bei journalistisch-redaktionellen Angeboten]</em>
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {isAr ? 'نطاق العرض والمصادر الخارجية' : 'Kostenloses Angebot, Quellen & Haftung für externe Links'}
          </h2>
          <p>
            {isAr
              ? 'منصة AzubiWay مجانية حالياً بالكامل دون إعلانات أو اشتراكات أو مدفوعات. تُعرض الشواغر المباشرة من وكالة العمل الاتحادية الألمانية مع الإشارة للمصدر، وتُميَّز البيانات التوضيحية بوضوح كأمثلة وليست وظائف حقيقية. لا نتحمل مسؤولية محتوى الروابط الخارجية.'
              : 'AzubiWay ist derzeit vollständig kostenlos, ohne Werbung, ohne Abonnements und ohne Zahlungsfunktionen. Echte Ausbildungsangebote werden über die Schnittstelle der Bundesagentur für Arbeit mit Quellenangabe verlinkt; Beispieldaten sind ausdrücklich als Demonstrationsdaten gekennzeichnet. Für Inhalte externer verlinkter Seiten sind ausschließlich deren Betreiber verantwortlich.'}
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {isAr ? 'معلومات عن الذكاء الاصطناعي' : 'Hinweis zu KI-gestützten Inhalten'}
          </h2>
          <p>
            {isAr
              ? 'تعتمد أدوات المساعدة في التقديم على الذكاء الاصطناعي ولا تشكّل استشارة قانونية أو مهنية ملزمة. يُرجى مراجعة كل مستند أو معلومة قبل إرسالها.'
              : 'Die integrierten Bewerbungswerkzeuge nutzen KI zur Texterstellung und Erklärung. Ausgaben stellen keine verbindliche Rechts- oder Arbeitsberatung dar und müssen vor der Nutzung eigenständig geprüft werden.'}
          </p>
        </section>

        <button
          type="button"
          onClick={() => navigate('datenschutz')}
          className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
        >
          {isAr ? 'الانتقال إلى سياسة الخصوصية (Datenschutzerklärung) ←' : 'Zur Datenschutzerklärung →'}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 azubi-fade-in space-y-6">
      <div
        role="note"
        className="rounded-xl border border-amber-300 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-950 dark:text-amber-200 leading-relaxed"
      >
        {isAr
          ? 'تنبيه مهم: تصف سياسة الخصوصية هذه السلوك التقني الفعلي للتطبيق حالياً، ولا تغني عن المراجعة القانونية المتخصصة وفق اللائحة الأوروبية (DSGVO) وقانون (BDSG) و(TDDDG) قبل الإطلاق العام. يجب على حمزة سليمان تعبئة العنوان وبريد التواصل الخاص بالخصوصية.'
          : 'Wichtiger Hinweis: Diese Datenschutzerklärung bildet die tatsächliche technische Verarbeitung von AzubiWay ab und ersetzt keine Rechtsberatung. Bitte ergänzen Sie Ihre Kontaktdaten und lassen Sie den Text (inkl. Drittlandtransfers & Auftragsverarbeitungsverträgen) vor dem öffentlichen Betrieb durch eine qualifizierte Rechts- oder Datenschutzberatung prüfen.'}
      </div>

      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
        Datenschutzerklärung (DSGVO / BDSG / TDDDG)
      </h1>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          1. Verantwortlicher (Art. 4 Nr. 7 DSGVO)
        </h2>
        <p>Hamzah Suliman · AzubiWay (https://azubiway.ai.studio/)</p>
        <p>
          <em>[Vollständige Anschrift und Datenschutz-Kontakt-E-Mail durch Hamzah Suliman zu ergänzen]</em>
        </p>
      </section>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          2. Hosting & Bereitstellung
        </h2>
        <p>
          Die Webanwendung und die serverseitigen API-Routen werden über HTTPS in einer Google-Cloud-Run- /
          KI-Studio-Hostingumgebung betrieben. Beim Aufruf fallen technisch notwendige Verbindungsdaten
          (z. B. IP-Adresse, Zeitstempel, User-Agent) zur sicheren Auslieferung an (Rechtsgrundlage:
          Art. 6 Abs. 1 lit. f DSGVO).
        </p>
      </section>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          3. Benutzerkonten & Datenspeicherung (Google Firebase)
        </h2>
        <p>
          Für freiwillige Anmeldung, Profilangaben, gespeicherte Ausbildungsplätze, Bewerbungsstatus,
          Notizen, Erinnerungen und gespeicherte Bewerbungsdokumente nutzt AzubiWay Google Firebase
          (Authentication & Cloud Firestore). Daten sind per Firestore Security Rules strikt auf das
          jeweilige Benutzerkonto isoliert (kein Zugriff durch andere normale Nutzer).
        </p>
        <p>
          <strong>Drittlandbezug & AV-Vertrag:</strong> Bei Nutzung von Google Firebase können Daten
          auch auf Servern außerhalb der EU/des EWR (insb. USA) verarbeitet werden. Ein
          Auftragsverarbeitungsvertrag (DPA/AVV) sowie die Prüfung geeigneter Garantien (EU-US Data
          Privacy Framework / Standardvertragsklauseln) müssen vom Betreiber im Google-/Firebase-Konto
          geprüft und dokumentiert werden.
        </p>
      </section>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          4. KI-Bewerbungsassistent (Gemini API, EU AI Act)
        </h2>
        <p>
          Wenn Sie aktiv den KI-Assistenten nutzen (Chat, Lebenslauf-Prüfung, Anschreiben,
          Bewerbungs-E-Mail, Interview-Übung oder Übersetzung einer Stellenbeschreibung), werden Ihre
          eingegebenen Texte über unseren Backend-Server an die Gemini API von Google übermittelt
          (Konfiguration: <code>store: false</code> — keine dauerhafte serverseitige Speicherung
          durch unsere API-Route; Verarbeitung durch Google unterliegt den jeweils geltenden
          API-Nutzungs- und Datenschutzbedingungen).
        </p>
        <p>
          <strong>Datenminimierung:</strong> Bitte geben Sie <strong>keine</strong> besonderen
          Kategorien personenbezogener Daten (Art. 9 DSGVO, z. B. Gesundheitsdaten, Religion) sowie
          keine Ausweisnummern, Bankdaten oder Passwörter in KI-Felder ein.
        </p>
      </section>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          5. Live-Ausbildungssuche (Bundesagentur für Arbeit)
        </h2>
        <p>
          Bei Nutzung der Live-Suche werden ausschließlich Ihre gewählten Suchfilter (Beruf, Stadt,
          PLZ, Bundesland, Umkreis, Zeitraum) über unseren Server an die öffentliche
          Jobsuche-Schnittstelle der Bundesagentur für Arbeit weitergeleitet. Es werden keine
          Kontodaten oder Bewerbungsunterlagen an die Bundesagentur übermittelt.
        </p>
      </section>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          6. Cookies, Local Storage & TDDDG (§ 25)
        </h2>
        <p>
          AzubiWay setzt <strong>keine</strong> Werbe-, Tracking- oder Analyse-Cookies ein. Im Browser
          werden ausschließlich technisch erforderliche Einträge gespeichert:
          <code> azubiway_lang</code> (Sprache DE/AR), <code>azubiway_theme</code> (Hell/Dunkel),
          <code> azubiway_initial_search</code> (kurzzeitige Übergabe der Startseiten-Suche im
          Session Storage) und optional <code>azubiway_ai_chat_v1</code> (lokaler Chatverlauf auf
          Ihrem Gerät, jederzeit löschbar).
        </p>
      </section>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          7. Schriftarten (Google Fonts)
        </h2>
        <p>
          Die Anwendung bindet Schriftarten derzeit über <code>fonts.googleapis.com</code> und{' '}
          <code>fonts.gstatic.com</code> ein. Dabei wird Ihre IP-Adresse an Google übermittelt. Für
          strengste DSGVO-Konformität in Deutschland wird empfohlen, die Schriftarten künftig lokal
          zu hosten (siehe Prüfbericht).
        </p>
      </section>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          8. Speicherdauer, Kontolöschung & Ihre Rechte (Art. 15–21, 77 DSGVO)
        </h2>
        <p>
          Gespeicherte Kontodaten bleiben bestehen, bis Sie sie selbst löschen. Sie können Ihr Konto
          samt gespeicherter Favoriten, Bewerbungsstatus und Dokumente jederzeit direkt in der App
          unter <strong>„Mein Bereich → Profil & Konto → Konto dauerhaft löschen“</strong> entfernen.
        </p>
        <p>
          Sie haben das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17),
          Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20), Widerspruch
          (Art. 21) sowie Beschwerde bei einer zuständigen Datenschutzaufsichtsbehörde (Art. 77
          DSGVO).
        </p>
      </section>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          9. Werbung & Zahlungen
        </h2>
        <p>
          AzubiWay verwendet keine Werbenetzwerke, kein Nutzer-Tracking für Dritte und verarbeitet
          keine Zahlungsdaten.
        </p>
      </section>

      <button
        type="button"
        onClick={() => navigate('impressum')}
        className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
      >
        {isAr ? 'الانتقال إلى البيانات القانونية (Impressum) ←' : 'Zum Impressum →'}
      </button>
    </div>
  );
};
