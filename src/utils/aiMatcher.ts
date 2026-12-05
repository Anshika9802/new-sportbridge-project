import { estimateDistanceKm } from '../data/demoCatalog';
import type {
  AIRecommendationResponse,
  AthleteProfile,
  CoachOrAcademy,
  ExperienceLevel,
  Facility,
  Opportunity,
  PreferredTiming,
  SkillLevel,
  SportType,
} from '../types/sportbridge';

export interface GroundedAthleteInput {
  fullName?: string;
  age: number;
  area: string;
  preferredSport: SportType;
  experienceLevel: ExperienceLevel;
  skillLevel: SkillLevel;
  trainingGoals: string;
  monthlyBudget: number;
  preferredTimings: PreferredTiming;
}

function isDemoEntity(item: {
  isDemo?: boolean;
  dataType?: string;
  isSampleDemo?: boolean;
  verificationStatus?: string;
}): boolean {
  return Boolean(
    item.isDemo ||
      item.dataType === 'DEMO' ||
      item.isSampleDemo ||
      item.verificationStatus === 'sample_demo'
  );
}

function ageMatchesGroups(age: number, ageGroups?: string[]): boolean {
  if (!ageGroups || ageGroups.length === 0) return true;
  if (age <= 12 && ageGroups.includes('U-12')) return true;
  if (age <= 14 && ageGroups.includes('U-14')) return true;
  if (age <= 16 && ageGroups.includes('U-16')) return true;
  if (age <= 18 && ageGroups.includes('U-18')) return true;
  if (age <= 21 && ageGroups.includes('U-21')) return true;
  if (age >= 18 && ageGroups.includes('Senior / Open')) return true;
  return false;
}

function tokenizeGoals(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4);
}

/**
 * Deterministic, catalog-grounded recommendation matcher used when /api/ai/recommend
 * is unavailable (e.g., static GitHub Pages deployments without a Node backend).
 * Strictly scores ONLY records present in the provided arrays and never fabricates data.
 */
