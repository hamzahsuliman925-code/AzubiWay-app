# AzubiWay — German & EU Legal / Technical Compliance Audit Report

- **Project**: AzubiWay (`https://azubiway.ai.studio/`)
- **Android App**: `AzubiWay` · Package ID `ai.azubiway.app` · Version `1.0.0`
- **Founder & Operator**: **Hamzah Suliman** (treated as natural person / individual operator, *not* a registered company)
- **Business Model**: Completely free (no ads, no subscriptions, no paid features, no payment processing)
- **Audit Scope**: DDG (§ 5), MStV (§ 18), DSGVO (GDPR), BDSG, TDDDG (§ 25), EU AI Act (Art. 50), BFSG (accessibility), third-party API terms, Firestore security, and Google Play release rules.

> **Important Disclaimer**: This is a technical and structural compliance audit — **not** legal advice and **not** a claim of 100% legal compliance. A qualified German lawyer (*Rechtsanwalt für IT-/Medienrecht*) and/or privacy specialist must review the final texts and contractual setup before broad public launch.

---

## A. Requirements Implemented Automatically (in Code)

| Area | Files Modified / Verified | Safeguard Implemented |
|---|---|---|
| **Impressum accessibility & direct URLs** | `src/components/Footer.tsx`, `src/contexts/AppContext.tsx`, `src/pages/LegalPage.tsx` | Accessible from **every page** via footer links AND direct shareable URLs (`#impressum`, `#datenschutz`) for Google Play and Android back navigation. Natural-person framing for **Hamzah Suliman** with zero invented addresses, register numbers, or VAT IDs. |
| **Accurate Datenschutzerklärung** | `src/pages/LegalPage.tsx` | Reflects actual architecture: Cloud Run hosting, Firebase Auth & Firestore (with EU/US transfer & DPA notes), Gemini API server-side (`store: false` + Art. 9 sensitive-data warning), Bundesagentur für Arbeit Jobsuche v6 API, Google Fonts IP-transfer note, TDDDG § 25 local/session storage list, deletion steps, and Art. 15–21 / 77 DSGVO rights. |
| **EU AI Act Art. 50 Transparency** | `src/pages/AssistantPage.tsx`, `src/pages/LegalPage.tsx` | Prominent bilingual (DE/AR) disclosure informing users they are interacting with an AI system, outputs can contain errors and are **not** binding legal/employment advice, and sensitive data (ID/health) should not be entered. |
| **Data Minimization & Account Deletion** | `src/contexts/AppContext.tsx`, `src/pages/DashboardPage.tsx`, `server.ts` | Users can permanently delete their account, profile, saved applications, and saved documents in-app (`Mein Bereich → Profil & Konto → Konto dauerhaft löschen`). Server calls Gemini with `store: false` and never exposes `GEMINI_API_KEY`. |
| **Firestore Rules & Security** | `firestore.rules`, `server.ts` | Global default-deny; `users`, `applications`, and `documents` strictly owner-scoped; `admins/{uid}` read-only for clients; admin access requires `admins/{uid}` doc or verified email `hamzahsuliman925@gmail.com`. Zero hardcoded secrets, zero XSS sinks, exact-origin CORS (`https://localhost`, `capacitor://localhost`, `https://azubiway.ai.studio`), strict `refnr` regex guard on `/api/jobs/ba-details`. |
| **Third-Party Data Honesty** | `src/pages/OpportunitiesPage.tsx`, `server.ts` | Real vacancies from Bundesagentur für Arbeit v6 are clearly separated from explicitly labeled `Beispieldaten (keine echte Stelle)` demo examples. Every real listing preserves its source attribution and exact link (`jobdetail/{refnr}` or employer URL). |
| **Accessibility Basics (BFSG / WCAG)** | `src/App.tsx`, `src/index.css` | Added keyboard-accessible skip-to-main-content link, `id="main-content"`, proper `lang`/`dir` switching (`de` LTR / `ar` RTL), semantic headings, focus rings, reduced-motion support, and high-contrast light/dark themes. |
| **Android Signing Safety** | `.github/workflows/android-release.yml`, `.gitignore`, `android/app/build.gradle` | Workflow now **fails loudly** if permanent signing secrets are missing rather than silently outputting an unsigned release. No temporary keystore or password is stored or reused. |

---

## B. Requirements Needing Information or Action from Hamzah Suliman

1. **Publish the latest web backend update**: Click **Publish** in AI Studio so `https://azubiway.ai.studio` serves the updated Android CORS origin (`Access-Control-Allow-Origin: https://localhost`). Currently the live site returns HTTP 200 *without* that CORS header.
2. **Complete Impressum & Datenschutz personal fields** (never invent these):
   - Your real **summonable postal address in Germany** (*ladungsfähige Anschrift* — P.O. boxes generally do not suffice under § 5 DDG).
   - An **active direct contact email address** (and telephone number or equivalent fast electronic contact method per § 5 Abs. 1 Nr. 2 DDG).
