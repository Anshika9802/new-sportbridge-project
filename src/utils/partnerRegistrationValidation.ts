import type { CoachingCategory, SportType } from '../types/sportbridge';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  firstError?: string;
}

export interface AcademyRegistrationInput {
  academyName: string;
  headCoachName: string;
  coachCount: number;
  sport: SportType;
  coachingCategory: CoachingCategory;
  area: string;
  address: string;
  experienceYears: number;
  monthlyFee: number;
  qualifications: string;
  programmesText: string;
  facilitiesText: string;
  specialisationsText: string;
  ageGroups: string[];
  experienceLevelsServed: string[];
  skillLevelsServed: string[];
  timings: string[];
  contactPhone: string;
  contactEmail: string;
  photoUrl: string;
  websiteUrl: string;
  description: string;
}

export interface CoachRegistrationInput {
  fullName: string;
  sport: SportType;
  sessionFormat: string;
  coachingCategory: CoachingCategory;
  area: string;
  address: string;
  experienceYears: number;
  monthlyFee: number;
  qualifications: string;
  specialisationsText: string;
  programmesText: string;
  languagesSpoken: string[];
  ageGroups: string[];
  experienceLevelsServed: string[];
  skillLevelsServed: string[];
  timings: string[];
  contactPhone: string;
  contactEmail: string;
  photoUrl: string;
  websiteUrl: string;
  description: string;
}

export const COACH_SESSION_FORMATS = [
  '1-on-1 Personal Coaching',
  'Small Group (4–8 Athletes)',
  'Academy / Squad Visiting Coach',
  'Hybrid (1-on-1 & Group Batches)',
] as const;

export const COACH_LANGUAGES = [
  'English',
  'Hindi',
  'Gujarati',
] as const;

export function parseCommaList(raw: string, maxItems = 10): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

