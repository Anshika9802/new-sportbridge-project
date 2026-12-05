import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DEMO_ATHLETE_PROFILES,
  DEMO_COACHES_AND_ACADEMIES,
  DEMO_DATASET_COUNTS,
  DEMO_FACILITIES,
  DEMO_OPPORTUNITIES,
} from '../data/demoCatalog';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { buildOptionalFieldPatch } from '../utils/profileHelpers';
import type {
  Application,
  AthleteProfile,
  CoachOrAcademy,
  DemoModeSettings,
  Enquiry,
  Facility,
  Opportunity,
  Report,
  SharedAthleteProfile,
  SubscriptionIntent,
  UserAccount,
  UserRole,
  VerificationStatus,
} from '../types/sportbridge';

export function isDemoRecord(item: {
  isDemo?: boolean;
  dataType?: string;
  isSampleDemo?: boolean;
  verificationStatus?: string;
}): boolean {
  return (
    Boolean(item.isDemo) ||
    item.dataType === 'DEMO' ||
    Boolean(item.isSampleDemo) ||
    item.verificationStatus === 'sample_demo'
  );
}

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

export interface ProfileCompletionItem {
  key: string;
  label: string;
  completed: boolean;
}

export function getAthleteCompletionBreakdown(
  p: Partial<AthleteProfile>,
  includeGuardianNames = true
): ProfileCompletionItem[] {
  return [
    { key: 'fullName', label: 'Full Name', completed: Boolean(p.fullName && p.fullName.trim().length >= 2) },
    { key: 'age', label: 'Age Bracket', completed: typeof p.age === 'number' && p.age >= 6 },
    { key: 'area', label: 'Ahmedabad Area', completed: Boolean(p.area) },
    { key: 'sport', label: 'Preferred Sport', completed: Boolean(p.preferredSport) },
    { key: 'experience', label: 'Experience Level', completed: Boolean(p.experienceLevel) },
    { key: 'skill', label: 'Skill Level', completed: Boolean(p.skillLevel) },
    { key: 'goals', label: 'Training Goals', completed: Boolean(p.trainingGoals && p.trainingGoals.trim().length >= 3) },
    { key: 'budget', label: 'Monthly Budget', completed: typeof p.monthlyBudget === 'number' && p.monthlyBudget >= 0 },
    { key: 'timings', label: 'Preferred Timings', completed: Boolean(p.preferredTimings) },
    {
      key: 'achievements',
      label: 'Previous Achievements',
      completed: Boolean(p.previousAchievements && p.previousAchievements.trim().length > 0),
    },
    { key: 'photo', label: 'Profile Photo URL', completed: Boolean(p.photoUrl && p.photoUrl.trim().length > 0) },
    {
      key: 'consent',
      label: p.isUnder18 ? 'Under-18 Guardian Consent' : 'Adult Eligibility Confirmed',
      completed:
        !p.isUnder18 ||
        (Boolean(p.parentalConsent) &&
          (!includeGuardianNames || (Boolean(p.guardianName) && Boolean(p.guardianContact)))),
    },
  ];
}

