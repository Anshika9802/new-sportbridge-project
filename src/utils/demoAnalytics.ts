import { matchesOpportunityGroup } from '../pages/OpportunitiesPage';
import type {
  AthleteProfile,
  CoachOrAcademy,
  Facility,
  Opportunity,
} from '../types/sportbridge';

export const POWER_BI_EMBED_PLACEHOLDER =
  'https://app.powerbi.com/view?r=YOUR_POWER_BI_EMBED_TOKEN';

export const ANALYTICS_PDF_REPORT_URL =
  'https://anshika9802.github.io/new-sportbridge-project/reports/SportBridge_AI_Analytics.pdf';

export interface DistributionRow {
  key: string;
  label: string;
  count: number;
  percentage: number;
  footballCount?: number;
  athleticsCount?: number;
}

export interface DemoDatasetAnalytics {
  totalDemoRecords: number;
  totalCoachesAndAcademies: number;
  totalFacilities: number;
  totalOpportunities: number;
  totalAthleteProfiles: number;
  footballOpportunitiesCount: number;
  athleticsOpportunitiesCount: number;
  footballTotalRecordsCount: number;
  athleticsTotalRecordsCount: number;
  freeOpportunitiesCount: number;
  uniqueAreasCount: number;
  opportunityCategoryDistribution: DistributionRow[];
  datasetCategoryDistribution: DistributionRow[];
  locationDistributionByScope: {
    all: DistributionRow[];
    opportunities: DistributionRow[];
    football: DistributionRow[];
    athletics: DistributionRow[];
  };
}

