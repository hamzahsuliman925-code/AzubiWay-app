# AzubiWay Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Owner Isolation**: `users/{userId}`, `applications/{applicationId}`, and `documents/{documentId}` are readable and writable exclusively by their owner (`request.auth.uid`) or a verified administrator (`isAdmin()`).
2. **No Self-Assigned Privileges**: Users cannot set `role`, `isAdmin`, or any undocumented key on `users/{userId}`, and client SDKs cannot write to `admins/{adminUid}`.
3. **Admin Verification**: Administrator status requires either an existing record in `admins/{request.auth.uid}` or the owner email (`hamzahsuliman925@gmail.com`) with `request.auth.token.email_verified == true`.
4. **Published-Only Public Reads**: Unauthenticated users and regular users can only read `opportunities` where `status == 'published'`. Drafts and archived listings are restricted to `isAdmin()`.
5. **Immutable Ownership & Timestamps**: `ownerId`, `uid`, `createdBy`, `reporterId`, and `createdAt` cannot change after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Strict Schema & Bounds**: Every write validates required/allowed keys (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update), data types, enum values, and explicit string lengths.
7. **List Query Enforcement**: Every `allow list` on private collections explicitly checks `resource.data.ownerId == request.auth.uid` (or `isAdmin()`), never delegating filtering to client queries.
8. **Moderation Integrity**: Users may submit `contentReviews` only with `status == 'open'` and `reporterId == request.auth.uid`, and cannot read or resolve other users' reports.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Role Escalation**: User creates `/users/{uid}` with `{ isAdmin: true, role: 'admin' }`. -> MUST DENY.
2. **Email Spoof Admin**: Unverified token (`email_verified: false`) with `email: 'hamzahsuliman925@gmail.com'` attempts `create` on `/opportunities/x`. -> MUST DENY.
3. **Cross-User Profile Read**: User A reads `/users/{userB}`. -> MUST DENY.
4. **Cross-User Application List**: User A lists `/applications` without owner filter matching `request.auth.uid`. -> MUST DENY.
5. **Forged Application Owner**: User A creates `/applications/app1` with `ownerId: userB`. -> MUST DENY.
6. **Draft Opportunity Leak**: Unauthenticated user reads `/opportunities/draft1` where `status == 'draft'`. -> MUST DENY.
7. **Unauthorized Opportunity Write**: Regular user creates or updates `/opportunities/opp1`. -> MUST DENY.
8. **Client Admin Grant Write**: Regular user writes `/admins/{uid}` to promote themselves. -> MUST DENY.
9. **ID Poisoning**: Creating `/applications/` with a 200-char ID or invalid characters (`../bad$id`). -> MUST DENY.
10. **Shadow Field Update**: User updates `/applications/app1` injecting `verified: true` ghost key. -> MUST DENY.
11. **Timestamp Forgery**: Creating `/documents/doc1` with a client-supplied past `createdAt` instead of `request.time`. -> MUST DENY.
12. **Moderation Hijack**: User creates `/contentReviews/r1` with `status: 'resolved'` or reads another user's review. -> MUST DENY.

## 3. Test Runner
See `/firestore.rules.test.ts` for automated verification cases covering all 12 payloads.
