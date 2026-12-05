export type UserRole = 'athlete' | 'coach' | 'academy' | 'facility_owner' | 'admin';

export type SportType = 'Football' | 'Athletics';
export type FacilitySportType = 'Football' | 'Athletics' | 'Both';

export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'sample_demo';
export type DataTypeTag = 'LIVE' | 'DEMO';

export interface DemoModeSettings {
  demoModeEnabled: boolean;
  seededCount: number;
  updatedBy?: string;
  updatedAt?: unknown;
}

export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Competitive' | 'State/National';
export type SkillLevel = 'Developing' | 'Club Level' | 'District Level' | 'Elite';

export type PreferredTiming =
  | 'Early Morning (5:30–8:00 AM)'
  | 'Morning (8:00–11:00 AM)'
  | 'Evening (4:30–7:00 PM)'
  | 'Late Evening (7:00–9:00 PM)'
  | 'Weekends Only';

export const SPORTS: SportType[] = ['Football', 'Athletics'];

export const AHMEDABAD_AREAS = [
  'Navrangpura',
  'Satellite',
  'Bopal',
  'SG Highway',
  'Thaltej',
  'Prahlad Nagar',
  'Vastrapur',
  'Maninagar',
  'Chandkheda',
  'Sabarmati',
  'Gota',
  'Nikol',
  'Paldi',
  'Memnagar',
] as const;

export const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Beginner',
  'Intermediate',
  'Competitive',
  'State/National',
];

export const SKILL_LEVELS: SkillLevel[] = [
  'Developing',
  'Club Level',
  'District Level',
  'Elite',
];

export const TIMING_SLOTS: PreferredTiming[] = [
  'Early Morning (5:30–8:00 AM)',
  'Morning (8:00–11:00 AM)',
  'Evening (4:30–7:00 PM)',
  'Late Evening (7:00–9:00 PM)',
  'Weekends Only',
];

export const OPPORTUNITY_CATEGORIES = [
  'Tournament',
  'Trial',
  'Competition',
  'Camp',
  'Scholarship',
  'Talent Identification',
] as const;

export type OpportunityCategory = (typeof OPPORTUNITY_CATEGORIES)[number];

export const AGE_GROUPS = [
  'U-12',
  'U-14',
  'U-16',
  'U-18',
  'U-21',
  'Senior / Open',
] as const;

export type AgeGroup = (typeof AGE_GROUPS)[number];

export const COACHING_CATEGORIES = [
  'Grassroots Academy',
  'Technical & Tactical',
  'Sprint & Track Conditioning',
  '1-on-1 Personal Coaching',
  'Goalkeeper / Position Specific',
] as const;

export type CoachingCategory = (typeof COACHING_CATEGORIES)[number];

export const FACILITY_TYPES = [
  'Football Ground',
  'Football Turf',
  'Athletics Track',
  'Running Track',
  'Athletics Training Centre',
] as const;

