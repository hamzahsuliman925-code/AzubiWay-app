# AzubiWay Database Documentation (Cloud Firestore)

- **Project ID**: `animated-passkey-ptpdm`
- **Database ID**: `ai-studio-f04ac80c-d8db-427e-8e3c-93b78c3f8d03`
- **Blueprint**: `/firebase-blueprint.json`
- **Security Rules**: `/firestore.rules` (deployed and ESLint-verified)

## Collections & Access Control

| Collection | Purpose | Read Access | Write Access |
| :--- | :--- | :--- | :--- |
| `users/{userId}` | Private profile, preferences, contact fields | Owner or verified Admin (`list` Admin only) | Owner (create/update/delete, no role fields) or Admin |
| `admins/{adminUid}` | Trusted administrator grant records | Self or verified Admin | **Denied from client SDKs** |
| `companies/{companyId}` | Training company profiles | Public | Verified Admin only |
| `opportunities/{opportunityId}` | Ausbildung listings with explicit `dataOrigin` (`official_api` \| `admin_verified` \| `demo_example`) | Public when `status == 'published'`, all for Admin | Verified Admin only |
| `applications/{applicationId}` | Saved opportunities, favorites, status tracker, notes, reminders | Owner (`ownerId == auth.uid`) or Admin | Owner or Admin |
| `documents/{documentId}` | Saved Anschreiben, CVs, emails, interview prep | Owner (`ownerId == auth.uid`) or Admin | Owner or Admin |
| `contentReviews/{reviewId}` | Moderation reports and user feedback | Verified Admin only | Authenticated verified users (`status == 'open'` only); Admin updates/deletes |

## Admin Verification Rule

Admin access is checked server-side in `firestore.rules`:
- Either a server-managed document exists at `admins/{request.auth.uid}`, OR
- `request.auth.token.email_verified == true && request.auth.token.email == 'hamzahsuliman925@gmail.com'`.

Users can never self-assign `role` or `isAdmin` on their own profile document.

## Free-Tier Quota Notes

- All queries in the UI are bounded with `limit(...)`.
- Application notes and reminder edits save `onBlur` (no per-keystroke writes).
- No large binary files or base64 blobs are stored inside Firestore documents.
