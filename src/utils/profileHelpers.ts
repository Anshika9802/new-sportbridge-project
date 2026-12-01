import type { AthleteProfile } from '../types/sportbridge';

export type AthleteProfileSaveInput = Omit<
  AthleteProfile,
  'userId' | 'profileCompletion' | 'createdAt' | 'updatedAt'
>;

export function isValidOptionalHttpUrl(value: string | undefined): boolean {
  const v = (value ?? '').trim();
  if (!v) return true;
  if (v.length > 500) return false;
  return /^https?:\/\/.+/i.test(v);
}

/**
 * Validates athlete profile input against exact Firestore Security Rule constraints
 * so invalid fields are caught cleanly in the UI before calling Firestore.
 */
export function validateAthleteProfileInput(input: AthleteProfileSaveInput): string | null {
  const fullName = (input.fullName ?? '').trim();
  if (fullName.length < 2 || fullName.length > 120) {
    return 'Full name must be between 2 and 120 characters.';
  }

  if (!Number.isFinite(input.age) || Math.round(input.age) < 6 || Math.round(input.age) > 75) {
    return 'Age must be between 6 and 75 years.';
  }

  const area = (input.area ?? '').trim();
  if (area.length < 2 || area.length > 80) {
    return 'Please select a valid Ahmedabad locality.';
  }

  const trainingGoals = (input.trainingGoals ?? '').trim();
  if (trainingGoals.length < 3 || trainingGoals.length > 600) {
    return 'Training goals must be between 3 and 600 characters.';
  }

  if (
    !Number.isFinite(input.monthlyBudget) ||
    Math.round(input.monthlyBudget) < 0 ||
    Math.round(input.monthlyBudget) > 100000
  ) {
    return 'Monthly budget must be between ₹0 and ₹1,00,000.';
  }

  if (!isValidOptionalHttpUrl(input.photoUrl)) {
    return 'Profile photo link must start with http:// or https:// (max 500 characters).';
  }
  if (!isValidOptionalHttpUrl(input.performanceVideoUrl)) {
    return 'Performance video link must start with http:// or https:// (max 500 characters).';
  }

  const age = Math.round(input.age);
  if (age < 18) {
    const guardianName = (input.guardianName ?? '').trim();
    const guardianContact = (input.guardianContact ?? '').trim();
    if (!input.parentalConsent) {
      return 'Athletes under 18 require parental/guardian consent before saving.';
    }
    if (guardianName.length < 2 || guardianName.length > 120) {
      return 'Parent or guardian name must be between 2 and 120 characters.';
    }
    if (guardianContact.length < 5 || guardianContact.length > 80) {
      return 'Guardian phone or email must be between 5 and 80 characters.';
    }
  }

  return null;
}

/**
 * Computes which optional fields should be written with clipped strings vs deleted via deleteValue().
 */
export function buildOptionalFieldPatch<TDelete>(
  fields: {
    previousAchievements?: string;
    photoUrl?: string;
    performanceVideoUrl?: string;
    guardianName?: string;
    guardianContact?: string;
  },
  options: { isUpdate: boolean; isUnder18: boolean; deleteMarker: () => TDelete }
): Record<string, string | TDelete> {
  const result: Record<string, string | TDelete> = {};

  const applyOpt = (key: string, val: string | undefined, maxLen: number) => {
    const trimmed = (val ?? '').trim().slice(0, maxLen);
    if (trimmed) {
      result[key] = trimmed;
    } else if (options.isUpdate) {
      result[key] = options.deleteMarker();
    }
  };

  applyOpt('previousAchievements', fields.previousAchievements, 800);
  applyOpt('photoUrl', fields.photoUrl, 500);
  applyOpt('performanceVideoUrl', fields.performanceVideoUrl, 500);

  if (options.isUnder18) {
    applyOpt('guardianName', fields.guardianName, 120);
    applyOpt('guardianContact', fields.guardianContact, 80);
  } else if (options.isUpdate) {
    result.guardianName = options.deleteMarker();
    result.guardianContact = options.deleteMarker();
  }

  return result;
}