export function computeGroundedRecommendations(
  athlete: GroundedAthleteInput,
  catalog: {
    coaches: CoachOrAcademy[];
    facilities: Facility[];
    opportunities: Opportunity[];
  }
): AIRecommendationResponse {
  const goalWords = tokenizeGoals(athlete.trainingGoals);

  const scoredCoaches = catalog.coaches
    .filter((c) => c.sport === athlete.preferredSport)
    .map((c) => {
      let score = 40;
      const reasons: string[] = [];
      const demoTag = isDemoEntity(c) ? '[DEMO] ' : '';

      if (c.verificationStatus === 'verified') {
        score += 10;
        reasons.push('Admin Verified SportBridge listing in Ahmedabad.');
      } else if (isDemoEntity(c)) {
        reasons.push('[DEMO] Fictional sample listing matched from the active demo catalog.');
      }

      if (c.monthlyFee <= athlete.monthlyBudget) {
        score += 22;
        reasons.push(
          `Monthly fee ₹${c.monthlyFee.toLocaleString('en-IN')}/mo fits within your ₹${athlete.monthlyBudget.toLocaleString('en-IN')} budget.`
        );
      } else if (c.monthlyFee <= athlete.monthlyBudget + 500) {
        score += 8;
        reasons.push(
          `Monthly fee ₹${c.monthlyFee.toLocaleString('en-IN')}/mo is slightly above your ₹${athlete.monthlyBudget.toLocaleString('en-IN')} budget.`
        );
      } else {
        score -= 10;
      }

      const distKm = estimateDistanceKm(athlete.area, c.area);
      if (c.area === athlete.area) {
        score += 16;
        reasons.push(`Located directly in ${c.area}, Ahmedabad.`);
      } else if (distKm <= 5) {
        score += 11;
        reasons.push(`Near ${athlete.area} (${c.area}, ~${distKm} km away).`);
      } else {
        score += 4;
        reasons.push(`Located in ${c.area}, Ahmedabad (~${distKm} km from ${athlete.area}).`);
      }

      if (c.timings.includes(athlete.preferredTimings)) {
        score += 10;
        reasons.push(`Offers your preferred ${athlete.preferredTimings} batch.`);
      }

      if (ageMatchesGroups(athlete.age, c.ageGroups)) {
        score += 6;
      }

      if (c.experienceLevelsServed?.includes(athlete.experienceLevel)) {
        score += 6;
        reasons.push(`${demoTag}Supports ${athlete.experienceLevel} level athletes.`);
      } else if (c.skillLevelsServed.includes(athlete.skillLevel)) {
        score += 5;
        reasons.push(`${demoTag}Supports ${athlete.skillLevel} progression.`);
      }

      const hay = `${c.name} ${(c.specialisations || []).join(' ')} ${c.programmes.join(' ')} ${c.description}`.toLowerCase();
      const matchedGoals = goalWords.filter((w) => hay.includes(w));
      if (matchedGoals.length > 0) {
        score += Math.min(8, matchedGoals.length * 3);
      }

      return {
        id: c.id,
        matchPercentage: Math.min(99, Math.max(35, Math.round(score))),
        reasons: reasons.slice(0, 4),
      };
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage)
    .slice(0, 5);

  const scoredFacilities = catalog.facilities
    .filter((f) => f.sport === athlete.preferredSport || f.sport === 'Both')
    .map((f) => {
      let score = 45;
      const reasons: string[] = [];

      if (f.verificationStatus === 'verified') {
        score += 10;
        reasons.push('Admin Verified venue in Ahmedabad.');
      } else if (isDemoEntity(f)) {
        reasons.push('[DEMO] Fictional Ahmedabad training venue from the active demo catalog.');
      }

      if (f.priceAmount <= athlete.monthlyBudget) {
        score += 22;
        reasons.push(`${f.pricingLabel} fits within your ₹${athlete.monthlyBudget.toLocaleString('en-IN')}/mo budget.`);
      } else {
        score += 5;
      }

      const distKm = estimateDistanceKm(athlete.area, f.area);
      if (f.area === athlete.area) {
        score += 18;
        reasons.push(`Located right in ${f.area}, Ahmedabad.`);
      } else {
        score += Math.max(4, Math.round(14 - distKm));
        reasons.push(`${f.facilityType} in ${f.area} (~${distKm} km from ${athlete.area}).`);
      }

      if (f.amenities.length > 0) {
        reasons.push(`Key amenities: ${f.amenities.slice(0, 3).join(', ')}.`);
      }

      return {
        id: f.id,
        matchPercentage: Math.min(98, Math.max(40, Math.round(score))),
        reasons: reasons.slice(0, 4),
      };
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage)
    .slice(0, 4);

  const scoredOpportunities = catalog.opportunities
    .filter((o) => o.sport === athlete.preferredSport)
    .map((o) => {
      let score = 48;
      const reasons: string[] = [];

      if (o.verificationStatus === 'verified') {
        score += 10;
        reasons.push('Admin Verified Ahmedabad opportunity.');
      } else if (isDemoEntity(o)) {
        reasons.push(`[DEMO] Fictional ${o.category.toLowerCase()} record in the demo database.`);
      }

      if (o.feeAmount === 0) {
        score += 20;
        reasons.push('Free entry / zero participation fee.');
      } else if (o.feeAmount <= athlete.monthlyBudget) {
        score += 14;
        reasons.push(`Entry fee (${o.fees}) is affordable within your budget.`);
      }

      const distKm = estimateDistanceKm(athlete.area, o.area);
      if (o.area === athlete.area) {
        score += 14;
        reasons.push(`Hosted locally in ${o.area}, Ahmedabad.`);
      } else {
        score += Math.max(4, Math.round(12 - distKm));
        reasons.push(`Hosted at ${o.venue} (~${distKm} km from ${athlete.area}).`);
      }

      reasons.push(`Event date: ${o.eventDate} · Registration deadline: ${o.registrationDeadline}.`);

      return {
        id: o.id,
        matchPercentage: Math.min(98, Math.max(40, Math.round(score))),
        reasons: reasons.slice(0, 4),
      };
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage)
    .slice(0, 4);

  const hasBudgetCoaches = catalog.coaches.some(
    (c) => c.sport === athlete.preferredSport && c.monthlyFee <= athlete.monthlyBudget
  );

  return {
    summary: `Matched ${scoredCoaches.length} ${athlete.preferredSport} coaching options, ${scoredFacilities.length} Ahmedabad training venues, and ${scoredOpportunities.length} upcoming trials/events near ${athlete.area} for a ${athlete.age}-year-old ${athlete.experienceLevel.toLowerCase()} athlete (budget ₹${athlete.monthlyBudget.toLocaleString('en-IN')}/mo).`,
    insufficientDataNote: !hasBudgetCoaches
      ? `No ${athlete.preferredSport} coaches in the current dataset are listed at or below ₹${athlete.monthlyBudget.toLocaleString('en-IN')}/mo; the closest options are shown above.`
      : 'All matches above are computed directly from the active platform catalog. Listings tagged [DEMO] are fictional sample records for demonstration purposes.',
    recommendedCoaches: scoredCoaches,
    recommendedFacilities: scoredFacilities,
    recommendedOpportunities: scoredOpportunities,
  };
}

export interface GroundedAssistantResponse {
  reply: string;
  matchedCoachIds: string[];
  matchedFacilityIds: string[];
  matchedOpportunityIds: string[];
  matchedAthleteIds: string[];
}

/**
 * Grounded offline/static-host fallback for SportBridge Assistant when /api/ai/chat
 * is unreachable (such as static GitHub Pages deployments without a Node server).
 */
export function computeGroundedAssistantReply(
  query: string,
  catalog: {
    coaches: CoachOrAcademy[];
    facilities: Facility[];
    opportunities: Opportunity[];
    athleteProfiles?: AthleteProfile[];
  }
): GroundedAssistantResponse {
  const q = query.toLowerCase();
  const wantsFootball =
    q.includes('football') ||
    q.includes('soccer') ||
    q.includes('turf') ||
    q.includes('goalkeeper') ||
    q.includes('striker');
  const wantsAthletics =
    q.includes('athletics') ||
    q.includes('track') ||
    q.includes('sprint') ||
    q.includes('run') ||
    q.includes('jump');
  const wantsFacilities =
    q.includes('facility') ||
    q.includes('facilities') ||
    q.includes('ground') ||
    q.includes('venue') ||
    q.includes('turf') ||
    q.includes('track');
  const wantsScholarships =
    q.includes('scholarship') ||
    q.includes('waiver') ||
    q.includes('camp') ||
    q.includes('free');
  const wantsOpps =
    wantsScholarships ||
    q.includes('trial') ||
    q.includes('tournament') ||
    q.includes('competition') ||
    q.includes('league') ||
    q.includes('meet');
  const wantsAthletes =
    q.includes('athlete') ||
    q.includes('profile') ||
    q.includes('player') ||
    q.includes('talent') ||
    q.includes('student');
  const wantsCoaches =
    q.includes('coach') || q.includes('academ') || q.includes('train');

  const budgetMatch = q.match(/(\d[\d,]{2,5})/);
  const budgetLimit = budgetMatch ? Number(budgetMatch[1].replace(/,/g, '')) : 0;

  const lines: string[] = [];
  const matchedCoachIds: string[] = [];
  const matchedFacilityIds: string[] = [];
  const matchedOpportunityIds: string[] = [];
  const matchedAthleteIds: string[] = [];

  if (wantsOpps || (!wantsFacilities && !wantsCoaches && !wantsAthletes)) {
    const matchedOpps = catalog.opportunities
      .filter((o) => {
        if (wantsFootball && !wantsAthletics && o.sport !== 'Football') return false;
        if (wantsAthletics && !wantsFootball && o.sport !== 'Athletics') return false;
        if (wantsScholarships && !o.category.toLowerCase().includes('scholarship') && !o.category.toLowerCase().includes('camp') && o.feeAmount > 0) {
          return false;
        }
        if (budgetLimit > 0 && o.feeAmount > budgetLimit) return false;
        return true;
      })
      .slice(0, 4);

    if (matchedOpps.length > 0 && (wantsOpps || (!wantsFacilities && !wantsCoaches && !wantsAthletes))) {
      lines.push('Competitions, Trials, Scholarships & Camps:');
      for (const o of matchedOpps) {
        matchedOpportunityIds.push(o.id);
        const tag = isDemoEntity(o) ? '[DEMO DATA] ' : '[VERIFIED] ';
        lines.push(`• ${tag}${o.eventName} (${o.sport} · ${o.category}) — ${o.area}, ${o.eventDate}, Fee: ${o.fees}`);
      }
    }
  }

  if (wantsFacilities) {
    const matchedFac = catalog.facilities
      .filter((f) => {
        if (wantsFootball && !wantsAthletics && f.sport === 'Athletics') return false;
        if (wantsAthletics && !wantsFootball && f.sport === 'Football') return false;
        if (budgetLimit > 0 && f.priceAmount > budgetLimit) return false;
        return true;
      })
      .slice(0, 4);

    if (matchedFac.length > 0) {
      lines.push('Ahmedabad Sports Facilities:');
      for (const f of matchedFac) {
        matchedFacilityIds.push(f.id);
        const tag = isDemoEntity(f) ? '[DEMO DATA] ' : '[VERIFIED] ';
        lines.push(`• ${tag}${f.name} (${f.facilityType}, ${f.area}) — ${f.pricingLabel}`);
      }
    }
  }

  if (wantsAthletes && catalog.athleteProfiles && catalog.athleteProfiles.length > 0) {
    const matchedAthletes = catalog.athleteProfiles
      .filter((a) => {
        if (wantsFootball && !wantsAthletics && a.preferredSport !== 'Football') return false;
        if (wantsAthletics && !wantsFootball && a.preferredSport !== 'Athletics') return false;
        if (budgetLimit > 0 && a.monthlyBudget > budgetLimit) return false;
        return true;
      })
      .slice(0, 4);

    if (matchedAthletes.length > 0) {
      lines.push('Sample Athlete Profiles:');
      for (const a of matchedAthletes) {
        const aid = a.id || a.userId;
        matchedAthleteIds.push(aid);
        lines.push(
          `• [DEMO DATA] ${a.fullName} (Age ${a.age}, ${a.preferredSport}, ${a.area}) — ${a.experienceLevel} · Goal: ${a.trainingGoals}`
        );
      }
    }
  }

  if (wantsCoaches || (!wantsFacilities && !wantsOpps && !wantsAthletes)) {
    const matchedCoaches = catalog.coaches
      .filter((c) => {
        if (wantsFootball && !wantsAthletics && c.sport !== 'Football') return false;
        if (wantsAthletics && !wantsFootball && c.sport !== 'Athletics') return false;
        if (q.includes('academ') && c.listingType !== 'academy') return false;
        if (q.includes('beginner') && c.experienceLevelsServed && !c.experienceLevelsServed.includes('Beginner')) return false;
        if (budgetLimit > 0 && c.monthlyFee > budgetLimit) return false;
        return true;
      })
      .slice(0, 5);

    if (matchedCoaches.length > 0) {
      lines.push('Coaches & Academies in Ahmedabad:');
      for (const c of matchedCoaches) {
        matchedCoachIds.push(c.id);
        const tag = isDemoEntity(c) ? '[DEMO DATA] ' : '[VERIFIED] ';
        lines.push(`• ${tag}${c.name} (${c.sport} ${c.listingType}, ${c.area}) — ₹${c.monthlyFee.toLocaleString('en-IN')}/mo · ${c.timings[0] || ''}`);
      }
    }
  }

  if (lines.length === 0) {
    return {
      reply:
        'No matching listings were found for those exact constraints in the currently active SportBridge AI catalog. Try broadening your sport, area, or budget filter.',
      matchedCoachIds: [],
      matchedFacilityIds: [],
      matchedOpportunityIds: [],
      matchedAthleteIds: [],
    };
  }

  lines.push(
    '\n[Offline Catalog Search] Entries tagged [DEMO DATA] are fictional demonstration samples; verified listings are tagged [VERIFIED].'
  );
  return {
    reply: lines.join('\n'),
    matchedCoachIds,
    matchedFacilityIds,
    matchedOpportunityIds,
    matchedAthleteIds,
  };
}
