import { estimateDistanceKm } from '../data/demoCatalog';
import { matchesOpportunityGroup } from '../pages/OpportunitiesPage';
import type {
  CoachOrAcademy,
  ExperienceLevel,
  Facility,
  Opportunity,
  SportType,
} from '../types/sportbridge';

export const FOOTBALL_POSITIONS = [
  'Any Position',
  'Striker / Forward',
  'Winger / Wide Attacker',
  'Midfielder',
  'Defender',
  'Goalkeeper',
] as const;

export type FootballPosition = (typeof FOOTBALL_POSITIONS)[number];

export interface SmartMatchInput {
  age: number;
  sport: SportType;
  footballPosition?: FootballPosition;
  location: string; // 'All Ahmedabad' or specific Ahmedabad area
  monthlyBudget: number;
  experienceLevel: ExperienceLevel;
  strictNearbyOnly?: boolean;
}

export interface MatchedRecord<T> {
  record: T;
  matchPercentage: number;
  distanceKm: number | null;
  reasons: string[];
}

export interface SmartMatchResult {
  input: SmartMatchInput;
  academies: MatchedRecord<CoachOrAcademy>[];
  coaches: MatchedRecord<CoachOrAcademy>[];
  facilities: MatchedRecord<Facility>[];
  competitionsAndTrials: MatchedRecord<Opportunity>[];
  scholarshipsAndCamps: MatchedRecord<Opportunity>[];
  totalMatches: number;
  summary: string;
  emptyNotes: {
    academies?: string;
    coaches?: string;
    facilities?: string;
    competitionsAndTrials?: string;
    scholarshipsAndCamps?: string;
  };
}

const POSITION_KEYWORDS: Record<Exclude<FootballPosition, 'Any Position'>, string[]> = {
  'Striker / Forward': ['striker', 'finishing', 'shooting', 'forward', '1v1 attacking', 'combine'],
  'Winger / Wide Attacker': ['wing', 'winger', 'crossing', 'dribbling', '1v1', 'acceleration'],
  Midfielder: ['midfield', 'passing', 'possession', 'scanning', 'rondo', 'first touch', 'first-touch', 'ball mastery', 'control'],
  Defender: ['defender', 'defence', 'defensive', 'centre-back', 'fullback', 'tackling', 'aerial', 'set-piece'],
  Goalkeeper: ['goalkeeper', 'goalkeeping', 'shot-stopping', 'keeper', 'diving', 'handling'],
};

const AGE_GROUP_BOUNDS: Record<string, [number, number]> = {
  'U-12': [6, 12],
  'U-14': [10, 14],
  'U-16': [12, 16],
  'U-18': [14, 18],
  'U-21': [16, 21],
  'Senior / Open': [18, 75],
};

function matchesCoachAgeGroup(age: number, ageGroups?: string[]): { fits: boolean; label: string } {
  if (!ageGroups || ageGroups.length === 0) {
    return { fits: true, label: 'All age groups accepted' };
  }
  const matchingLabels = ageGroups.filter((grp) => {
    const bounds = AGE_GROUP_BOUNDS[grp];
    if (!bounds) return false;
    return age >= bounds[0] && age <= bounds[1];
  });
  return {
    fits: matchingLabels.length > 0,
    label: matchingLabels.join(', '),
  };
}

function matchesOpportunityAge(age: number, eligibility: string): { fits: boolean; reason: string } {
  const text = eligibility.toLowerCase();
  const brackets: Array<[number, number, string]> = [];

  // Parse explicit "aged 15–19" or "aged 14-22" numeric ranges
  const rangeRegex = /(\d{1,2})\s*[–-]\s*(\d{1,2})/g;
  let m: RegExpExecArray | null;
  while ((m = rangeRegex.exec(text)) !== null) {
    const low = Number(m[1]);
    const high = Number(m[2]);
    if (low >= 6 && high <= 75 && low <= high) {
      brackets.push([low, high, `Ages ${low}–${high}`]);
    }
  }

  // Parse U-12/U-14/U-16/U-18/U-21/Senior tokens
  if (text.includes('u-12')) brackets.push([6, 12, 'U-12']);
  if (text.includes('u-14')) brackets.push([10, 14, 'U-14']);
  if (text.includes('u-16')) brackets.push([12, 16, 'U-16']);
  if (text.includes('u-18')) brackets.push([14, 18, 'U-18']);
  if (text.includes('u-21')) brackets.push([16, 21, 'U-21']);
  if (text.includes('college')) brackets.push([17, 24, 'College']);
  if (text.includes('senior') || text.includes('open age')) brackets.push([18, 75, 'Senior / Open']);

  if (brackets.length === 0) {
    return { fits: true, reason: 'Open age eligibility' };
  }

  const matched = brackets.filter(([low, high]) => age >= low && age <= high);
  if (matched.length === 0) {
    return { fits: false, reason: '' };
  }
  const labels = Array.from(new Set(matched.map((b) => b[2])));
  return {
    fits: true,
    reason: `Age ${age} qualifies under eligibility criteria (${labels.join(', ')})`,
  };
}