3. **Connect GitHub & run the cloud Android build**:
   - Use the **GitHub** button in AI Studio to push this project to your own GitHub repository.
   - Generate a **permanent** upload keystore locally (`keytool -genkey -v -keystore azubiway-release.jks ...`) — do **not** reuse any temporary container key — and store it safely offline.
   - Add `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, and `KEY_PASSWORD` to GitHub → **Settings → Secrets and variables → Actions**.
   - Run **Actions → Build AzubiWay Android Release (APK & AAB)** to generate real downloadable signed `.apk` and `.aab` artifacts.
4. **Firebase Console setup**:
   - Register Android app `ai.azubiway.app` in Firebase Console, add your permanent keystore's **SHA-1 / SHA-256** (and later Play App Signing fingerprints), and place `google-services.json` into `android/app/`.
   - Accept / archive Google's **Data Processing Addendum (DPA / AVV)** inside Google Cloud / Firebase Console for DSGVO Art. 28.
   - Review whether you want to enable Email/Password login in addition to Google Sign-In.
5. **Google Play Console submission**:
   - Register/verify your personal Google Play Developer account, upload the signed `.aab`, add **2–4 real phone screenshots**, set Privacy Policy URL to `https://azubiway.ai.studio/#datenschutz`, complete the Data Safety form (using `google-play/STORE_LISTING.md`), and complete the IARC content rating questionnaire.
6. **Optional hardening (recommended for Germany)**:
   - Self-host the Google Fonts (`Plus Jakarta Sans`, `DM Sans`, `Cairo`, `IBM Plex Sans Arabic`, `JetBrains Mono`) so visitors' IP addresses are not sent to `fonts.googleapis.com` / `fonts.gstatic.com`.
   - Consider adding a full "Download my data" JSON export button in `DashboardPage` to streamline Art. 20 DSGVO requests.
   - Verify whether local chat history (`azubiway_ai_chat_v1` in `localStorage`) should have an automatic expiry or explicit notice (a clear button already exists).

---

## C. Requirements Requiring Review by a Qualified German Lawyer or Privacy Professional

1. **§ 5 DDG & Business / Tax Classification**: Confirm whether operating an ongoing public platform with user accounts and AI features triggers *Gewerbeanmeldung* or whether it remains purely non-commercial/private; confirm exact § 18 Abs. 2 MStV applicability for the Berufsbilder guides.
2. **DSGVO Art. 28 & International Transfers (Art. 44–49)**: Formal review of **Google Firebase** and **Google Gemini API** data processing terms, server regions, EU-US Data Privacy Framework certification, and Standard Contractual Clauses (SCCs) — especially when users enter full CVs, phone numbers, education history, and cover letters.
3. **Gemini API Terms & Training Policy**: Confirm under your exact Google AI / Cloud API tier (free vs. paid) whether prompt data may ever be used for human review or model improvement. *(If free-tier API terms permit logging/review, consider informing users explicitly or upgrading to paid DPA-covered terms with Hamzah's explicit approval.)*
4. **Bundesagentur für Arbeit API Terms of Use**: Verify legal permission to proxy and display `rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs` data commercially/publicly at scale (currently a public undocumented REST endpoint used by the official web app, not a formal signed partner contract). Request official API partnership / *Kooperationsvertrag* if required for high traffic.
5. **EU AI Act Classification**: Verify risk classification of a free Ausbildung application/career assistant (likely limited-risk transparency obligations under Art. 50 — not high-risk recruiting/selection software since AzubiWay helps applicants, not employers ranking candidates — confirm with counsel).
6. **BFSG (Barrierefreiheitsstärkungsgesetz, effective 28 June 2025)**: Confirm whether AzubiWay qualifies for the micro-enterprise exemption (*Kleinstunternehmen*) or non-commercial service scope, and run a formal screen-reader / WCAG 2.1 AA audit if BFSG applies.
7. **Google Fonts IP Transfer**: Evaluate risk under German case law (e.g., *LG München I*, 20 Jan 2022) and decide on self-hosting fonts before public launch.
8. **Impressum Address & Privacy Exposure**: Discuss legally compliant alternatives (e.g., authorized business address / *Impressumsservice*) if you do not wish to publish your private home address.
9. **Deletion Completeness (`deleteAccountAndData`)**: Currently deletes up to 100 `applications` and 100 `documents` per user before deleting profile and Auth account — counsel/tech should confirm retention of `contentReviews` (reports) and pagination if a user ever exceeds 100 records.

---

## Unresolved Legal Risks Summary
- **High**: Missing real postal address & email in `Impressum` / `Datenschutzerklärung`; unverified free-tier Gemini API DPA/training terms when users paste CVs; external IP transfer via `fonts.googleapis.com`.
- **Medium**: Undocumented public Bundesagentur für Arbeit REST endpoint terms for high-traffic production; `deleteAccountAndData` caps batch cleanup at 100 records per collection; BFSG formal accessibility audit not yet performed.
- **Low / Mitigated**: Zero tracking/ad cookies (TDDDG friendly), strict owner-scoped Firestore rules, server-side-only `GEMINI_API_KEY`, explicit AI disclosure banner, clear demo-vs-real job labeling.
