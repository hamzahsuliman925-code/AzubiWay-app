# AzubiWay — Final Owner Checklist (Hamzah Suliman)

Everything possible inside the development environment has been built, configured, and deployed to the connected Firebase database. Only the external legal and optional account actions below require the founder directly:

1. **Complete Impressum & Datenschutzerklärung (Legal Requirement in Germany)**
   - Replace every bracketed placeholder (`[...]`) in `src/pages/LegalPage.tsx` with your real legal postal address, official contact email, and telephone/contact method.
   - Have both pages reviewed by a qualified German legal advisor before public commercial launch.

2. **Optional: Enable Email/Password Login in Firebase Console**
   - Google Sign-In is already active and ready.
   - If you also want classic email/password registration, email verification links, and password recovery emails, enable **Email/Password** inside Firebase Console → Authentication → Sign-in method (`animated-passkey-ptpdm`).

3. **Review Live Bundesagentur für Arbeit API Access in Production**
   - AzubiWay includes a real proxy at `/api/jobs/ba-search` querying `rest.arbeitsagentur.de`. In some cloud hosting environments, outbound requests may be restricted or require checking their terms of use. When reachable, official vacancies load automatically; when unreachable, the platform honestly warns visitors and links directly to `arbeitsagentur.de`.

4. **Publish Verified Opportunities via Admin Panel**
   - Sign in with your verified owner account (`hamzahsuliman925@gmail.com`) to open the **Admin** tab, create/verify real partner companies and opportunities, and moderate user reports.
   - Please review and audit `firestore.rules` before sharing the app with a large public audience.

5. **Optional Custom Domain**
   - If you want a custom domain (e.g. `azubiway.de`), publish the app and attach your domain DNS records from your registrar (no paid domains or services were purchased automatically).
