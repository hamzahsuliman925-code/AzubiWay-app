# AzubiWay — Google Play Store Listing & Release Pack

- **App Name**: AzubiWay
- **Package ID**: `ai.azubiway.app`
- **Version**: `1.0.0` (`versionCode: 1`)
- **Founder / Developer**: Hamzah Suliman
- **Website**: https://azubiway.ai.studio/
- **Privacy Policy URL**: https://azubiway.ai.studio/ (open Footer → Datenschutzerklärung — ensure bracketed address/email placeholders are filled before submission!)
- **Category**: Education (or Business)
- **Pricing**: Free (no ads, no subscriptions, no in-app purchases)
- **Target SDK**: Android API 36 (minSdk 24 / Android 7.0+)

---

## German (de-DE)

**Short Description (max 80 chars)**
Ausbildungsplätze in Deutschland finden – kostenlos auf Deutsch & Arabisch.

**Full Description**
AzubiWay ist deine kostenlose, zweisprachige Plattform (Deutsch & Arabisch) für den Weg in die Ausbildung in ganz Deutschland.

Was bietet AzubiWay?
• Echte Live-Ausbildungssuche: Durchsuche aktuelle Ausbildungsplätze aus allen 16 Bundesländern direkt über die öffentliche Jobsuche-Schnittstelle der Bundesagentur für Arbeit – mit Filter nach Beruf, Stadt, PLZ, Bundesland, Umkreis und Veröffentlichungsdatum.
• Arabische Erklärungen auf Klick: Lasse dir deutsche Stellenbeschreibungen verständlich auf Arabisch zusammenfassen und wichtige Fachbegriffe erklären.
• Berufsbilder & Bildungszentrum: Informiere dich über anerkannte Ausbildungsberufe mit Dauer, Orientierungsgehalt, Sprachniveau und Schulabschluss.
• KI-Bewerbungsassistent: Stelle Fragen auf Deutsch oder Arabisch, erstelle deinen tabellarischen Lebenslauf (3 Vorlagen, A4-PDF-Druck), schreibe natürliche DIN-5008-Anschreiben und formelle Bewerbungs-E-Mails und übe Vorstellungsgespräche mit Grammatik-Feedback.
• Persönlicher Bereich: Speichere Favoriten, verwalte deinen Bewerbungsstatus, Notizen und Erinnerungen sicher in deinem Konto.
• Vollständiges RTL & LTR sowie Hell- und Dunkelmodus.

Transparent & fair:
• 100 % kostenlos – keine Werbung, keine Abos, keine versteckten Gebühren.
• Klare Trennung zwischen offiziellen Live-Stellenanzeigen und ausdrücklich gekennzeichneten Beispieldaten.

Gegründet von Hamzah Suliman.

---

## Arabic (ar)

**الوصف القصير (بحد أقصى 80 حرفاً)**
ابحث عن فرص التدريب المهني (Ausbildung) في ألمانيا مجاناً بالعربية والألمانية.

**الوصف الكامل**
AzubiWay هي منصتك المجانية ثنائية اللغة (العربية والألمانية) للعثور على فرص التدريب المهني (Ausbildung) في جميع الولايات الألمانية الـ 16 وتجهيز ملف التقديم بسهولة.

أبرز الميزات:
• بحث مباشر عن فرص حقيقية: تصفح شواغر التدريب المهني الفعلية من وكالة العمل الاتحادية الألمانية (Bundesagentur für Arbeit) مع البحث بالمهنة والمدينة والرمز البريدي والولاية ونطاق المسافة وتاريخ النشر.
• شرح الوصف الألماني بالعربية: افهم تفاصيل وشروط الإعلانات الألمانية والمصطلحات المهمة بضغطة واحدة.
• دليل المهن والمركز التعليمي: تعرّف على المهن المعترف بها مع المدة والراتب التقديري ومستوى اللغة المطلوب.
• مساعد التقديم الذكي: اطرح أسئلتك بالعربية أو الألمانية، أنشئ سيرتك الذاتية (Lebenslauf) بثلاثة قوالب مع طباعة PDF بحجم A4، اكتب رسالة التقديم (Anschreiben) ورسائل البريد الرسمية، وتدرّب على مقابلة العمل مع تصحيح القواعد.
• لوحة تحكم شخصية: احفظ الفرص المفضلة وتابع حالة طلباتك وملاحظاتك ومواعيدك المهمة بشكل آمن.
• دعم كامل لاتجاه العربية (RTL) والألمانية (LTR) والوضع الليلي والنهاري.

مجاني 100% للجميع — بلا إعلانات أو اشتراكات أو ميزات مدفوعة. نميّز بوضوح بين الشواغر الرسمية الحية والأمثلة التوضيحية.

تأسيس: Hamzah Suliman (حمزة سليمان).

---

## Release Notes (Version 1.0.0)
- **DE**: Erste Veröffentlichung von AzubiWay für Android mit echter Ausbildungssuche (Bundesagentur für Arbeit), zweisprachiger Oberfläche (DE/AR), KI-Bewerbungsassistent, Lebenslauf- & Anschreiben-PDF und persönlichem Bewerbungstracker.
- **AR**: الإصدار الأول من تطبيق AzubiWay لنظام أندرويد مع البحث المباشر عن فرص التدريب المهني في ألمانيا، دعم العربية والألمانية، مساعد التقديم الذكي، إنشاء السيرة الذاتية ورسالة التقديم PDF، ومتابعة الطلبات.

---

## Data Safety Declaration Guide (Google Play Console)
Answer accurately based on the real implementation:
- **Does your app collect or share user data?** Yes (only for account, saved applications, documents, and server-side AI/job search processing).
- **Is all data encrypted in transit?** Yes (HTTPS enforced via `usesCleartextTraffic="false"` and TLS).
- **Can users request data deletion?** Yes — directly inside the app under *Mein Bereich → Profil & Konto → Konto dauerhaft löschen*.
- **Data types collected**:
  - *Personal info* (Name, Email address, optional Phone/City/Bio): Account management & app functionality via Firebase Auth / Firestore. Not shared for advertising.
  - *App activity* (Saved opportunities, application status, notes, user-submitted reports): App functionality via Firestore.
  - *User-generated text* (AI prompts for chat/CV/Anschreiben/interview practice): Processed server-side via Gemini API (`store: false`, not retained by our server).
- **Ads / Tracking**: None (no ad SDKs, no third-party ad tracking).

---

## Permissions Review
The Android manifest requests ONLY the minimal required permissions:
- `android.permission.INTERNET` (live job search, Firebase, AI assistant)
- `android.permission.ACCESS_NETWORK_STATE` (graceful offline detection)
No camera, microphone, contacts, SMS, storage, or background location permissions are requested.

---

## Content Rating Preparation
- Category: **Utility / Productivity / Education**
- Violence / Sexual Content / Gambling / Drugs: **None**
- User-to-user chat / public comments: **None** (private owner-scoped records only; AI assistant is private single-user).
- Expected rating: **PEGI 3 / Everyone / USK 0** (completed via Play Console IARC questionnaire).

---

## Store Graphic Assets Included
- App Icon (`512×512 PNG`): `google-play/assets/icon-512x512.png`
- Feature Graphic (`1024×500 PNG`): `google-play/assets/feature-graphic-1024x500.png`
- **Owner Action**: Take 2–4 real phone screenshots inside the running app (Home, Live Search, Arabic RTL, AI Assistant) and upload them to Google Play Console (minimum 2 phone screenshots required).