function buildDistributionRows(
  buckets: Map<string, { label: string; count: number; footballCount: number; athleticsCount: number }>,
  denominator: number
): DistributionRow[] {
  return Array.from(buckets.entries())
    .map(([key, val]) => ({
      key,
      label: val.label,
      count: val.count,
      percentage: denominator > 0 ? Math.round((val.count / denominator) * 1000) / 10 : 0,
      footballCount: val.footballCount,
      athleticsCount: val.athleticsCount,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function computeDemoDatasetAnalytics({
  demoCoaches,
  demoFacilities,
  demoOpportunities,
  demoAthleteProfiles,
}: {
  demoCoaches: CoachOrAcademy[];
  demoFacilities: Facility[];
  demoOpportunities: Opportunity[];
  demoAthleteProfiles: AthleteProfile[];
}): DemoDatasetAnalytics {
  const totalDemoRecords =
    demoCoaches.length +
    demoFacilities.length +
    demoOpportunities.length +
    demoAthleteProfiles.length;

  const footballOpportunitiesCount = demoOpportunities.filter(
    (o) => o.sport === 'Football'
  ).length;
  const athleticsOpportunitiesCount = demoOpportunities.filter(
    (o) => o.sport === 'Athletics'
  ).length;
  const freeOpportunitiesCount = demoOpportunities.filter(
    (o) => (o.feeAmount ?? 0) === 0
  ).length;

  const footballTotalRecordsCount =
    demoCoaches.filter((c) => c.sport === 'Football').length +
    demoFacilities.filter((f) => f.sport === 'Football' || f.sport === 'Both').length +
    footballOpportunitiesCount +
    demoAthleteProfiles.filter((a) => a.preferredSport === 'Football').length;

  const athleticsTotalRecordsCount =
    demoCoaches.filter((c) => c.sport === 'Athletics').length +
    demoFacilities.filter((f) => f.sport === 'Athletics' || f.sport === 'Both').length +
    athleticsOpportunitiesCount +
    demoAthleteProfiles.filter((a) => a.preferredSport === 'Athletics').length;

  // 1. Opportunity Event Category Distribution (across demoOpportunities, e.g., Trial, Tournament, Competition, Scholarship, Camp, Talent Identification)
  const oppCatMap = new Map<
    string,
    { label: string; count: number; footballCount: number; athleticsCount: number }
  >();
  for (const opp of demoOpportunities) {
    const key = opp.category;
    const prev = oppCatMap.get(key) || {
      label: opp.category,
      count: 0,
      footballCount: 0,
      athleticsCount: 0,
    };
    prev.count += 1;
    if (opp.sport === 'Football') prev.footballCount += 1;
    if (opp.sport === 'Athletics') prev.athleticsCount += 1;
    oppCatMap.set(key, prev);
  }
  const opportunityCategoryDistribution = buildDistributionRows(
    oppCatMap,
    demoOpportunities.length
  );

  // 2. Full 8-Category Dataset Distribution (across all 61 demo records)
  const footballAcademies = demoCoaches.filter(
    (c) => c.sport === 'Football' && c.listingType === 'academy'
  ).length;
  const footballCoaches = demoCoaches.filter(
    (c) => c.sport === 'Football' && c.listingType === 'coach'
  ).length;
  const footballFacilities = demoFacilities.filter((f) => f.sport === 'Football').length;
  const athleticsCoaches = demoCoaches.filter(
    (c) => c.sport === 'Athletics' && c.listingType === 'coach'
  ).length;
  const athleticsFacilities = demoFacilities.filter((f) => f.sport === 'Athletics').length;
  const compTrials = demoOpportunities.filter((o) =>
    matchesOpportunityGroup(o, 'competitions_trials')
  );
  const scholarshipsCamps = demoOpportunities.filter((o) =>
    matchesOpportunityGroup(o, 'scholarships_camps')
  );
  const footballAthletes = demoAthleteProfiles.filter(
    (a) => a.preferredSport === 'Football'
  ).length;
  const athleticsAthletes = demoAthleteProfiles.filter(
    (a) => a.preferredSport === 'Athletics'
  ).length;

  const datasetCategoryRaw: Array<{
    key: string;
    label: string;
    count: number;
    footballCount: number;
    athleticsCount: number;
  }> = [
    {
      key: 'athlete_profiles',
      label: 'Athlete Profiles',
      count: demoAthleteProfiles.length,
      footballCount: footballAthletes,
      athleticsCount: athleticsAthletes,
    },
    {
      key: 'football_coaches',
      label: 'Football Coaches',
      count: footballCoaches,
      footballCount: footballCoaches,
      athleticsCount: 0,
    },
    {
      key: 'athletics_coaches',
      label: 'Athletics Coaches',
      count: athleticsCoaches,
      footballCount: 0,
      athleticsCount: athleticsCoaches,
    },
    {
      key: 'competitions_trials',
      label: 'Competitions & Trials',
      count: compTrials.length,
      footballCount: compTrials.filter((o) => o.sport === 'Football').length,
      athleticsCount: compTrials.filter((o) => o.sport === 'Athletics').length,
    },
    {
      key: 'football_academies',
      label: 'Football Academies',
      count: footballAcademies,
      footballCount: footballAcademies,
      athleticsCount: 0,
    },
    {
      key: 'football_facilities',
      label: 'Football Facilities',
      count: footballFacilities,
      footballCount: footballFacilities,
      athleticsCount: 0,
    },
    {
      key: 'athletics_facilities',
      label: 'Athletics Facilities',
      count: athleticsFacilities,
      footballCount: 0,
      athleticsCount: athleticsFacilities,
    },
    {
      key: 'scholarships_camps',
      label: 'Scholarships & Training Camps',
      count: scholarshipsCamps.length,
      footballCount: scholarshipsCamps.filter((o) => o.sport === 'Football').length,
      athleticsCount: scholarshipsCamps.filter((o) => o.sport === 'Athletics').length,
    },
  ];

  const datasetCategoryDistribution: DistributionRow[] = datasetCategoryRaw
    .map((row) => ({
      ...row,
      percentage:
        totalDemoRecords > 0
          ? Math.round((row.count / totalDemoRecords) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  // 3. Location Distribution across Ahmedabad neighbourhoods
  const allAreasBuckets = new Map<
    string,
    { label: string; count: number; footballCount: number; athleticsCount: number }
  >();
  const oppAreasBuckets = new Map<
    string,
    { label: string; count: number; footballCount: number; athleticsCount: number }
  >();
  const fbAreasBuckets = new Map<
    string,
    { label: string; count: number; footballCount: number; athleticsCount: number }
  >();
  const athAreasBuckets = new Map<
    string,
    { label: string; count: number; footballCount: number; athleticsCount: number }
  >();

  const bump = (
    map: Map<
      string,
      { label: string; count: number; footballCount: number; athleticsCount: number }
    >,
    areaName: string,
    sport: 'Football' | 'Athletics' | 'Both'
  ) => {
    const cleanArea = areaName.trim() || 'Other Ahmedabad';
    const prev = map.get(cleanArea) || {
      label: cleanArea,
      count: 0,
      footballCount: 0,
      athleticsCount: 0,
    };
    prev.count += 1;
    if (sport === 'Football' || sport === 'Both') prev.footballCount += 1;
    if (sport === 'Athletics' || sport === 'Both') prev.athleticsCount += 1;
    map.set(cleanArea, prev);
  };

  for (const c of demoCoaches) {
    bump(allAreasBuckets, c.area, c.sport);
    if (c.sport === 'Football') bump(fbAreasBuckets, c.area, 'Football');
    if (c.sport === 'Athletics') bump(athAreasBuckets, c.area, 'Athletics');
  }
  for (const f of demoFacilities) {
    bump(allAreasBuckets, f.area, f.sport);
    if (f.sport === 'Football' || f.sport === 'Both') bump(fbAreasBuckets, f.area, 'Football');
    if (f.sport === 'Athletics' || f.sport === 'Both') bump(athAreasBuckets, f.area, 'Athletics');
  }
  for (const o of demoOpportunities) {
    bump(allAreasBuckets, o.area, o.sport);
    bump(oppAreasBuckets, o.area, o.sport);
    if (o.sport === 'Football') bump(fbAreasBuckets, o.area, 'Football');
    if (o.sport === 'Athletics') bump(athAreasBuckets, o.area, 'Athletics');
  }
  for (const a of demoAthleteProfiles) {
    bump(allAreasBuckets, a.area, a.preferredSport);
    if (a.preferredSport === 'Football') bump(fbAreasBuckets, a.area, 'Football');
    if (a.preferredSport === 'Athletics') bump(athAreasBuckets, a.area, 'Athletics');
  }

  return {
    totalDemoRecords,
    totalCoachesAndAcademies: demoCoaches.length,
    totalFacilities: demoFacilities.length,
    totalOpportunities: demoOpportunities.length,
    totalAthleteProfiles: demoAthleteProfiles.length,
    footballOpportunitiesCount,
    athleticsOpportunitiesCount,
    footballTotalRecordsCount,
    athleticsTotalRecordsCount,
    freeOpportunitiesCount,
    uniqueAreasCount: allAreasBuckets.size,
    opportunityCategoryDistribution,
    datasetCategoryDistribution,
    locationDistributionByScope: {
      all: buildDistributionRows(allAreasBuckets, totalDemoRecords),
      opportunities: buildDistributionRows(oppAreasBuckets, demoOpportunities.length),
      football: buildDistributionRows(fbAreasBuckets, footballTotalRecordsCount),
      athletics: buildDistributionRows(athAreasBuckets, athleticsTotalRecordsCount),
    },
  };
}

export function validatePowerBiEmbedUrl(rawInput: string): {
  valid: boolean;
  url?: string;
  error?: string;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Enter a Power BI embed URL starting with https://app.powerbi.com/...',
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'Invalid URL format. Expected https://app.powerbi.com/view?r=... or reportEmbed URL.',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      error: 'Security check: Only HTTPS embed URLs are permitted.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const isOfficialPowerBiHost =
    host === 'app.powerbi.com' ||
    host.endsWith('.powerbi.com') ||
    host.endsWith('.powerbigov.us') ||
    host.endsWith('.fabric.microsoft.com');

  if (!isOfficialPowerBiHost) {
    return {
      valid: false,
      error:
        'Please provide a valid Microsoft Power BI embed URL (app.powerbi.com, *.powerbigov.us, or *.fabric.microsoft.com).',
    };
  }

  return { valid: true, url: parsed.toString() };
}
