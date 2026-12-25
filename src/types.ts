export type Language = 'de' | 'ar';
export type Theme = 'light' | 'dark';

export type PageId =
  | 'home'
  | 'opportunities'
  | 'guides'
  | 'assistant'
  | 'dashboard'
  | 'admin'
  | 'impressum'
  | 'datenschutz';

export type DataOrigin = 'official_api' | 'admin_verified' | 'demo_example' | 'manual';
export type OpportunityStatus = 'draft' | 'published' | 'archived';
export type ApplicationStatus =
  | 'saved'
  | 'preparing'
  | 'applied'
  | 'interview'
  | 'offer'
  | 'rejected';

export type DocumentType = 'anschreiben' | 'lebenslauf' | 'email' | 'interview' | 'translation';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  preferredLanguage: Language;
  targetState?: string;
  targetOccupation?: string;
  germanLevel?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'native' | '';
  city?: string;
  phone?: string;
  bio?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Company {
  id: string;
  name: string;
  sector: string;
  city: string;
  state: string;
  website?: string;
  descriptionDe?: string;
  descriptionAr?: string;
  verified: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Opportunity {
  id: string;
  titleDe: string;
  titleAr?: string;
  occupation: string;
  sector?: string;
  companyName: string;
  companyId?: string;
  city: string;
  postalCode?: string;
  state: string;
  distanceKm?: number;
  startDate?: string;
  publishedDate?: string;
  referenceNumber?: string;
  workingTime?: string;
  duration?: string;
  salaryYear1?: number;
  salaryYear2?: number;
  salaryYear3?: number;
  germanLevel?: 'A2' | 'B1' | 'B2' | 'C1' | 'any';
  schoolRequirement?: string;
  descriptionDe?: string;
  descriptionAr?: string;
  requirementsDe?: string;
  requirementsAr?: string;
  sourceName?: string;
  sourceUrl?: string;
  dataOrigin: 'official_api' | 'admin_verified' | 'demo_example';
  status: OpportunityStatus;
  createdBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ApplicationRecord {
  id: string;
  ownerId: string;
  opportunityId?: string;
  opportunityTitle: string;
  companyName: string;
  city?: string;
  state?: string;
  sourceUrl?: string;
  sourceName?: string;
  dataOrigin: DataOrigin;
  status: ApplicationStatus;
  isFavorite: boolean;
  appliedDate?: string;
  reminderDate?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedDocument {
  id: string;
  ownerId: string;
  type: DocumentType;
  title: string;
  contentDe: string;
  contentAr?: string;
  metadata?: Record<string, string>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContentReview {
  id: string;
  reporterId: string;
  targetType: 'opportunity' | 'company' | 'guide' | 'feedback';
  targetId?: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved' | 'dismissed';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProfessionGuide {
  id: string;
  slug: string;
  titleDe: string;
  titleAr: string;
  sectorDe: string;
  sectorAr: string;
  durationDe: string;
  durationAr: string;
  salaryRange: [number, number, number];
  germanLevel: string;
  schoolDe: string;
  schoolAr: string;
  summaryDe: string;
  summaryAr: string;
  tasksDe: string[];
  tasksAr: string[];
  careerDe: string;
  careerAr: string;
  chamberDe: 'IHK' | 'HWK' | 'Staatlich';
}