function matchesExperienceCompatibility(
  athleteExp: ExperienceLevel,
  served?: string[]
): { fits: boolean; exact: boolean } {
  if (!served || served.length === 0) return { fits: true, exact: false };
  if (served.includes(athleteExp)) return { fits: true, exact: true };

  // Keep beginner athletes away from competitive/state-only elite specialists
  const order: ExperienceLevel[] = ['Beginner', 'Intermediate', 'Competitive', 'State/National'];
  const idx = order.indexOf(athleteExp);
  const adjacent = served.some((s) => Math.abs(order.indexOf(s as ExperienceLevel) - idx) <= 1);
  return { fits: adjacent, exact: false };
}

function getLocationFit(
  userLocation: string,
  targetArea: string
): { distKm: number | null; score: number; reason: string } {
  if (!userLocation || userLocation === 'All Ahmedabad') {
    return {
      distKm: null,
      score: 12,
      reason: `Located in ${targetArea}, Ahmedabad.`,
    };
  }
  const distKm = estimateDistanceKm(userLocation, targetArea);
  if (targetArea === userLocation) {
    return {
      distKm,
      score: 24,
      reason: `Located directly in your preferred area (${targetArea}).`,
    };
  }
  if (distKm <= 5) {
    return {
      distKm,
      score: 17,
      reason: `Close to ${userLocation} (${targetArea}, ~${distKm} km away).`,
    };
  }
  if (distKm <= 8) {
    return {
      distKm,
      score: 11,
      reason: `Accessible from ${userLocation} (${targetArea}, ~${distKm} km away).`,
    };
  }
  return {
    distKm,
    score: 5,
    reason: `Located in ${targetArea}, Ahmedabad (~${distKm} km from ${userLocation}).`,
  };
}

function evaluatePositionFit(
  sport: SportType,
  position: FootballPosition | undefined,
  haystack: string
): { score: number; reason?: string } {
  if (sport !== 'Football' || !position || position === 'Any Position') {
    return { score: 0 };
  }
  const keywords = POSITION_KEYWORDS[position];
  const lower = haystack.toLowerCase();
  const matched = keywords.filter((kw) => lower.includes(kw));
  if (matched.length > 0) {
    return {
      score: 16,
      reason: `Aligned with ${position} training focus (${matched.slice(0, 2).join(', ')}).`,
    };
  }
  return { score: 0 };
}

/**
 * Pure, deterministic rule-based matching engine operating strictly on the existing
 * 61 SportBridge AI demo records (never invents academies, coaches, venues, or events).
 */
