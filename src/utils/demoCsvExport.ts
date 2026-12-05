import { matchesOpportunityGroup } from '../pages/OpportunitiesPage';
import type {
  AthleteProfile,
  CoachOrAcademy,
  Facility,
  Opportunity,
} from '../types/sportbridge';

export const DEMO_CSV_FILENAME = 'sportbridge-demo-data-61-records.csv';

export const DEMO_CSV_HEADERS = [
  'Record ID',
  'Record Name',
  'Category',
  'Sport',
  'Location',
  'Age Group',
  'Experience Level',
  'Monthly Fees',
  'Opportunity Type',
  'Gender Eligibility',
  'Description',
  'Demo Data Status',
] as const;

export type DemoExportCategoryName =
  | 'Football Academies'
  | 'Football Coaches'
  | 'Football Facilities'
  | 'Athletics Coaches'
  | 'Athletics Facilities'
  | 'Competitions & Trials'
  | 'Scholarships & Training Camps'
  | 'Athlete Profiles';

export interface DemoCsvRow {
  recordId: string;
  recordName: string;
  category: DemoExportCategoryName;
  sport: string;
  location: string;
  ageGroup: string;
  experienceLevel: string;
  monthlyFees: string;
  opportunityType: string;
  genderEligibility: string;
  description: string;
  demoDataStatus: 'DEMO DATA';
}