export function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidPhoneFormat(phone: string): boolean {
  const trimmed = phone.trim();
  if (!/^[+0-9\s\-()]{7,25}$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

export function isValidOptionalHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function finalizeValidation(errors: Record<string, string>): ValidationResult {
  const keys = Object.keys(errors);
  return {
    valid: keys.length === 0,
    errors,
    firstError: keys.length > 0 ? errors[keys[0]] : undefined,
  };
}

export function validateAcademyRegistration(input: AcademyRegistrationInput): ValidationResult {
  const errors: Record<string, string> = {};

  const academyName = input.academyName.trim();
  if (academyName.length < 3 || academyName.length > 140) {
    errors.academyName = 'Academy name must be between 3 and 140 characters.';
  }

  const headCoachName = input.headCoachName.trim();
  if (headCoachName.length < 2 || headCoachName.length > 120) {
    errors.headCoachName = 'Head coach / director name must be between 2 and 120 characters.';
  }

  if (!Number.isFinite(input.coachCount) || input.coachCount < 1 || input.coachCount > 100) {
    errors.coachCount = 'Coaching staff count must be between 1 and 100.';
  }

  const address = input.address.trim();
  if (address.length < 5 || address.length > 240) {
    errors.address = 'Please provide the full Ahmedabad academy venue address (at least 5 characters).';
  }

  if (!Number.isFinite(input.experienceYears) || input.experienceYears < 0 || input.experienceYears > 60) {
    errors.experienceYears = 'Years active must be between 0 and 60.';
  }

  if (!Number.isFinite(input.monthlyFee) || input.monthlyFee < 0 || input.monthlyFee > 100000) {
    errors.monthlyFee = 'Monthly fee must be between ₹0 and ₹1,00,000.';
  }

  const qualifications = input.qualifications.trim();
  if (qualifications.length < 5 || qualifications.length > 400) {
    errors.qualifications = 'Please specify academy accreditations and coaching licenses (5–400 characters).';
  }

  const programmes = parseCommaList(input.programmesText, 10);
  if (programmes.length === 0) {
    errors.programmesText = 'Enter at least one training programme (comma separated).';
  }

  const facilities = parseCommaList(input.facilitiesText, 10);
  if (facilities.length === 0) {
    errors.facilitiesText = 'Enter at least one training facility or ground amenity (comma separated).';
  }

  if (input.ageGroups.length === 0) {
    errors.ageGroups = 'Select at least one age group served.';
  }

  if (input.experienceLevelsServed.length === 0) {
    errors.experienceLevelsServed = 'Select at least one athlete experience level.';
  }

  if (input.skillLevelsServed.length === 0) {
    errors.skillLevelsServed = 'Select at least one skill level.';
  }

  if (input.timings.length === 0) {
    errors.timings = 'Select at least one training batch timing.';
  }

  if (!isValidPhoneFormat(input.contactPhone)) {
    errors.contactPhone = 'Enter a valid official phone number (8–15 digits).';
  }

  if (!isValidEmailFormat(input.contactEmail)) {
    errors.contactEmail = 'Enter a valid official academy email address.';
  }

  if (!isValidOptionalHttpUrl(input.photoUrl)) {
    errors.photoUrl = 'Photo URL must be a valid http:// or https:// web address.';
  }

  if (!isValidOptionalHttpUrl(input.websiteUrl)) {
    errors.websiteUrl = 'Website URL must be a valid http:// or https:// web address.';
  }

  const description = input.description.trim();
  if (description.length < 20 || description.length > 1000) {
    errors.description = 'Academy overview must be between 20 and 1000 characters.';
  }

  return finalizeValidation(errors);
}

export function validateCoachRegistration(input: CoachRegistrationInput): ValidationResult {
  const errors: Record<string, string> = {};

  const fullName = input.fullName.trim();
  if (fullName.length < 3 || fullName.length > 140) {
    errors.fullName = 'Coach full name must be between 3 and 140 characters.';
  }

  if (!input.sessionFormat.trim()) {
    errors.sessionFormat = 'Select a primary coaching delivery format.';
  }

  if (input.address.trim().length > 240) {
    errors.address = 'Training ground / locality note must be 240 characters or fewer.';
  }

  if (!Number.isFinite(input.experienceYears) || input.experienceYears < 0 || input.experienceYears > 60) {
    errors.experienceYears = 'Coaching experience must be between 0 and 60 years.';
  }

  if (!Number.isFinite(input.monthlyFee) || input.monthlyFee < 0 || input.monthlyFee > 100000) {
    errors.monthlyFee = 'Monthly coaching fee must be between ₹0 and ₹1,00,000.';
  }

  const qualifications = input.qualifications.trim();
  if (qualifications.length < 5 || qualifications.length > 400) {
    errors.qualifications = 'Please provide coaching licenses, diplomas, or playing background (5–400 characters).';
  }

  const specialisations = parseCommaList(input.specialisationsText, 10);
  if (specialisations.length === 0) {
    errors.specialisationsText = 'Enter at least one coaching specialisation (comma separated).';
  }

  const programmes = parseCommaList(input.programmesText, 10);
  if (programmes.length === 0) {
    errors.programmesText = 'Enter at least one coaching programme or module (comma separated).';
  }

  if (input.languagesSpoken.length === 0) {
    errors.languagesSpoken = 'Select at least one coaching language.';
  }

  if (input.ageGroups.length === 0) {
    errors.ageGroups = 'Select at least one age group coached.';
  }

  if (input.experienceLevelsServed.length === 0) {
    errors.experienceLevelsServed = 'Select at least one athlete experience level.';
  }

  if (input.skillLevelsServed.length === 0) {
    errors.skillLevelsServed = 'Select at least one skill level.';
  }

  if (input.timings.length === 0) {
    errors.timings = 'Select at least one available training slot.';
  }

  if (!isValidPhoneFormat(input.contactPhone)) {
    errors.contactPhone = 'Enter a valid coaching enquiry phone number (8–15 digits).';
  }

  if (!isValidEmailFormat(input.contactEmail)) {
    errors.contactEmail = 'Enter a valid coaching contact email address.';
  }

  if (!isValidOptionalHttpUrl(input.photoUrl)) {
    errors.photoUrl = 'Photo URL must be a valid http:// or https:// web address.';
  }

  if (!isValidOptionalHttpUrl(input.websiteUrl)) {
    errors.websiteUrl = 'Profile/portfolio URL must be a valid http:// or https:// web address.';
  }

  const description = input.description.trim();
  if (description.length < 20 || description.length > 1000) {
    errors.description = 'Coaching methodology overview must be between 20 and 1000 characters.';
  }

  return finalizeValidation(errors);
}