export function runRuleBasedOpportunityMatch(
  input: SmartMatchInput,
  catalog: {
    coaches: CoachOrAcademy[];
    facilities: Facility[];
    opportunities: Opportunity[];
  }
): SmartMatchResult {
  const position = input.footballPosition || 'Any Position';
  const maxNearbyKm = 8;

  const scoreCoachOrAcademy = (item: CoachOrAcademy): MatchedRecord<CoachOrAcademy> | null => {
    if (item.sport !== input.sport) return null;
    if (item.monthlyFee > input.monthlyBudget) return null;

    const ageCheck = matchesCoachAgeGroup(input.age, item.ageGroups);
    if (!ageCheck.fits) return null;

    const expCheck = matchesExperienceCompatibility(
      input.experienceLevel,
      item.experienceLevelsServed
    );
    if (!expCheck.fits) return null;

    const locFit = getLocationFit(input.location, item.area);
    if (input.strictNearbyOnly && locFit.distKm !== null && locFit.distKm > maxNearbyKm) {
      return null;
    }

    let score = 36;
    const reasons: string[] = [];

    // Sport & Age fit
    reasons.push(
      `Matches ${input.sport} (${ageCheck.label} bracket includes age ${input.age}).`
    );
    score += 10;

    // Position fit (Football only) - prioritised in ranking & reason visibility
    const hay = `${item.name} ${item.coachingCategory || ''} ${(item.specialisations || []).join(' ')} ${item.programmes.join(' ')} ${item.description}`;
    const posFit = evaluatePositionFit(input.sport, position, hay);
    if (posFit.reason) {
      score += 18;
      reasons.push(posFit.reason);
    } else if (input.sport !== 'Football' || position === 'Any Position') {
      score += 12;
    }

    // Budget fit
    if (item.monthlyFee === input.monthlyBudget) {
      score += 10;
      reasons.push(`Fee ₹${item.monthlyFee.toLocaleString('en-IN')}/mo is right at your budget.`);
    } else {
      const savings = input.monthlyBudget - item.monthlyFee;
      score += savings >= 500 ? 14 : 11;
      reasons.push(
        `Affordable ₹${item.monthlyFee.toLocaleString('en-IN')}/mo (saves ₹${savings.toLocaleString('en-IN')}/mo under your ₹${input.monthlyBudget.toLocaleString('en-IN')} budget).`
      );
    }

    // Location fit
    score += locFit.score;
    reasons.push(locFit.reason);

    // Experience fit
    if (expCheck.exact) {
      score += 8;
      reasons.push(`Accepts ${input.experienceLevel} level athletes.`);
    } else {
      score += 4;
    }

    return {
      record: item,
      matchPercentage: Math.min(99, Math.max(50, Math.round(score))),
      distanceKm: locFit.distKm,
      reasons: reasons.slice(0, 5),
    };
  };

  const sortCoaches = (a: MatchedRecord<CoachOrAcademy>, b: MatchedRecord<CoachOrAcademy>) =>
    b.matchPercentage - a.matchPercentage ||
    (a.distanceKm ?? 99) - (b.distanceKm ?? 99) ||
    a.record.monthlyFee - b.record.monthlyFee;

  const academies = catalog.coaches
    .filter((c) => c.listingType === 'academy')
    .map(scoreCoachOrAcademy)
    .filter((x): x is MatchedRecord<CoachOrAcademy> => x !== null)
    .sort(sortCoaches);

  const coaches = catalog.coaches
    .filter((c) => c.listingType === 'coach')
    .map(scoreCoachOrAcademy)
    .filter((x): x is MatchedRecord<CoachOrAcademy> => x !== null)
    .sort(sortCoaches);

  const facilities = catalog.facilities
    .map((fac): MatchedRecord<Facility> | null => {
      if (fac.sport !== input.sport && fac.sport !== 'Both') return null;
      if (fac.priceAmount > input.monthlyBudget) return null;

      const locFit = getLocationFit(input.location, fac.area);
      if (input.strictNearbyOnly && locFit.distKm !== null && locFit.distKm > maxNearbyKm) {
        return null;
      }

      let score = 52 + locFit.score;
      const reasons: string[] = [
        `${fac.facilityType} dedicated to ${fac.sport} training.`,
        `${fac.pricingLabel} fits within your ₹${input.monthlyBudget.toLocaleString('en-IN')}/mo budget.`,
        locFit.reason,
      ];

      if (fac.priceAmount <= Math.max(500, input.monthlyBudget * 0.6)) {
        score += 12;
      } else {
        score += 7;
      }

      if (fac.amenities.length > 0) {
        reasons.push(`Includes: ${fac.amenities.slice(0, 3).join(', ')}.`);
      }

      return {
        record: fac,
        matchPercentage: Math.min(98, Math.max(55, Math.round(score))),
        distanceKm: locFit.distKm,
        reasons: reasons.slice(0, 4),
      };
    })
    .filter((x): x is MatchedRecord<Facility> => x !== null)
    .sort((a, b) => b.matchPercentage - a.matchPercentage || a.record.priceAmount - b.record.priceAmount);

  const scoreOpportunity = (opp: Opportunity): MatchedRecord<Opportunity> | null => {
    if (opp.sport !== input.sport) return null;
    if (opp.feeAmount > input.monthlyBudget) return null;

    const ageCheck = matchesOpportunityAge(input.age, opp.eligibility);
    if (!ageCheck.fits) return null;

    const locFit = getLocationFit(input.location, opp.area);
    if (input.strictNearbyOnly && locFit.distKm !== null && locFit.distKm > maxNearbyKm) {
      return null;
    }

    let score = 46 + locFit.score;
    const reasons: string[] = [ageCheck.reason];

    const hay = `${opp.eventName} ${opp.eligibility} ${opp.applicationInstructions}`;
    const posFit = evaluatePositionFit(input.sport, position, hay);
    if (posFit.reason) {
      score += 18;
      reasons.push(posFit.reason);
    } else if (input.sport !== 'Football' || position === 'Any Position') {
      score += 10;
    }

    if (opp.feeAmount === 0) {
      score += 14;
      reasons.push(`Free entry (${opp.fees}) within any budget.`);
    } else {
      score += 9;
      reasons.push(`Fee (${opp.fees}) fits your ₹${input.monthlyBudget.toLocaleString('en-IN')} budget.`);
    }

    reasons.push(locFit.reason);

    return {
      record: opp,
      matchPercentage: Math.min(99, Math.max(55, Math.round(score))),
      distanceKm: locFit.distKm,
      reasons: reasons.slice(0, 5),
    };
  };

  const sortOpps = (a: MatchedRecord<Opportunity>, b: MatchedRecord<Opportunity>) =>
    b.matchPercentage - a.matchPercentage ||
    (a.distanceKm ?? 99) - (b.distanceKm ?? 99) ||
    a.record.feeAmount - b.record.feeAmount;

  const competitionsAndTrials = catalog.opportunities
    .filter((o) => matchesOpportunityGroup(o, 'competitions_trials'))
    .map(scoreOpportunity)
    .filter((x): x is MatchedRecord<Opportunity> => x !== null)
    .sort(sortOpps);

  const scholarshipsAndCamps = catalog.opportunities
    .filter((o) => matchesOpportunityGroup(o, 'scholarships_camps'))
    .map(scoreOpportunity)
    .filter((x): x is MatchedRecord<Opportunity> => x !== null)
    .sort(sortOpps);

  const totalMatches =
    academies.length +
    coaches.length +
    facilities.length +
    competitionsAndTrials.length +
    scholarshipsAndCamps.length;

  const emptyNotes: SmartMatchResult['emptyNotes'] = {};
  if (academies.length === 0) {
    emptyNotes.academies =
      input.sport === 'Athletics'
        ? 'No standalone Athletics academies exist in the current 61-record dataset (see Athletics Coaches and Athletics Facilities below).'
        : `No ${input.sport} academies matched age ${input.age}, ${input.experienceLevel} level, and ₹${input.monthlyBudget.toLocaleString('en-IN')}/mo${input.strictNearbyOnly ? ` within ${maxNearbyKm} km of ${input.location}` : ''}.`;
  }
  if (coaches.length === 0) {
    emptyNotes.coaches = `No ${input.sport} coaches matched age ${input.age}, ${input.experienceLevel} level, and ₹${input.monthlyBudget.toLocaleString('en-IN')}/mo.`;
  }
  if (facilities.length === 0) {
    emptyNotes.facilities = `No ${input.sport} facilities matched within ₹${input.monthlyBudget.toLocaleString('en-IN')}/mo${input.strictNearbyOnly ? ` near ${input.location}` : ''}.`;
  }
  if (competitionsAndTrials.length === 0) {
    emptyNotes.competitionsAndTrials = `No ${input.sport} competitions or trials matched age ${input.age} and ₹${input.monthlyBudget.toLocaleString('en-IN')} entry budget.`;
  }
  if (scholarshipsAndCamps.length === 0) {
    emptyNotes.scholarshipsAndCamps = `No ${input.sport} scholarships or training camps matched age ${input.age} and ₹${input.monthlyBudget.toLocaleString('en-IN')} budget.`;
  }

  const posClause =
    input.sport === 'Football' && position !== 'Any Position' ? ` (${position})` : '';
  const summary =
    totalMatches === 0
      ? `No suitable opportunities were found in the existing 61-record dataset for a ${input.age}-year-old ${input.experienceLevel} ${input.sport}${posClause} athlete near ${input.location} with a ₹${input.monthlyBudget.toLocaleString('en-IN')}/mo budget.`
      : `Found ${totalMatches} rule-based matches across the demo dataset for a ${input.age}-year-old ${input.experienceLevel} ${input.sport}${posClause} athlete near ${input.location} (budget ₹${input.monthlyBudget.toLocaleString('en-IN')}/mo): ${academies.length} academies, ${coaches.length} coaches, ${facilities.length} facilities, ${competitionsAndTrials.length} competitions/trials, and ${scholarshipsAndCamps.length} scholarships/camps.`;

  return {
    input,
    academies,
    coaches,
    facilities,
    competitionsAndTrials,
    scholarshipsAndCamps,
    totalMatches,
    summary,
    emptyNotes,
  };
}