export type FacilityType = (typeof FACILITY_TYPES)[number];

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  accountStatus: 'active' | 'suspended';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AthleteProfile {
  id?: string;
  userId: string;
  fullName: string;
  age: number;
  city: 'Ahmedabad';
  area: string;
  preferredSport: SportType;
  experienceLevel: ExperienceLevel;
  skillLevel: SkillLevel;
  trainingGoals: string;
  monthlyBudget: number;
  preferredTimings: PreferredTiming;
  previousAchievements?: string;
  photoUrl?: string;
  performanceVideoUrl?: string;
  isUnder18: boolean;
  parentalConsent: boolean;
  guardianName?: string;
  guardianContact?: string;
  privacyMode: 'coaches_academies' | 'private';
  profileCompletion: number;
  isDemo?: boolean;
  dataType?: DataTypeTag;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SharedAthleteProfile {
  userId: string;
  fullName: string;
  age: number;
  city: 'Ahmedabad';
  area: string;
  preferredSport: SportType;
  experienceLevel: ExperienceLevel;
  skillLevel: SkillLevel;
  trainingGoals: string;
  preferredTimings: PreferredTiming;
  previousAchievements?: string;
  photoUrl?: string;
  performanceVideoUrl?: string;
  isUnder18: boolean;
  sharedWithCoaches: true;
  profileCompletion: number;
  isDemo?: boolean;
  dataType?: DataTypeTag;
  updatedAt?: unknown;
}

export interface CoachOrAcademy {
  id: string;
  ownerId: string;
  listingType: 'coach' | 'academy';
  name: string;
  sport: SportType;
  city: 'Ahmedabad';
  area: string;
  address?: string;
  experienceYears: number;
  experienceLevelsServed?: string[];
  ageGroups?: string[];
  coachingCategory?: string;
  specialisations?: string[];
  skillLevelsServed: string[];
  qualifications: string;
  headCoachName?: string;
  coachCount?: number;
  facilitiesAvailable?: string[];
  sessionFormat?: string;
  languagesSpoken?: string[];
  websiteUrl?: string;
  programmes: string[];
  monthlyFee: number;
  timings: string[];
  contactPhone: string;
  contactEmail: string;
  photoUrl?: string;
  description: string;
  verificationStatus: VerificationStatus;
  subscriptionTier: 'free' | 'coach_pro' | 'academy_featured' | 'brand_partner';
  isFeatured: boolean;
  isSampleDemo: boolean;
  isDemo?: boolean;
  dataType?: DataTypeTag;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Facility {
  id: string;
  ownerId: string;
  name: string;
  sport: FacilitySportType;
  facilityType: FacilityType;
  city: 'Ahmedabad';
  area: string;
  address: string;
  amenities: string[];
  pricingLabel: string;
  priceAmount: number;
  timings: string;
  contactInfo: string;
  photoUrl?: string;
  description: string;
  verificationStatus: VerificationStatus;
  isSampleDemo: boolean;
  isDemo?: boolean;
  dataType?: DataTypeTag;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Opportunity {
  id: string;
  createdBy: string;
  eventName: string;
  sport: SportType;
  category: OpportunityCategory;
  organiser: string;
  city: 'Ahmedabad';
  area: string;
  venue: string;
  eventDate: string;
  registrationDeadline: string;
  eligibility: string;
  fees: string;
  feeAmount: number;
  applicationInstructions: string;
  verificationStatus: VerificationStatus;
  isSampleDemo: boolean;
  isDemo?: boolean;
  dataType?: DataTypeTag;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Application {
  id: string;
  athleteId: string;
  athleteName: string;
  opportunityId: string;
  opportunityTitle: string;
  sport: SportType;
  organiser: string;
  status: 'saved' | 'applied' | 'shortlisted' | 'accepted' | 'withdrawn';
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Enquiry {
  id: string;
  athleteId: string;
  athleteName: string;
  athleteArea: string;
  athleteSport: SportType;
  targetId: string;
  targetOwnerId: string;
  targetName: string;
  targetType: 'coach_academy' | 'facility';
  message: string;
  preferredTiming: string;
  status: 'pending' | 'responded' | 'archived';
  coachReply?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Report {
  id: string;
  reporterId: string;
  targetId: string;
  targetCollection: 'coachesAndAcademies' | 'facilities' | 'opportunities';
  targetName: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubscriptionIntent {
  id: string;
  ownerId: string;
  listingId: string;
  planId: 'free' | 'coach_pro' | 'academy_featured' | 'brand_partner';
  billingStatus: 'inactive_preview' | 'waitlist' | 'pending_gateway';
  monthlyPriceInr: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AIRecommendedItem {
  id: string;
  matchPercentage: number;
  reasons: string[];
}

export interface AIRecommendationResponse {
  summary: string;
  insufficientDataNote: string;
  recommendedCoaches: AIRecommendedItem[];
  recommendedFacilities: AIRecommendedItem[];
  recommendedOpportunities: AIRecommendedItem[];
}

export type AppRoute =
  | 'home'
  | 'coaching'
  | 'facilities'
  | 'opportunities'
  | 'athletes'
  | 'athlete-dashboard'
  | 'register-partner'
  | 'demo-data'
  | 'find-for-me'
  | 'analytics'
  | 'ai-match'
  | 'about'
  | 'faq'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'auth'
  | 'dashboard'
  | 'admin';
