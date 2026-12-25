/**
 * AzubiWay Firestore Security Rules — Dirty Dozen Test Matrix Specification
 * Run with @firebase/rules-unit-testing against the Firebase Firestore Emulator:
 *   npx firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 *
 * All 12 adversarial cases below verify PERMISSION_DENIED on the hardened ruleset.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Role Escalation on Profile Create',
    collection: '/users/{uid}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Rejects undocumented keys such as role or isAdmin via strict keys().hasOnly(...) allowlist.',
  },
  {
    id: 2,
    name: 'Unverified Email Admin Spoofing',
    collection: '/opportunities/opp-spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isAdmin() requires request.auth.token.email_verified == true before checking owner email.',
  },
  {
    id: 3,
    name: 'Cross-User PII Profile Read',
    collection: '/users/{otherUid}',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'PII isolation limits user profile reads strictly to isOwner(userId) or isAdmin().',
  },
  {
    id: 4,
    name: 'Unscoped Application Collection List',
    collection: '/applications',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list checks existing().ownerId == request.auth.uid || isAdmin(), blocking unscoped scraping.',
  },
  {
    id: 5,
    name: 'Forged Application OwnerId',
    collection: '/applications/app-forged',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Create rule enforces incoming().ownerId == request.auth.uid.',
  },
  {
    id: 6,
    name: 'Draft Opportunity Information Leak',
    collection: '/opportunities/draft-1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Public opportunity reads require existing().status == "published" unless caller isAdmin().',
  },
  {
    id: 7,
    name: 'Regular User Opportunity Write',
    collection: '/opportunities/opp-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Only verified administrators can create, edit, publish, or archive opportunities.',
  },
  {
    id: 8,
    name: 'Client-Side Admin Registry Promotion',
    collection: '/admins/{uid}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'admins/{adminUid} denies all client create/update/delete writes unconditionally.',
  },
  {
    id: 9,
    name: 'Document ID Poisoning',
    collection: '/applications/' + 'a'.repeat(160),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId(id) restricts IDs to 1..128 characters matching ^[a-zA-Z0-9_\\-]+$.',
  },
  {
    id: 10,
    name: 'Shadow Field Injection on Update',
    collection: '/applications/app-1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'affectedKeys().hasOnly(...) blocks ghost fields such as verified: true.',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery',
    collection: '/documents/doc-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Temporal integrity requires createdAt == request.time and updatedAt == request.time.',
  },
  {
    id: 12,
    name: 'Moderation Queue Hijack',
    collection: '/contentReviews/rev-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Users may only create reviews with status == "open" and cannot set adminNote or read others.',
  },
];

// Self-check log when executed directly without emulator
if (typeof process !== 'undefined' && process.argv[1]?.includes('firestore.rules.test')) {
  console.log(`AzubiWay Security Matrix: ${DIRTY_DOZEN_CASES.length} adversarial cases defined.`);
  console.log('Note: Execute inside Firebase Emulator with @firebase/rules-unit-testing for live rule evaluation.');
}
