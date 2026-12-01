import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DEMO_COACHES_AND_ACADEMIES,
  DEMO_FACILITIES,
  DEMO_OPPORTUNITIES,
} from '../data/demoCatalog';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  Application,
  AthleteProfile,
  CoachOrAcademy,
  Enquiry,
  Facility,
  Opportunity,
  Report,
  SubscriptionIntent,
  UserAccount,
  UserRole,
  VerificationStatus,
} from '../types/sportbridge';

function clip(val: string | undefined, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function clipList(arr: string[] | undefined, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((s) => s.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function calculateAthleteProfileCompletion(p: Partial<AthleteProfile>): number {
  const checks = [
    Boolean(p.fullName && p.fullName.trim().length >= 2),
    typeof p.age === 'number' && p.age >= 6,
    Boolean(p.area),
    Boolean(p.preferredSport),
    Boolean(p.experienceLevel),
    Boolean(p.skillLevel),
    Boolean(p.trainingGoals && p.trainingGoals.trim().length >= 3),
    typeof p.monthlyBudget === 'number' && p.monthlyBudget >= 0,
    Boolean(p.preferredTimings),
    Boolean(p.previousAchievements && p.previousAchievements.trim().length > 0),
    Boolean(p.photoUrl && p.photoUrl.trim().length > 0),
    !p.isUnder18 || (Boolean(p.parentalConsent) && Boolean(p.guardianName) && Boolean(p.guardianContact)),
  ];
  const score = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  return Math.min(100, Math.max(0, score));
}

// ---------------------------------------------------------------------------
// Users & Admins
// ---------------------------------------------------------------------------
export async function getUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserAccount) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createOrEnsureUserAccount(params: {
  uid: string;
  email: string;
  displayName: string;
  requestedRole: UserRole;
  isAdminEmail: boolean;
}): Promise<UserAccount> {
  const existing = await getUserAccount(params.uid);
  if (existing) return existing;

  const assignedRole: UserRole = params.isAdminEmail
    ? 'admin'
    : params.requestedRole === 'admin'
      ? 'athlete'
      : params.requestedRole;

  const payload = {
    uid: params.uid,
    email: clip(params.email, 200),
    displayName: clip(params.displayName || 'SportBridge User', 120),
    role: assignedRole,
    accountStatus: 'active' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const path = `users/${params.uid}`;
  try {
    await setDoc(doc(db, 'users', params.uid), payload);
    return {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function checkIsAdminRecord(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function listAllUsersAdmin(): Promise<UserAccount[]> {
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => d.data() as UserAccount);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateUserStatusAdmin(
  uid: string,
  accountStatus: 'active' | 'suspended',
  role?: UserRole
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const updates: Record<string, unknown> = {
      accountStatus,
      updatedAt: serverTimestamp(),
    };
    if (role) updates.role = role;
    await updateDoc(doc(db, 'users', uid), updates);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Athlete Profiles
// ---------------------------------------------------------------------------
export async function getAthleteProfile(uid: string): Promise<AthleteProfile | null> {
  const path = `athleteProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'athleteProfiles', uid));
    return snap.exists() ? (snap.data() as AthleteProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveAthleteProfile(
  uid: string,
  input: Omit<AthleteProfile, 'userId' | 'profileCompletion' | 'createdAt' | 'updatedAt'>
): Promise<AthleteProfile> {
  const path = `athleteProfiles/${uid}`;
  const isUnder18 = input.age < 18;
  const completion = calculateAthleteProfileCompletion({ ...input, isUnder18 });

  const existing = await getAthleteProfile(uid);

  const baseData: Record<string, unknown> = {
    userId: uid,
    fullName: clip(input.fullName, 120),
    age: Math.min(75, Math.max(6, Math.round(input.age))),
    city: 'Ahmedabad',
    area: clip(input.area, 80),
    preferredSport: input.preferredSport,
    experienceLevel: input.experienceLevel,
    skillLevel: input.skillLevel,
    trainingGoals: clip(input.trainingGoals, 600),
    monthlyBudget: Math.min(100000, Math.max(0, Math.round(input.monthlyBudget))),
    preferredTimings: input.preferredTimings,
    isUnder18,
    parentalConsent: isUnder18 ? Boolean(input.parentalConsent) : true,
    privacyMode: input.privacyMode,
    profileCompletion: completion,
    updatedAt: serverTimestamp(),
  };

  if (input.previousAchievements?.trim()) {
    baseData.previousAchievements = clip(input.previousAchievements, 800);
  }
  if (input.photoUrl?.trim()) {
    baseData.photoUrl = clip(input.photoUrl, 500);
  }
  if (input.performanceVideoUrl?.trim()) {
    baseData.performanceVideoUrl = clip(input.performanceVideoUrl, 500);
  }
  if (input.guardianName?.trim()) {
    baseData.guardianName = clip(input.guardianName, 120);
  }
  if (input.guardianContact?.trim()) {
    baseData.guardianContact = clip(input.guardianContact, 80);
  }

  try {
    if (existing) {
      await updateDoc(doc(db, 'athleteProfiles', uid), baseData);
    } else {
      await setDoc(doc(db, 'athleteProfiles', uid), {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
    return {
      ...input,
      userId: uid,
      city: 'Ahmedabad',
      isUnder18,
      parentalConsent: isUnder18 ? Boolean(input.parentalConsent) : true,
      profileCompletion: completion,
    };
  } catch (err) {
    handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function listAllAthleteProfilesAdmin(): Promise<AthleteProfile[]> {
  const path = 'athleteProfiles';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => d.data() as AthleteProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// Public & Role-Scoped Catalog Subscriptions (Coaches/Academies, Facilities, Opportunities)
// ---------------------------------------------------------------------------
export function subscribePublicCoachesAndAcademies(
  onData: (items: CoachOrAcademy[]) => void
): Unsubscribe {
  const path = 'coachesAndAcademies';
  const q = query(
    collection(db, path),
    where('verificationStatus', 'in', ['verified', 'sample_demo'])
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as CoachOrAcademy), id: d.id }));
      onData(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeOwnerCoachesAndAcademies(
  ownerId: string,
  onData: (items: CoachOrAcademy[]) => void
): Unsubscribe {
  const path = 'coachesAndAcademies';
  const q = query(collection(db, path), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as CoachOrAcademy), id: d.id }));
      onData(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function createCoachOrAcademy(
  ownerId: string,
  input: Omit<
    CoachOrAcademy,
    'id' | 'ownerId' | 'city' | 'verificationStatus' | 'subscriptionTier' | 'isFeatured' | 'isSampleDemo' | 'createdAt' | 'updatedAt'
  >
): Promise<string> {
  const id = makeDocId(input.listingType === 'coach' ? 'coach' : 'academy');
  const path = `coachesAndAcademies/${id}`;
  const payload: Record<string, unknown> = {
    ownerId,
    listingType: input.listingType,
    name: clip(input.name, 140),
    sport: input.sport,
    city: 'Ahmedabad',
    area: clip(input.area, 80),
    experienceYears: Math.min(60, Math.max(0, Math.round(input.experienceYears))),
    skillLevelsServed: clipList(input.skillLevelsServed, 6, 40),
    qualifications: clip(input.qualifications, 400),
    programmes: clipList(input.programmes, 10, 100),
    monthlyFee: Math.min(100000, Math.max(0, Math.round(input.monthlyFee))),
    timings: clipList(input.timings, 10, 60),
    contactPhone: clip(input.contactPhone, 40),
    contactEmail: clip(input.contactEmail, 160),
    description: clip(input.description, 1000),
    verificationStatus: 'pending',
    subscriptionTier: 'free',
    isFeatured: false,
    isSampleDemo: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.address?.trim()) payload.address = clip(input.address, 240);
  if (input.photoUrl?.trim()) payload.photoUrl = clip(input.photoUrl, 500);

  try {
    await setDoc(doc(db, 'coachesAndAcademies', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCoachOrAcademyOwner(
  id: string,
  input: Partial<CoachOrAcademy>
): Promise<void> {
  const path = `coachesAndAcademies/${id}`;
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (input.listingType) updates.listingType = input.listingType;
  if (input.name) updates.name = clip(input.name, 140);
  if (input.sport) updates.sport = input.sport;
  if (input.area) updates.area = clip(input.area, 80);
  if (input.address !== undefined) updates.address = clip(input.address, 240);
  if (typeof input.experienceYears === 'number') {
    updates.experienceYears = Math.min(60, Math.max(0, Math.round(input.experienceYears)));
  }
  if (input.skillLevelsServed) updates.skillLevelsServed = clipList(input.skillLevelsServed, 6, 40);
  if (input.qualifications) updates.qualifications = clip(input.qualifications, 400);
  if (input.programmes) updates.programmes = clipList(input.programmes, 10, 100);
  if (typeof input.monthlyFee === 'number') {
    updates.monthlyFee = Math.min(100000, Math.max(0, Math.round(input.monthlyFee)));
  }
  if (input.timings) updates.timings = clipList(input.timings, 10, 60);
  if (input.contactPhone) updates.contactPhone = clip(input.contactPhone, 40);
  if (input.contactEmail) updates.contactEmail = clip(input.contactEmail, 160);
  if (input.photoUrl !== undefined) updates.photoUrl = clip(input.photoUrl, 500);
  if (input.description) updates.description = clip(input.description, 1000);

  try {
    await updateDoc(doc(db, 'coachesAndAcademies', id), updates);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function listAllCoachesAdmin(): Promise<CoachOrAcademy[]> {
  const path = 'coachesAndAcademies';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => ({ ...(d.data() as CoachOrAcademy), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function moderateCoachOrAcademyAdmin(
  id: string,
  updates: { verificationStatus?: VerificationStatus; isFeatured?: boolean }
): Promise<void> {
  const path = `coachesAndAcademies/${id}`;
  try {
    await updateDoc(doc(db, 'coachesAndAcademies', id), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Facilities
// ---------------------------------------------------------------------------
export function subscribePublicFacilities(onData: (items: Facility[]) => void): Unsubscribe {
  const path = 'facilities';
  const q = query(
    collection(db, path),
    where('verificationStatus', 'in', ['verified', 'sample_demo'])
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as Facility), id: d.id }));
      onData(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeOwnerFacilities(
  ownerId: string,
  onData: (items: Facility[]) => void
): Unsubscribe {
  const path = 'facilities';
  const q = query(collection(db, path), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as Facility), id: d.id }));
      onData(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function createFacility(
  ownerId: string,
  input: Omit<Facility, 'id' | 'ownerId' | 'city' | 'verificationStatus' | 'isSampleDemo' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeDocId('fac');
  const path = `facilities/${id}`;
  const payload: Record<string, unknown> = {
    ownerId,
    name: clip(input.name, 140),
    sport: input.sport,
    facilityType: input.facilityType,
    city: 'Ahmedabad',
    area: clip(input.area, 80),
    address: clip(input.address, 240),
    amenities: clipList(input.amenities, 12, 60),
    pricingLabel: clip(input.pricingLabel, 120),
    priceAmount: Math.min(100000, Math.max(0, Math.round(input.priceAmount))),
    timings: clip(input.timings, 120),
    contactInfo: clip(input.contactInfo, 160),
    description: clip(input.description, 800),
    verificationStatus: 'pending',
    isSampleDemo: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.photoUrl?.trim()) payload.photoUrl = clip(input.photoUrl, 500);

  try {
    await setDoc(doc(db, 'facilities', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listAllFacilitiesAdmin(): Promise<Facility[]> {
  const path = 'facilities';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => ({ ...(d.data() as Facility), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function moderateFacilityAdmin(
  id: string,
  verificationStatus: VerificationStatus
): Promise<void> {
  const path = `facilities/${id}`;
  try {
    await updateDoc(doc(db, 'facilities', id), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Opportunities
// ---------------------------------------------------------------------------
export function subscribePublicOpportunities(
  onData: (items: Opportunity[]) => void
): Unsubscribe {
  const path = 'opportunities';
  const q = query(
    collection(db, path),
    where('verificationStatus', 'in', ['verified', 'sample_demo'])
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as Opportunity), id: d.id }));
      onData(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function createOpportunity(
  createdBy: string,
  input: Omit<Opportunity, 'id' | 'createdBy' | 'city' | 'verificationStatus' | 'isSampleDemo' | 'createdAt' | 'updatedAt'>,
  isAdminUser = false
): Promise<string> {
  const id = makeDocId('opp');
  const path = `opportunities/${id}`;
  const payload = {
    createdBy,
    eventName: clip(input.eventName, 160),
    sport: input.sport,
    category: input.category,
    organiser: clip(input.organiser, 140),
    city: 'Ahmedabad' as const,
    area: clip(input.area, 80),
    venue: clip(input.venue, 200),
    eventDate: clip(input.eventDate, 40),
    registrationDeadline: clip(input.registrationDeadline, 40),
    eligibility: clip(input.eligibility, 240),
    fees: clip(input.fees, 80),
    feeAmount: Math.min(100000, Math.max(0, Math.round(input.feeAmount))),
    applicationInstructions: clip(input.applicationInstructions, 800),
    verificationStatus: isAdminUser ? 'verified' : 'pending',
    isSampleDemo: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'opportunities', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listAllOpportunitiesAdmin(): Promise<Opportunity[]> {
  const path = 'opportunities';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => ({ ...(d.data() as Opportunity), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function moderateOpportunityAdmin(
  id: string,
  verificationStatus: VerificationStatus
): Promise<void> {
  const path = `opportunities/${id}`;
  try {
    await updateDoc(doc(db, 'opportunities', id), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Applications (Athlete Saved & Applied Opportunities)
// ---------------------------------------------------------------------------
export function subscribeAthleteApplications(
  athleteId: string,
  onData: (items: Application[]) => void
): Unsubscribe {
  const path = 'applications';
  const q = query(collection(db, path), where('athleteId', '==', athleteId));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as Application), id: d.id }));
      onData(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function upsertApplication(params: {
  athleteId: string;
  athleteName: string;
  opportunity: Opportunity;
  status: 'saved' | 'applied';
  notes?: string;
  existingApp?: Application;
}): Promise<string> {
  if (params.existingApp) {
    const path = `applications/${params.existingApp.id}`;
    try {
      await updateDoc(doc(db, 'applications', params.existingApp.id), {
        status: params.status,
        notes: clip(params.notes, 500),
        updatedAt: serverTimestamp(),
      });
      return params.existingApp.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  const id = makeDocId('app');
  const path = `applications/${id}`;
  const payload: Record<string, unknown> = {
    athleteId: params.athleteId,
    athleteName: clip(params.athleteName || 'Athlete', 120),
    opportunityId: params.opportunity.id,
    opportunityTitle: clip(params.opportunity.eventName, 160),
    sport: params.opportunity.sport,
    organiser: clip(params.opportunity.organiser, 140),
    status: params.status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.notes?.trim()) payload.notes = clip(params.notes, 500);

  try {
    await setDoc(doc(db, 'applications', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function withdrawApplication(applicationId: string): Promise<void> {
  const path = `applications/${applicationId}`;
  try {
    await updateDoc(doc(db, 'applications', applicationId), {
      status: 'withdrawn',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function removeSavedApplication(applicationId: string): Promise<void> {
  const path = `applications/${applicationId}`;
  try {
    await deleteDoc(doc(db, 'applications', applicationId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Enquiries
// ---------------------------------------------------------------------------
export function subscribeAthleteEnquiries(
  athleteId: string,
  onData: (items: Enquiry[]) => void
): Unsubscribe {
  const path = 'enquiries';
  const q = query(collection(db, path), where('athleteId', '==', athleteId));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Enquiry), id: d.id })));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeOwnerEnquiries(
  targetOwnerId: string,
  onData: (items: Enquiry[]) => void
): Unsubscribe {
  const path = 'enquiries';
  const q = query(collection(db, path), where('targetOwnerId', '==', targetOwnerId));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as Enquiry), id: d.id })));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function createEnquiry(params: {
  athleteId: string;
  athleteName: string;
  athleteArea: string;
  athleteSport: 'Football' | 'Athletics';
  targetId: string;
  targetOwnerId: string;
  targetName: string;
  targetType: 'coach_academy' | 'facility';
  message: string;
  preferredTiming: string;
}): Promise<string> {
  const id = makeDocId('enq');
  const path = `enquiries/${id}`;
  const payload = {
    athleteId: params.athleteId,
    athleteName: clip(params.athleteName || 'Athlete', 120),
    athleteArea: clip(params.athleteArea || 'Ahmedabad', 80),
    athleteSport: params.athleteSport,
    targetId: params.targetId,
    targetOwnerId: params.targetOwnerId,
    targetName: clip(params.targetName, 140),
    targetType: params.targetType,
    message: clip(params.message, 600),
    preferredTiming: clip(params.preferredTiming, 80),
    status: 'pending' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'enquiries', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function replyToEnquiry(enquiryId: string, coachReply: string): Promise<void> {
  const path = `enquiries/${enquiryId}`;
  try {
    await updateDoc(doc(db, 'enquiries', enquiryId), {
      status: 'responded',
      coachReply: clip(coachReply, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Reports & Subscriptions
// ---------------------------------------------------------------------------
export async function createListingReport(params: {
  reporterId: string;
  targetId: string;
  targetCollection: 'coachesAndAcademies' | 'facilities' | 'opportunities';
  targetName: string;
  reason: string;
}): Promise<string> {
  const id = makeDocId('rep');
  const path = `reports/${id}`;
  const payload = {
    reporterId: params.reporterId,
    targetId: params.targetId,
    targetCollection: params.targetCollection,
    targetName: clip(params.targetName, 160),
    reason: clip(params.reason, 500),
    status: 'open' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'reports', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listAllReportsAdmin(): Promise<Report[]> {
  const path = 'reports';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => ({ ...(d.data() as Report), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateReportAdmin(
  reportId: string,
  status: 'open' | 'resolved' | 'dismissed',
  adminNotes: string
): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      adminNotes: clip(adminNotes, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveSubscriptionIntent(params: {
  ownerId: string;
  listingId: string;
  planId: SubscriptionIntent['planId'];
  monthlyPriceInr: number;
}): Promise<string> {
  const id = `sub_${params.ownerId}_${params.listingId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  const path = `subscriptions/${id}`;
  try {
    const snap = await getDoc(doc(db, 'subscriptions', id));
    if (snap.exists()) {
      await updateDoc(doc(db, 'subscriptions', id), {
        planId: params.planId,
        billingStatus: params.planId === 'free' ? 'inactive_preview' : 'waitlist',
        monthlyPriceInr: params.monthlyPriceInr,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'subscriptions', id), {
        ownerId: params.ownerId,
        listingId: params.listingId,
        planId: params.planId,
        billingStatus: params.planId === 'free' ? 'inactive_preview' : 'waitlist',
        monthlyPriceInr: params.monthlyPriceInr,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeOwnerSubscriptions(
  ownerId: string,
  onData: (items: SubscriptionIntent[]) => void
): Unsubscribe {
  const path = 'subscriptions';
  const q = query(collection(db, path), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ ...(d.data() as SubscriptionIntent), id: d.id })));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ---------------------------------------------------------------------------
// Admin Demo Seeder (Explicitly labelled sample_demo records)
// ---------------------------------------------------------------------------
export async function seedDemoCatalogToFirestore(): Promise<{
  coachesSeeded: number;
  facilitiesSeeded: number;
  opportunitiesSeeded: number;
}> {
  let coachesSeeded = 0;
  let facilitiesSeeded = 0;
  let opportunitiesSeeded = 0;

  for (const item of DEMO_COACHES_AND_ACADEMIES) {
    const ref = doc(db, 'coachesAndAcademies', item.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const { id: _id, ...rest } = item;
      await setDoc(ref, {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      coachesSeeded++;
    }
  }

  for (const fac of DEMO_FACILITIES) {
    const ref = doc(db, 'facilities', fac.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const { id: _id, ...rest } = fac;
      await setDoc(ref, {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      facilitiesSeeded++;
    }
  }

  for (const opp of DEMO_OPPORTUNITIES) {
    const ref = doc(db, 'opportunities', opp.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const { id: _id, ...rest } = opp;
      await setDoc(ref, {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opportunitiesSeeded++;
    }
  }

  return { coachesSeeded, facilitiesSeeded, opportunitiesSeeded };
}