export interface DemoCsvExportSummary {
  rows: DemoCsvRow[];
  csvContent: string;
  totalRecords: number;
  categoryCounts: Array<{
    category: DemoExportCategoryName;
    count: number;
  }>;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function isDemoCoachOrFacilityOrOpp(record: {
  isDemo?: boolean;
  isSampleDemo?: boolean;
  dataType?: string;
  verificationStatus?: string;
}): boolean {
  return (
    record.isDemo === true ||
    record.isSampleDemo === true ||
    record.dataType === 'DEMO' ||
    record.verificationStatus === 'sample_demo'
  );
}

function isDemoAthlete(athlete: AthleteProfile): boolean {
  return athlete.isDemo === true || athlete.dataType === 'DEMO';
}

function extractOpportunityAgeGroup(eligibility: string): string {
  const ageMatches = eligibility.match(/U-\d+/g) || [];
  const agedRange = eligibility.match(/aged\s+\d+\s*[–-]\s*\d+/i);
  const parts: string[] = [];

  if (ageMatches.length > 0) {
    parts.push(...Array.from(new Set(ageMatches)));
  }
  if (/Senior/i.test(eligibility)) {
    parts.push('Senior');
  }
  if (/\bCollege\s+(?:and|&|athletes)\b/i.test(eligibility) && !parts.includes('College')) {
    parts.push('College');
  }
  if (agedRange) {
    const normalizedRange = agedRange[0].replace(/^aged\s+/i, 'Aged ');
    if (!parts.includes(normalizedRange)) {
      parts.push(normalizedRange);
    }
  }

  return parts.length > 0 ? parts.join(', ') : 'Not specified';
}

function deriveCoachGenderEligibility(coach: CoachOrAcademy): string {
  const combined = `${coach.specialisations?.join(' ') || ''} ${coach.programmes.join(' ')} ${coach.description}`;
  if (/girls\s*&\s*co-ed/i.test(combined)) {
    return 'Girls & Co-Ed';
  }
  return 'Not specified';
}

export function buildDemoDatasetCsvExport({
  demoCoaches,
  demoFacilities,
  demoOpportunities,
  demoAthleteProfiles,
}: {
  demoCoaches: CoachOrAcademy[];
  demoFacilities: Facility[];
  demoOpportunities: Opportunity[];
  demoAthleteProfiles: AthleteProfile[];
}): DemoCsvExportSummary {
  const filteredCoaches = demoCoaches.filter(isDemoCoachOrFacilityOrOpp);
  const filteredFacilities = demoFacilities.filter(isDemoCoachOrFacilityOrOpp);
  const filteredOpportunities = demoOpportunities.filter(isDemoCoachOrFacilityOrOpp);
  const filteredAthletes = demoAthleteProfiles.filter(isDemoAthlete);

  const footballAcademies = filteredCoaches.filter(
    (c) => c.sport === 'Football' && c.listingType === 'academy'
  );
  const footballCoaches = filteredCoaches.filter(
    (c) => c.sport === 'Football' && c.listingType === 'coach'
  );
  const footballFacilities = filteredFacilities.filter((f) => f.sport === 'Football');
  const athleticsCoaches = filteredCoaches.filter(
    (c) => c.sport === 'Athletics' && c.listingType === 'coach'
  );
  const athleticsFacilities = filteredFacilities.filter((f) => f.sport === 'Athletics');
  const competitionsAndTrials = filteredOpportunities.filter((o) =>
    matchesOpportunityGroup(o, 'competitions_trials')
  );
  const scholarshipsAndCamps = filteredOpportunities.filter((o) =>
    matchesOpportunityGroup(o, 'scholarships_camps')
  );

  const mapCoachOrAcademy = (
    c: CoachOrAcademy,
    category: 'Football Academies' | 'Football Coaches' | 'Athletics Coaches'
  ): DemoCsvRow => {
    const detailParts = [
      c.description,
      `Address: ${c.address || `${c.area}, ${c.city}`}`,
      `Experience: ${c.experienceYears} years`,
      `Qualifications: ${c.qualifications}`,
      `Programmes: ${c.programmes.join('; ')}`,
      `Skill Levels: ${c.skillLevelsServed.join(', ')}`,
      `Timings: ${c.timings.join(', ')}`,
    ];
    return {
      recordId: c.id,
      recordName: c.name,
      category,
      sport: c.sport,
      location: `${c.area}, ${c.city}`,
      ageGroup: c.ageGroups?.join(', ') || 'Not specified',
      experienceLevel:
        c.experienceLevelsServed?.join(', ') ||
        c.skillLevelsServed.join(', ') ||
        'Not specified',
      monthlyFees: String(c.monthlyFee),
      opportunityType:
        c.coachingCategory || (c.listingType === 'academy' ? 'Academy' : 'Coach'),
      genderEligibility: deriveCoachGenderEligibility(c),
      description: detailParts.join(' | '),
      demoDataStatus: 'DEMO DATA',
    };
  };

  const mapFacility = (
    f: Facility,
    category: 'Football Facilities' | 'Athletics Facilities'
  ): DemoCsvRow => {
    const detailParts = [
      f.description,
      `Address: ${f.address}`,
      `Pricing: ${f.pricingLabel}`,
      `Timings: ${f.timings}`,
      `Amenities: ${f.amenities.join(', ')}`,
    ];
    return {
      recordId: f.id,
      recordName: f.name,
      category,
      sport: f.sport,
      location: `${f.area}, ${f.city}`,
      ageGroup: 'Not specified',
      experienceLevel: 'Not specified',
      monthlyFees: String(f.priceAmount),
      opportunityType: f.facilityType,
      genderEligibility: 'Not specified',
      description: detailParts.join(' | '),
      demoDataStatus: 'DEMO DATA',
    };
  };

  const mapOpportunity = (
    o: Opportunity,
    category: 'Competitions & Trials' | 'Scholarships & Training Camps'
  ): DemoCsvRow => {
    const detailParts = [
      `Eligibility: ${o.eligibility}`,
      `Fees: ${o.fees}`,
      `Event Date: ${o.eventDate}`,
      `Registration Deadline: ${o.registrationDeadline}`,
      `Organiser: ${o.organiser}`,
      `Venue: ${o.venue}`,
      `Application Instructions: ${o.applicationInstructions}`,
    ];
    return {
      recordId: o.id,
      recordName: o.eventName,
      category,
      sport: o.sport,
      location: `${o.area}, ${o.city}`,
      ageGroup: extractOpportunityAgeGroup(o.eligibility),
      experienceLevel: 'Not specified',
      monthlyFees: '',
      opportunityType: o.category,
      genderEligibility: 'Not specified',
      description: detailParts.join(' | '),
      demoDataStatus: 'DEMO DATA',
    };
  };

  const mapAthlete = (a: AthleteProfile): DemoCsvRow => {
    const detailParts = [
      `Training Goals: ${a.trainingGoals}`,
      `Skill Level: ${a.skillLevel}`,
      `Monthly Budget: ₹${a.monthlyBudget}`,
      `Preferred Timings: ${a.preferredTimings}`,
      ...(a.previousAchievements ? [`Achievements: ${a.previousAchievements}`] : []),
    ];
    return {
      recordId: a.id || a.userId,
      recordName: a.fullName,
      category: 'Athlete Profiles',
      sport: a.preferredSport,
      location: `${a.area}, ${a.city}`,
      ageGroup: `Age ${a.age} (${a.isUnder18 ? 'U-18 Youth' : '18+ Adult'})`,
      experienceLevel: a.experienceLevel,
      monthlyFees: '',
      opportunityType: 'Not applicable',
      genderEligibility: 'Not specified',
      description: detailParts.join(' | '),
      demoDataStatus: 'DEMO DATA',
    };
  };

  const rows: DemoCsvRow[] = [
    ...footballAcademies.map((c) => mapCoachOrAcademy(c, 'Football Academies')),
    ...footballCoaches.map((c) => mapCoachOrAcademy(c, 'Football Coaches')),
    ...footballFacilities.map((f) => mapFacility(f, 'Football Facilities')),
    ...athleticsCoaches.map((c) => mapCoachOrAcademy(c, 'Athletics Coaches')),
    ...athleticsFacilities.map((f) => mapFacility(f, 'Athletics Facilities')),
    ...competitionsAndTrials.map((o) => mapOpportunity(o, 'Competitions & Trials')),
    ...scholarshipsAndCamps.map((o) => mapOpportunity(o, 'Scholarships & Training Camps')),
    ...filteredAthletes.map(mapAthlete),
  ];

  const csvLines = [
    DEMO_CSV_HEADERS.map(escapeCsvCell).join(','),
    ...rows.map((r) =>
      [
        r.recordId,
        r.recordName,
        r.category,
        r.sport,
        r.location,
        r.ageGroup,
        r.experienceLevel,
        r.monthlyFees,
        r.opportunityType,
        r.genderEligibility,
        r.description,
        r.demoDataStatus,
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  // Include UTF-8 BOM so Microsoft Power BI Desktop and Excel detect ₹ and en-dashes cleanly
  const csvContent = `\uFEFF${csvLines.join('\r\n')}\r\n`;

  const categoryCounts: DemoCsvExportSummary['categoryCounts'] = [
    { category: 'Football Academies', count: footballAcademies.length },
    { category: 'Football Coaches', count: footballCoaches.length },
    { category: 'Football Facilities', count: footballFacilities.length },
    { category: 'Athletics Coaches', count: athleticsCoaches.length },
    { category: 'Athletics Facilities', count: athleticsFacilities.length },
    { category: 'Competitions & Trials', count: competitionsAndTrials.length },
    { category: 'Scholarships & Training Camps', count: scholarshipsAndCamps.length },
    { category: 'Athlete Profiles', count: filteredAthletes.length },
  ];

  return {
    rows,
    csvContent,
    totalRecords: rows.length,
    categoryCounts,
  };
}

export function triggerDemoCsvDownload(
  csvContent: string,
  filename: string = DEMO_CSV_FILENAME
): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