export function calculateAthleteProfileCompletion(p: Partial<AthleteProfile>): number {
  const items = getAthleteCompletionBreakdown(p, true);
  const score = Math.round((items.filter((i) => i.completed).length / items.length) * 100);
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
    try {
      const existingAfterRace = await getDoc(doc(db, 'users', params.uid));
      if (existingAfterRace.exists()) {
        return existingAfterRace.data() as UserAccount;
      }
    } catch {
      // Ignore fallback read error and surface original error via handleFirestoreError
    }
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
  const cleanAge = Number.isFinite(input.age) ? Math.min(75, Math.max(6, Math.round(input.age))) : 17;
  const cleanBudget = Number.isFinite(input.monthlyBudget)
    ? Math.min(100000, Math.max(0, Math.round(input.monthlyBudget)))
    : 0;
  const isUnder18 = cleanAge < 18;
  const normalizedInput = {
    ...input,
    age: cleanAge,
    monthlyBudget: cleanBudget,
    isUnder18,
    parentalConsent: isUnder18 ? Boolean(input.parentalConsent) : true,
    previousAchievements: clip(input.previousAchievements, 800),
    photoUrl: clip(input.photoUrl, 500),
    performanceVideoUrl: clip(input.performanceVideoUrl, 500),
    guardianName: isUnder18 ? clip(input.guardianName, 120) : '',
    guardianContact: isUnder18 ? clip(input.guardianContact, 80) : '',
  };
  const completion = calculateAthleteProfileCompletion(normalizedInput);

  const existing = await getAthleteProfile(uid);
  const isUpdate = Boolean(existing);

  const optionalPatch = buildOptionalFieldPatch(
    {
      previousAchievements: normalizedInput.previousAchievements,
      photoUrl: normalizedInput.photoUrl,
      performanceVideoUrl: normalizedInput.performanceVideoUrl,
      guardianName: normalizedInput.guardianName,
      guardianContact: normalizedInput.guardianContact,
    },
    { isUpdate, isUnder18, deleteMarker: deleteField }
  );

  const baseData: Record<string, unknown> = {
    userId: uid,
    fullName: clip(normalizedInput.fullName, 120),
    age: cleanAge,
    city: 'Ahmedabad',
    area: clip(normalizedInput.area, 80),
    preferredSport: normalizedInput.preferredSport,
    experienceLevel: normalizedInput.experienceLevel,
    skillLevel: normalizedInput.skillLevel,
    trainingGoals: clip(normalizedInput.trainingGoals, 600),
    monthlyBudget: cleanBudget,
    preferredTimings: normalizedInput.preferredTimings,
    isUnder18,
    parentalConsent: normalizedInput.parentalConsent,
    privacyMode: normalizedInput.privacyMode,
    profileCompletion: completion,
    isDemo: false,
    dataType: 'LIVE',
    updatedAt: serverTimestamp(),
    ...optionalPatch,
  };

  try {
    if (existing) {
      await updateDoc(doc(db, 'athleteProfiles', uid), baseData);
    } else {
      await setDoc(doc(db, 'athleteProfiles', uid), {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, path);
  }

  // Sync visibility snapshot strictly matching privacyMode (non-PII card only, zero guardian details)
  const sharedRef = doc(db, 'sharedAthleteProfiles', uid);
  try {
    if (normalizedInput.privacyMode === 'coaches_academies') {
      const sharedPayload: Record<string, unknown> = {
        userId: uid,
        fullName: clip(normalizedInput.fullName, 120),
        age: cleanAge,
        city: 'Ahmedabad',
        area: clip(normalizedInput.area, 80),
        preferredSport: normalizedInput.preferredSport,
        experienceLevel: normalizedInput.experienceLevel,
        skillLevel: normalizedInput.skillLevel,
        trainingGoals: clip(normalizedInput.trainingGoals, 600),
        preferredTimings: normalizedInput.preferredTimings,
        isUnder18,
        sharedWithCoaches: true,
        profileCompletion: completion,
        isDemo: false,
        dataType: 'LIVE',
        updatedAt: serverTimestamp(),
      };
      if (normalizedInput.previousAchievements) {
        sharedPayload.previousAchievements = normalizedInput.previousAchievements;
      }
      if (normalizedInput.photoUrl) {
        sharedPayload.photoUrl = normalizedInput.photoUrl;
      }
      if (normalizedInput.performanceVideoUrl) {
        sharedPayload.performanceVideoUrl = normalizedInput.performanceVideoUrl;
      }
      // Replacing the shared card via setDoc guarantees cleared optional fields are removed cleanly
      await setDoc(sharedRef, sharedPayload);
    } else {
      await deleteDoc(sharedRef);
    }
  } catch (err) {
    handleFirestoreError(
      err,
      normalizedInput.privacyMode === 'coaches_academies'
        ? OperationType.WRITE
        : OperationType.DELETE,
      `sharedAthleteProfiles/${uid}`
    );
  }

  return {
    ...normalizedInput,
    userId: uid,
    city: 'Ahmedabad',
    profileCompletion: completion,
    isDemo: false,
    dataType: 'LIVE',
  };
}

export async function getSharedAthleteProfilesForIds(
  athleteIds: string[]
): Promise<Record<string, SharedAthleteProfile | null>> {
  const uniqueIds = Array.from(new Set(athleteIds.filter((id) => /^[a-zA-Z0-9_-]{1,128}$/.test(id))));
  const result: Record<string, SharedAthleteProfile | null> = {};
  if (uniqueIds.length === 0) return result;

  await Promise.all(
    uniqueIds.map(async (uid) => {
      try {
        const snap = await getDoc(doc(db, 'sharedAthleteProfiles', uid));
        result[uid] = snap.exists() ? (snap.data() as SharedAthleteProfile) : null;
      } catch {
        result[uid] = null;
      }
    })
  );
  return result;
}

export async function listAllAthleteProfilesAdmin(): Promise<AthleteProfile[]> {
  const path = 'athleteProfiles';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => ({ ...(d.data() as AthleteProfile), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function subscribePublicDemoAthleteProfiles(
  onData: (items: AthleteProfile[]) => void,
  onError?: (errMsg: string) => void
): Unsubscribe {
  const path = 'athleteProfiles';
  const q = query(
    collection(db, path),
    where('isDemo', '==', true),
    where('dataType', '==', 'DEMO')
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => ({ ...(d.data() as AthleteProfile), id: d.id }))
        .filter((item) => item.isDemo === true && item.dataType === 'DEMO');
      onData(rows);
    },
    (err) => {
      console.error('Firestore Error on public demo athleteProfiles:', err);
      if (onError) {
        onError(err instanceof Error ? err.message : 'Unable to load sample athlete profiles.');
      } else {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    }
  );
}

// ---------------------------------------------------------------------------
// Public & Role-Scoped Catalog Subscriptions (Coaches/Academies, Facilities, Opportunities)
// ---------------------------------------------------------------------------
function sortByVerificationPriority<T extends { verificationStatus: VerificationStatus; isFeatured?: boolean }>(
  items: T[]
): T[] {
  const rank = (item: T): number => {
    if (item.verificationStatus === 'verified' && item.isFeatured) return 0;
    if (item.verificationStatus === 'verified') return 1;
    if (item.verificationStatus === 'pending') return 2;
    if (item.verificationStatus === 'sample_demo') return 3;
    return 4;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

export function subscribePublicCoachesAndAcademies(
  onData: (items: CoachOrAcademy[]) => void,
  onError?: (errMsg: string) => void
): Unsubscribe {
  const path = 'coachesAndAcademies';
  const q = query(
    collection(db, path),
    where('verificationStatus', 'in', ['verified', 'sample_demo'])
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => ({ ...(d.data() as CoachOrAcademy), id: d.id }))
        .filter(
          (item) =>
            item.verificationStatus === 'verified' ||
            item.verificationStatus === 'sample_demo'
        );
      onData(sortByVerificationPriority(rows));
    },
    (err) => {
      console.error('Firestore Error on coachesAndAcademies:', err);
      if (onError) {
        onError(err instanceof Error ? err.message : 'Unable to load coaching listings.');
      } else {
        handleFirestoreError(err, OperationType.LIST, path);
      }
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
    isDemo: false,
    dataType: 'LIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.address?.trim()) payload.address = clip(input.address, 240);
  if (input.photoUrl?.trim()) payload.photoUrl = clip(input.photoUrl, 500);
  if (input.experienceLevelsServed?.length) {
    payload.experienceLevelsServed = clipList(input.experienceLevelsServed, 6, 40);
  }
  if (input.ageGroups?.length) {
    payload.ageGroups = clipList(input.ageGroups, 8, 40);
  }
  if (input.coachingCategory?.trim()) {
    payload.coachingCategory = clip(input.coachingCategory, 80);
  }
  if (input.specialisations?.length) {
    payload.specialisations = clipList(input.specialisations, 10, 80);
  }
  if (input.headCoachName?.trim()) {
    payload.headCoachName = clip(input.headCoachName, 120);
  }
  if (typeof input.coachCount === 'number' && Number.isFinite(input.coachCount) && input.coachCount >= 1) {
    payload.coachCount = Math.min(100, Math.max(1, Math.round(input.coachCount)));
  }
  if (input.facilitiesAvailable?.length) {
    payload.facilitiesAvailable = clipList(input.facilitiesAvailable, 10, 60);
  }
  if (input.sessionFormat?.trim()) {
    payload.sessionFormat = clip(input.sessionFormat, 80);
  }
  if (input.languagesSpoken?.length) {
    payload.languagesSpoken = clipList(input.languagesSpoken, 6, 40);
  }
  if (input.websiteUrl?.trim()) {
    payload.websiteUrl = clip(input.websiteUrl, 300);
  }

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
  if (input.experienceLevelsServed) {
    updates.experienceLevelsServed = clipList(input.experienceLevelsServed, 6, 40);
  }
  if (input.ageGroups) {
    updates.ageGroups = clipList(input.ageGroups, 8, 40);
  }
  if (input.coachingCategory !== undefined) {
    updates.coachingCategory = clip(input.coachingCategory, 80);
  }
  if (input.specialisations) {
    updates.specialisations = clipList(input.specialisations, 10, 80);
  }
  if (input.headCoachName !== undefined) {
    updates.headCoachName = clip(input.headCoachName, 120);
  }
  if (typeof input.coachCount === 'number' && Number.isFinite(input.coachCount) && input.coachCount >= 1) {
    updates.coachCount = Math.min(100, Math.max(1, Math.round(input.coachCount)));
  }
  if (input.facilitiesAvailable) {
    updates.facilitiesAvailable = clipList(input.facilitiesAvailable, 10, 60);
  }
  if (input.sessionFormat !== undefined) {
    updates.sessionFormat = clip(input.sessionFormat, 80);
  }
  if (input.languagesSpoken) {
    updates.languagesSpoken = clipList(input.languagesSpoken, 6, 40);
  }
  if (input.websiteUrl !== undefined) {
    updates.websiteUrl = clip(input.websiteUrl, 300);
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
export function subscribePublicFacilities(
  onData: (items: Facility[]) => void,
  onError?: (errMsg: string) => void
): Unsubscribe {
  const path = 'facilities';
  const q = query(
    collection(db, path),
    where('verificationStatus', 'in', ['verified', 'pending', 'sample_demo'])
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as Facility), id: d.id }));
      onData(sortByVerificationPriority(rows));
    },
    (err) => {
      console.error('Firestore Error on facilities:', err);
      if (onError) {
        onError(err instanceof Error ? err.message : 'Unable to load facilities.');
      } else {
        handleFirestoreError(err, OperationType.LIST, path);
      }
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
    isDemo: false,
    dataType: 'LIVE',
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
  onData: (items: Opportunity[]) => void,
  onError?: (errMsg: string) => void
): Unsubscribe {
  const path = 'opportunities';
  const q = query(
    collection(db, path),
    where('verificationStatus', 'in', ['verified', 'pending', 'sample_demo'])
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ ...(d.data() as Opportunity), id: d.id }));
      onData(sortByVerificationPriority(rows));
    },
    (err) => {
      console.error('Firestore Error on opportunities:', err);
      if (onError) {
        onError(err instanceof Error ? err.message : 'Unable to load opportunities.');
      } else {
        handleFirestoreError(err, OperationType.LIST, path);
      }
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
    isDemo: false,
    dataType: 'LIVE' as const,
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
// Admin Demo Environment Controls & Global Demo Mode Settings
// Strictly isolated via isDemo: true, dataType: "DEMO"
// ---------------------------------------------------------------------------
export function subscribeDemoModeSettings(
  onData: (settings: DemoModeSettings | null) => void
): Unsubscribe {
  const ref = doc(db, 'platformSettings', 'demoMode');
  return onSnapshot(
    ref,
    (snap) => {
      onData(snap.exists() ? (snap.data() as DemoModeSettings) : null);
    },
    (err) => {
      console.warn('Demo mode settings subscription fallback:', err);
      onData(null);
    }
  );
}

export async function setDemoModeEnabledAdmin(
  enabled: boolean,
  seededCount: number,
  adminEmail: string
): Promise<void> {
  const path = 'platformSettings/demoMode';
  try {
    await setDoc(doc(db, 'platformSettings', 'demoMode'), {
      demoModeEnabled: enabled,
      seededCount: Math.max(0, Math.round(seededCount)),
      updatedBy: clip(adminEmail || 'admin', 200),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function seedDemoCatalogToFirestore(): Promise<{
  coachesSeeded: number;
  facilitiesSeeded: number;
  opportunitiesSeeded: number;
  athletesSeeded: number;
  totalSeeded: number;
}> {
  try {
    const [existingCoaches, existingFacilities, existingOpps, existingAthletes] = await Promise.all([
      getDocs(query(collection(db, 'coachesAndAcademies'), where('isDemo', '==', true))),
      getDocs(query(collection(db, 'facilities'), where('isDemo', '==', true))),
      getDocs(query(collection(db, 'opportunities'), where('isDemo', '==', true))),
      getDocs(query(collection(db, 'athleteProfiles'), where('isDemo', '==', true))),
    ]);

    const existingCoachIds = new Set(existingCoaches.docs.map((d) => d.id));
    const existingFacilityIds = new Set(existingFacilities.docs.map((d) => d.id));
    const existingOppIds = new Set(existingOpps.docs.map((d) => d.id));
    const existingAthleteIds = new Set(existingAthletes.docs.map((d) => d.id));

    const batch = writeBatch(db);
    let coachesSeeded = 0;
    let facilitiesSeeded = 0;
    let opportunitiesSeeded = 0;
    let athletesSeeded = 0;

    for (const item of DEMO_COACHES_AND_ACADEMIES) {
      if (!existingCoachIds.has(item.id)) {
        const { id: _id, ...rest } = item;
        batch.set(doc(db, 'coachesAndAcademies', item.id), {
          ...rest,
          verificationStatus: 'sample_demo',
          isSampleDemo: true,
          isDemo: true,
          dataType: 'DEMO',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        coachesSeeded++;
      }
    }

    for (const fac of DEMO_FACILITIES) {
      if (!existingFacilityIds.has(fac.id)) {
        const { id: _id, ...rest } = fac;
        batch.set(doc(db, 'facilities', fac.id), {
          ...rest,
          verificationStatus: 'sample_demo',
          isSampleDemo: true,
          isDemo: true,
          dataType: 'DEMO',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        facilitiesSeeded++;
      }
    }

    for (const opp of DEMO_OPPORTUNITIES) {
      if (!existingOppIds.has(opp.id)) {
        const { id: _id, ...rest } = opp;
        batch.set(doc(db, 'opportunities', opp.id), {
          ...rest,
          verificationStatus: 'sample_demo',
          isSampleDemo: true,
          isDemo: true,
          dataType: 'DEMO',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        opportunitiesSeeded++;
      }
    }

    for (const ath of DEMO_ATHLETE_PROFILES) {
      if (!existingAthleteIds.has(ath.userId)) {
        const { id: _id, ...rest } = ath;
        batch.set(doc(db, 'athleteProfiles', ath.userId), {
          ...rest,
          isDemo: true,
          dataType: 'DEMO',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        athletesSeeded++;
      }
    }

    const totalSeeded = coachesSeeded + facilitiesSeeded + opportunitiesSeeded + athletesSeeded;
    if (totalSeeded > 0) {
      await batch.commit();
    }

    return {
      coachesSeeded,
      facilitiesSeeded,
      opportunitiesSeeded,
      athletesSeeded,
      totalSeeded,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'demoCatalog');
  }
}

export async function deleteDemoDataAdmin(adminEmail = 'admin'): Promise<{
  deletedCoaches: number;
  deletedFacilities: number;
  deletedOpportunities: number;
  deletedAthletes: number;
  totalDeleted: number;
}> {
  try {
    const [coachSnap, facSnap, oppSnap, athSnap] = await Promise.all([
      getDocs(query(collection(db, 'coachesAndAcademies'), where('isDemo', '==', true))),
      getDocs(query(collection(db, 'facilities'), where('isDemo', '==', true))),
      getDocs(query(collection(db, 'opportunities'), where('isDemo', '==', true))),
      getDocs(query(collection(db, 'athleteProfiles'), where('isDemo', '==', true))),
    ]);

    const batch = writeBatch(db);
    let deletedCoaches = 0;
    let deletedFacilities = 0;
    let deletedOpportunities = 0;
    let deletedAthletes = 0;

    coachSnap.docs.forEach((d) => {
      const data = d.data();
      if (data.isDemo === true && data.dataType === 'DEMO') {
        batch.delete(d.ref);
        deletedCoaches++;
      }
    });
    facSnap.docs.forEach((d) => {
      const data = d.data();
      if (data.isDemo === true && data.dataType === 'DEMO') {
        batch.delete(d.ref);
        deletedFacilities++;
      }
    });
    oppSnap.docs.forEach((d) => {
      const data = d.data();
      if (data.isDemo === true && data.dataType === 'DEMO') {
        batch.delete(d.ref);
        deletedOpportunities++;
      }
    });
    athSnap.docs.forEach((d) => {
      const data = d.data();
      if (data.isDemo === true && data.dataType === 'DEMO') {
        batch.delete(d.ref);
        deletedAthletes++;
      }
    });

    const totalDeleted =
      deletedCoaches + deletedFacilities + deletedOpportunities + deletedAthletes;

    if (totalDeleted > 0) {
      await batch.commit();
    }

    const currentSettings = await getDoc(doc(db, 'platformSettings', 'demoMode'));
    const currentEnabled = currentSettings.exists()
      ? Boolean((currentSettings.data() as DemoModeSettings).demoModeEnabled)
      : false;
    await setDemoModeEnabledAdmin(currentEnabled, 0, adminEmail);

    return {
      deletedCoaches,
      deletedFacilities,
      deletedOpportunities,
      deletedAthletes,
      totalDeleted,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'demoCatalog');
  }
}

export async function resetDemoDataAdmin(adminEmail: string): Promise<{
  deletedTotal: number;
  seededTotal: number;
}> {
  const deleted = await deleteDemoDataAdmin(adminEmail);
  const seeded = await seedDemoCatalogToFirestore();

  const currentSettings = await getDoc(doc(db, 'platformSettings', 'demoMode'));
  const currentEnabled = currentSettings.exists()
    ? Boolean((currentSettings.data() as DemoModeSettings).demoModeEnabled)
    : true;
  await setDemoModeEnabledAdmin(currentEnabled, DEMO_DATASET_COUNTS.total, adminEmail);

  return {
    deletedTotal: deleted.totalDeleted,
    seededTotal: seeded.totalSeeded,
  };
}
