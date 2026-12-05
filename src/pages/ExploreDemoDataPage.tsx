import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FlaskConical,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Trophy,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ListingMedia } from '../components/ListingMedia';
import { matchesOpportunityGroup } from './OpportunitiesPage';
import {
  AHMEDABAD_AREAS,
  type AppRoute,
  type AthleteProfile,
  type CoachOrAcademy,
  type Facility,
  type Opportunity,
} from '../types/sportbridge';
import {
  buildDemoDatasetCsvExport,
  DEMO_CSV_FILENAME,
  triggerDemoCsvDownload,
} from '../utils/demoCsvExport';

export type DemoCategoryKey =
  | 'all'
  | 'football_academies'
  | 'football_coaches'
  | 'football_facilities'
  | 'athletics_coaches'
  | 'athletics_facilities'
  | 'competitions_trials'
  | 'scholarships_camps'
  | 'athlete_profiles';

type DemoCategoryCardMeta = {
  key: Exclude<DemoCategoryKey, 'all'>;
  title: string;
  subtitle: string;
  fixedSport?: 'Football' | 'Athletics';
  icon: typeof Building2;
};

const CATEGORY_METADATA: DemoCategoryCardMeta[] = [
  {
    key: 'football_academies',
    title: 'Football Academies',
    subtitle: 'Grassroots & AIFF-pathway academy centres in Ahmedabad',
    fixedSport: 'Football',
    icon: Building2,
  },
  {
    key: 'football_coaches',
    title: 'Football Coaches',
    subtitle: 'Independent technical, tactical & goalkeeper coaches',
    fixedSport: 'Football',
    icon: Users,
  },
  {
    key: 'football_facilities',
    title: 'Football Facilities',
    subtitle: 'Artificial turfs & natural grass grounds across Ahmedabad',
    fixedSport: 'Football',
    icon: MapPin,
  },
  {
    key: 'athletics_coaches',
    title: 'Athletics Coaches',
    subtitle: 'Sprint mechanics, middle-distance, jumps & throws coaches',
    fixedSport: 'Athletics',
    icon: Users,
  },
  {
    key: 'athletics_facilities',
    title: 'Athletics Facilities',
    subtitle: '400m synthetic tracks & conditioning centres',
    fixedSport: 'Athletics',
    icon: MapPin,
  },
  {
    key: 'competitions_trials',
    title: 'Competitions & Trials',
    subtitle: 'Selection trials, tournaments & track invitationals',
    icon: Trophy,
  },
  {
    key: 'scholarships_camps',
    title: 'Scholarships & Training Camps',
    subtitle: 'Tuition scholarships, camps & talent ID programmes',
    icon: Award,
  },
  {
    key: 'athlete_profiles',
    title: 'Athlete Profiles',
    subtitle: 'Fictional Football & Athletics athlete talent profiles',
    icon: UserCheck,
  },
];

interface ExploreDemoDataPageProps {
  demoCoaches: CoachOrAcademy[];
  demoFacilities: Facility[];
  demoOpportunities: Opportunity[];
  demoAthleteProfiles: AthleteProfile[];
  loadingCatalog?: boolean;
  onNavigate?: (route: AppRoute) => void;
}

type SelectedReadOnlyRecord =
  | { kind: 'coach'; data: CoachOrAcademy }
  | { kind: 'facility'; data: Facility }
  | { kind: 'opportunity'; data: Opportunity }
  | { kind: 'athlete'; data: AthleteProfile };

function DemoDataBadge() {
  return (
    <span
      title="Fictional sample data record for demonstration purposes (read-only)."
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300 bg-amber-100 text-amber-950 text-[11px] font-bold tracking-wide whitespace-nowrap shrink-0"
    >
      <FlaskConical className="w-3 h-3 text-amber-800 shrink-0" />
      <span>DEMO DATA</span>
    </span>
  );
}

export function ExploreDemoDataPage({
  demoCoaches,
  demoFacilities,
  demoOpportunities,
  demoAthleteProfiles,
  loadingCatalog = false,
  onNavigate,
}: ExploreDemoDataPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<DemoCategoryKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<'All' | 'Football' | 'Athletics'>('All');
  const [areaFilter, setAreaFilter] = useState<string>('All');
  const [detailModalRecord, setDetailModalRecord] = useState<SelectedReadOnlyRecord | null>(null);
  const [exportStatusMessage, setExportStatusMessage] = useState<string>('');
  const recordsSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!detailModalRecord) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetailModalRecord(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailModalRecord]);

  // Split existing demo records cleanly into the 8 requested categories without altering records
  const groupedDemoRecords = useMemo(() => {
    return {
      football_academies: demoCoaches.filter(
        (c) => c.sport === 'Football' && c.listingType === 'academy'
      ),
      football_coaches: demoCoaches.filter(
        (c) => c.sport === 'Football' && c.listingType === 'coach'
      ),
      football_facilities: demoFacilities.filter((f) => f.sport === 'Football'),
      athletics_coaches: demoCoaches.filter(
        (c) => c.sport === 'Athletics' && c.listingType === 'coach'
      ),
      athletics_facilities: demoFacilities.filter((f) => f.sport === 'Athletics'),
      competitions_trials: demoOpportunities.filter((o) =>
        matchesOpportunityGroup(o, 'competitions_trials')
      ),
      scholarships_camps: demoOpportunities.filter((o) =>
        matchesOpportunityGroup(o, 'scholarships_camps')
      ),
      athlete_profiles: demoAthleteProfiles,
    };
  }, [demoCoaches, demoFacilities, demoOpportunities, demoAthleteProfiles]);

  const csvExport = useMemo(
    () =>
      buildDemoDatasetCsvExport({
        demoCoaches,
        demoFacilities,
        demoOpportunities,
        demoAthleteProfiles,
      }),
    [demoCoaches, demoFacilities, demoOpportunities, demoAthleteProfiles]
  );

  const totalRecords =
    groupedDemoRecords.football_academies.length +
    groupedDemoRecords.football_coaches.length +
    groupedDemoRecords.football_facilities.length +
    groupedDemoRecords.athletics_coaches.length +
    groupedDemoRecords.athletics_facilities.length +
    groupedDemoRecords.competitions_trials.length +
    groupedDemoRecords.scholarships_camps.length +
    groupedDemoRecords.athlete_profiles.length;

  const activeCategoryMeta = CATEGORY_METADATA.find((c) => c.key === selectedCategory);
  const effectiveSportFilter: 'All' | 'Football' | 'Athletics' =
    activeCategoryMeta?.fixedSport || sportFilter;
  const isSportFilterApplicable = !activeCategoryMeta?.fixedSport;

  const handleSelectCategory = (key: DemoCategoryKey) => {
    setSelectedCategory(key);
    const meta = CATEGORY_METADATA.find((c) => c.key === key);
    if (meta?.fixedSport) {
      setSportFilter('All');
    }
    if (key !== 'all' && recordsSectionRef.current) {
      recordsSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSportFilter('All');
    setAreaFilter('All');
  };

  const q = searchQuery.trim().toLowerCase();

  const visibleCoachesAndAcademies = useMemo(() => {
    const items: Array<{ categoryLabel: string; item: CoachOrAcademy }> = [];
    if (selectedCategory === 'all' || selectedCategory === 'football_academies') {
      groupedDemoRecords.football_academies.forEach((item) =>
        items.push({ categoryLabel: 'Football Academy', item })
      );
    }
    if (selectedCategory === 'all' || selectedCategory === 'football_coaches') {
      groupedDemoRecords.football_coaches.forEach((item) =>
        items.push({ categoryLabel: 'Football Coach', item })
      );
    }
    if (selectedCategory === 'all' || selectedCategory === 'athletics_coaches') {
      groupedDemoRecords.athletics_coaches.forEach((item) =>
        items.push({ categoryLabel: 'Athletics Coach', item })
      );
    }

    return items.filter(({ item }) => {
      if (effectiveSportFilter !== 'All' && item.sport !== effectiveSportFilter) return false;
      if (areaFilter !== 'All' && item.area !== areaFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.area} ${item.sport} ${item.listingType} ${item.coachingCategory || ''} ${item.qualifications} ${(item.specialisations || []).join(' ')} ${item.programmes.join(' ')} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [groupedDemoRecords, selectedCategory, effectiveSportFilter, areaFilter, q]);

  const visibleFacilities = useMemo(() => {
    const items: Array<{ categoryLabel: string; item: Facility }> = [];
    if (selectedCategory === 'all' || selectedCategory === 'football_facilities') {
      groupedDemoRecords.football_facilities.forEach((item) =>
        items.push({ categoryLabel: 'Football Facility', item })
      );
    }
    if (selectedCategory === 'all' || selectedCategory === 'athletics_facilities') {
      groupedDemoRecords.athletics_facilities.forEach((item) =>
        items.push({ categoryLabel: 'Athletics Facility', item })
      );
    }

    return items.filter(({ item }) => {
      if (effectiveSportFilter !== 'All' && item.sport !== effectiveSportFilter && item.sport !== 'Both') {
        return false;
      }
      if (areaFilter !== 'All' && item.area !== areaFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.facilityType} ${item.area} ${item.sport} ${item.amenities.join(' ')} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [groupedDemoRecords, selectedCategory, effectiveSportFilter, areaFilter, q]);

  const visibleOpportunities = useMemo(() => {
    const items: Array<{ categoryLabel: string; item: Opportunity }> = [];
    if (selectedCategory === 'all' || selectedCategory === 'competitions_trials') {
      groupedDemoRecords.competitions_trials.forEach((item) =>
        items.push({ categoryLabel: 'Competition & Trial', item })
      );
    }
    if (selectedCategory === 'all' || selectedCategory === 'scholarships_camps') {
      groupedDemoRecords.scholarships_camps.forEach((item) =>
        items.push({ categoryLabel: 'Scholarship & Camp', item })
      );
    }

    return items.filter(({ item }) => {
      if (effectiveSportFilter !== 'All' && item.sport !== effectiveSportFilter) return false;
      if (areaFilter !== 'All' && item.area !== areaFilter) return false;
      if (q) {
        const hay = `${item.eventName} ${item.category} ${item.sport} ${item.organiser} ${item.venue} ${item.area} ${item.eligibility}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [groupedDemoRecords, selectedCategory, effectiveSportFilter, areaFilter, q]);

  const visibleAthletes = useMemo(() => {
    if (selectedCategory !== 'all' && selectedCategory !== 'athlete_profiles') return [];
    return groupedDemoRecords.athlete_profiles.filter((athlete) => {
      if (effectiveSportFilter !== 'All' && athlete.preferredSport !== effectiveSportFilter) {
        return false;
      }
      if (areaFilter !== 'All' && athlete.area !== areaFilter) return false;
      if (q) {
        const hay = `${athlete.fullName} ${athlete.preferredSport} ${athlete.area} ${athlete.experienceLevel} ${athlete.skillLevel} ${athlete.trainingGoals} ${athlete.previousAchievements || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [groupedDemoRecords.athlete_profiles, selectedCategory, effectiveSportFilter, areaFilter, q]);

  const totalMatchingCount =
    visibleCoachesAndAcademies.length +
    visibleFacilities.length +
    visibleOpportunities.length +
    visibleAthletes.length;

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Page Header */}
        <section className="bg-[#0B162C] text-white rounded-2xl p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-amber-300/60 bg-amber-400/20 text-amber-200 text-xs font-bold tracking-wide uppercase">
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>DEMO DATA · PUBLIC READ-ONLY SHOWCASE</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/15 bg-white/10 text-slate-200 text-xs font-medium">
                  <Lock className="w-3.5 h-3.5 text-[#00E676]" />
                  <span>No Login Required</span>
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
                Explore Demo Data
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Inspect all <strong className="text-white tabular-nums">{totalRecords}</strong> fictional sample records seeded across 8 Ahmedabad Football &amp; Athletics categories. Select any category below to filter records in read-only mode.
              </p>
            </div>

            <div className="bg-white/10 border border-white/15 rounded-xl p-5 shrink-0 min-w-[210px] space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Total Demo Dataset
                </p>
                <p className="mt-1 font-mono-tabular text-4xl font-bold text-[#00E676] tabular-nums">
                  {totalRecords}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Records across 8 categories
                </p>
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerDemoCsvDownload(csvExport.csvContent);
                    const summary = csvExport.categoryCounts
                      .map((c) => `${c.category}: ${c.count}`)
                      .join(' · ');
                    setExportStatusMessage(
                      `Exported ${csvExport.totalRecords} DEMO DATA records to ${DEMO_CSV_FILENAME} (${summary}).`
                    );
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#00E676] text-[#0B162C] text-xs font-bold rounded-lg hover:bg-[#1ef08a] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV for Power BI ({csvExport.totalRecords})</span>
                </button>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('analytics')}
                    className="w-full px-3 py-2 border border-white/20 bg-white/10 text-white text-xs font-semibold rounded-lg hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Sports Opportunity Analytics →
                  </button>
                )}
              </div>
            </div>
          </div>

          {exportStatusMessage && (
            <div
              role="status"
              className="mt-4 bg-emerald-950/70 border border-emerald-400/50 text-emerald-100 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <span className="inline-flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#00E676] shrink-0 mt-0.5" />
                <span>{exportStatusMessage}</span>
              </span>
              <a
                href={`${import.meta.env.BASE_URL}${DEMO_CSV_FILENAME}`}
                download={DEMO_CSV_FILENAME}
                className="font-bold text-[#00E676] hover:underline whitespace-nowrap"
              >
                Direct CSV Download
              </a>
            </div>
          )}

          {/* Clear Fictional Data Disclaimer */}
          <div
            role="note"
            className="mt-6 bg-amber-50 border border-amber-300 text-amber-950 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm"
          >
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Fictional Data Disclaimer (Read-Only Access)</p>
              <p className="mt-0.5 text-amber-900 leading-relaxed">
                Demo Mode: All displayed records on this page are fictional sample data created for demonstration purposes. They do not represent verified real-world coaches, academies, venues, events, or athletes. Public visitors have read-only access and cannot edit, overwrite, or delete these records.
              </p>
            </div>
          </div>
        </section>

        {/* 8 Category Cards Grid */}
        <section aria-label="Demo Data Categories" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B162C]">
                Select a Demo Category (8 Categories · {totalRecords} Records)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Click any category card below to display its sample records, or view all {totalRecords} records together.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#0B162C] text-white border-[#0B162C]'
                  : 'bg-white text-[#0B162C] border-slate-300 hover:bg-slate-50'
              }`}
            >
              Show All Categories ({totalRecords})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CATEGORY_METADATA.map((cat) => {
              const Icon = cat.icon;
              const count = groupedDemoRecords[cat.key].length;
              const isSelected = selectedCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => handleSelectCategory(cat.key)}
                  aria-pressed={isSelected}
                  className={`text-left rounded-xl p-5 border transition-all flex flex-col justify-between gap-4 cursor-pointer ${
                    isSelected
                      ? 'bg-[#0B162C] text-white border-[#0B162C] shadow-md ring-2 ring-[#00E676]'
                      : 'bg-white text-[#0B162C] border-slate-200 hover:border-[#0B162C]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-lg ${
                          isSelected
                            ? 'bg-white/15 text-[#00E676]'
                            : 'bg-[#0B162C] text-[#00E676]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                            isSelected
                              ? 'border-amber-300/60 bg-amber-400/20 text-amber-200'
                              : 'border-amber-300 bg-amber-100 text-amber-950'
                          }`}
                        >
                          DEMO DATA
                        </span>
                        <span
                          className={`font-mono-tabular text-2xl font-bold tabular-nums ${
                            isSelected ? 'text-[#00E676]' : 'text-[#0B162C]'
                          }`}
                        >
                          {count}
                        </span>
                      </div>
                    </div>

                    <h3
                      className={`mt-3 text-base font-bold ${
                        isSelected ? 'text-white' : 'text-[#0B162C]'
                      }`}
                    >
                      {cat.title}
                    </h3>
                    <p
                      className={`mt-1 text-xs leading-relaxed ${
                        isSelected ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {cat.subtitle}
                    </p>
                  </div>

                  <span
                    className={`text-xs font-semibold ${
                      isSelected ? 'text-[#00E676]' : 'text-[#047857]'
                    }`}
                  >
                    {isSelected ? `Viewing ${count} records` : `View ${count} records →`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Search & Filter Bar */}
        <section
          ref={recordsSectionRef}
          aria-label="Search and filter demo records"
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 scroll-mt-20"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search demo records"
                placeholder="Search by name, event, area, qualification, or goal..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
              />
            </div>

            <div className="md:col-span-4">
              {isSportFilterApplicable ? (
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['All', 'Football', 'Athletics'] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSportFilter(sp)}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        sportFilter === sp ? 'bg-white text-[#0B162C] shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {sp === 'All' ? 'All Sports' : sp}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
                  <span>Sport Filter</span>
                  <span className="font-semibold text-[#0B162C]">
                    {activeCategoryMeta?.fixedSport} Only
                  </span>
                </div>
              )}
            </div>

            <div className="md:col-span-3">
              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                aria-label="Filter demo records by Ahmedabad location"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="All">All Ahmedabad Locations</option>
                {AHMEDABAD_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
            <span className="tabular-nums">
              Showing <strong className="text-[#0B162C]">{totalMatchingCount}</strong> matching{' '}
              {activeCategoryMeta ? activeCategoryMeta.title : 'Demo Records'} (of {totalRecords} total) · Read-Only
            </span>
            <div className="flex items-center gap-4">
              {selectedCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleSelectCategory('all')}
                  className="font-semibold text-[#047857] hover:underline cursor-pointer"
                >
                  View All 61 Records
                </button>
              )}
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-[#0B162C] hover:underline cursor-pointer"
              >
                Reset Search &amp; Filters
              </button>
            </div>
          </div>
        </section>

        {/* Filtered Demo Records Display */}
        {loadingCatalog ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 flex items-center justify-center gap-2.5 text-sm text-slate-600">
            <Loader2 className="w-5 h-5 animate-spin text-[#047857]" />
            <span>Loading all 61 demo records...</span>
          </div>
        ) : totalMatchingCount === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <h2 className="text-lg font-bold text-[#0B162C]">No matching demo records found</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Try clearing your search term, sport filter, or Ahmedabad location filter to inspect records in this category.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 bg-[#0B162C] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Clear Search &amp; Filters
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            {/* 1. Coaches & Academies */}
            {visibleCoachesAndAcademies.length > 0 && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold text-[#0B162C]">
                    {selectedCategory === 'football_academies'
                      ? 'Football Academies'
                      : selectedCategory === 'football_coaches'
                        ? 'Football Coaches'
                        : selectedCategory === 'athletics_coaches'
                          ? 'Athletics Coaches'
                          : 'Football Academies, Football Coaches & Athletics Coaches'}{' '}
                    ({visibleCoachesAndAcademies.length})
                  </h2>
                  <DemoDataBadge />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {visibleCoachesAndAcademies.map(({ categoryLabel, item }) => (
                    <article
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                    >
                      <ListingMedia
                        src={item.photoUrl}
                        alt={item.name}
                        sport={item.sport}
                        title={item.name}
                        className="h-44 w-full"
                      />
                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#047857]">
                              {categoryLabel}
                            </span>
                            <DemoDataBadge />
                          </div>

                          <h3 className="mt-2 text-lg font-bold text-[#0B162C]">{item.name}</h3>

                          <p className="mt-1 text-xs text-slate-600 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{item.area}, Ahmedabad</span>
                          </p>

                          <div className="mt-3 space-y-1 text-xs text-slate-600">
                            {item.coachingCategory && (
                              <p>
                                <span className="font-semibold text-[#0B162C]">Category:</span>{' '}
                                {item.coachingCategory}
                              </p>
                            )}
                            <p>
                              <span className="font-semibold text-[#0B162C]">Experience:</span>{' '}
                              {item.experienceYears} years
                            </p>
                            <p className="line-clamp-2">
                              <span className="font-semibold text-[#0B162C]">Qualifications:</span>{' '}
                              {item.qualifications}
                            </p>
                            <p className="line-clamp-1">
                              <span className="font-semibold text-[#0B162C]">Timings:</span>{' '}
                              {item.timings.join(', ')}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div>
                            <span className="font-mono-tabular text-sm font-bold text-[#0B162C] tabular-nums">
                              ₹{item.monthlyFee.toLocaleString('en-IN')}/mo
                            </span>
                            <p className="text-[11px] text-slate-500 inline-flex items-center gap-1 ml-2">
                              <Lock className="w-3 h-3" />
                              <span>Read-only</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setDetailModalRecord({ kind: 'coach', data: item })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* 2. Facilities */}
            {visibleFacilities.length > 0 && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold text-[#0B162C]">
                    {selectedCategory === 'football_facilities'
                      ? 'Football Facilities'
                      : selectedCategory === 'athletics_facilities'
                        ? 'Athletics Facilities'
                        : 'Football & Athletics Facilities'}{' '}
                    ({visibleFacilities.length})
                  </h2>
                  <DemoDataBadge />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {visibleFacilities.map(({ categoryLabel, item }) => (
                    <article
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col sm:flex-row"
                    >
                      <div className="sm:w-52 shrink-0">
                        <ListingMedia
                          src={item.photoUrl}
                          alt={item.name}
                          sport={item.sport}
                          title={item.name}
                          className="h-44 sm:h-full w-full"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#047857]">
                              {categoryLabel} · {item.facilityType}
                            </span>
                            <DemoDataBadge />
                          </div>
                          <h3 className="mt-2 text-lg font-bold text-[#0B162C]">{item.name}</h3>
                          <p className="mt-1 text-xs text-slate-600 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{item.area}, Ahmedabad</span>
                          </p>
                          <p className="mt-2 text-xs text-slate-600 line-clamp-2">
                            {item.description}
                          </p>
                          <p className="mt-2 text-xs text-slate-600 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{item.timings}</span>
                          </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono-tabular text-xs font-bold text-[#0B162C]">
                              {item.pricingLabel}
                            </span>
                            <span className="text-[11px] text-slate-500 inline-flex items-center gap-1 ml-2">
                              <Lock className="w-3 h-3" />
                              <span>Read-only</span>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setDetailModalRecord({ kind: 'facility', data: item })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* 3. Opportunities (Competitions & Trials + Scholarships & Training Camps) */}
            {visibleOpportunities.length > 0 && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold text-[#0B162C]">
                    {selectedCategory === 'competitions_trials'
                      ? 'Competitions & Trials'
                      : selectedCategory === 'scholarships_camps'
                        ? 'Scholarships & Training Camps'
                        : 'Competitions, Trials, Scholarships & Training Camps'}{' '}
                    ({visibleOpportunities.length})
                  </h2>
                  <DemoDataBadge />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {visibleOpportunities.map(({ categoryLabel, item }) => (
                    <article
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#047857]">
                            {categoryLabel} · {item.sport} ({item.category})
                          </span>
                          <DemoDataBadge />
                        </div>

                        <h3 className="text-lg font-bold text-[#0B162C]">{item.eventName}</h3>
                        <p className="text-xs text-slate-500">{item.organiser}</p>

                        <div className="space-y-1 text-xs text-slate-600">
                          <p className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{item.venue}</span>
                          </p>
                          <p className="flex items-center gap-1.5 tabular-nums">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              Event: {item.eventDate} · Deadline: {item.registrationDeadline}
                            </span>
                          </p>
                        </div>

                        <p className="text-xs text-slate-700 line-clamp-2">
                          <span className="font-semibold text-[#0B162C]">Eligibility:</span>{' '}
                          {item.eligibility}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-mono-tabular text-xs font-bold text-[#047857]">
                            {item.fees}
                          </span>
                          <span className="text-[11px] text-slate-500 inline-flex items-center gap-1 ml-2">
                            <Lock className="w-3 h-3" />
                            <span>Read-only</span>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDetailModalRecord({ kind: 'opportunity', data: item })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* 4. Athlete Profiles */}
            {visibleAthletes.length > 0 && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold text-[#0B162C]">
                    Athlete Profiles ({visibleAthletes.length})
                  </h2>
                  <DemoDataBadge />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {visibleAthletes.map((athlete) => (
                    <article
                      key={athlete.id || athlete.userId}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#047857]">
                            {athlete.preferredSport} · Age {athlete.age}
                            {athlete.isUnder18 ? ' (Youth U-18)' : ''}
                          </span>
                          <DemoDataBadge />
                        </div>

                        <div>
                          <h3 className="text-lg font-bold text-[#0B162C]">{athlete.fullName}</h3>
                          <p className="mt-1 text-xs text-slate-600 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{athlete.area}, Ahmedabad</span>
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg p-3">
                          <div>
                            <p className="text-[11px] text-slate-500">Experience</p>
                            <p className="font-semibold text-[#0B162C]">{athlete.experienceLevel}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Skill Level</p>
                            <p className="font-semibold text-[#0B162C]">{athlete.skillLevel}</p>
                          </div>
                          <div className="col-span-2 pt-1 border-t border-slate-200 flex items-center justify-between">
                            <span className="text-slate-500 inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>{athlete.preferredTimings}</span>
                            </span>
                            <span className="font-mono-tabular font-bold text-[#0B162C] inline-flex items-center gap-1">
                              <Wallet className="w-3 h-3 text-[#047857]" />
                              <span>₹{athlete.monthlyBudget.toLocaleString('en-IN')}/mo</span>
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-700 leading-relaxed line-clamp-2">
                          <span className="font-semibold text-[#0B162C]">Goals: </span>
                          {athlete.trainingGoals}
                        </p>

                        {athlete.previousAchievements && (
                          <p className="text-xs text-slate-600 flex items-start gap-1.5">
                            <Award className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5" />
                            <span>{athlete.previousAchievements}</span>
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          <span>Read-only demo record</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setDetailModalRecord({ kind: 'athlete', data: athlete })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {/* Read-Only Record Inspection Modal */}
      {detailModalRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Demo Record Details"
          className="fixed inset-0 z-50 bg-[#0B162C]/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <DemoDataBadge />
                  <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>Read-Only Fictional Record</span>
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-[#0B162C]">
                  {detailModalRecord.kind === 'coach'
                    ? detailModalRecord.data.name
                    : detailModalRecord.kind === 'facility'
                      ? detailModalRecord.data.name
                      : detailModalRecord.kind === 'opportunity'
                        ? detailModalRecord.data.eventName
                        : detailModalRecord.data.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailModalRecord(null)}
                aria-label="Close demo record details"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailModalRecord.kind === 'coach' && (
              <div className="space-y-4 text-sm text-slate-700">
                <p className="leading-relaxed">{detailModalRecord.data.description}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-500">Sport &amp; Type</p>
                    <p className="mt-1 text-[#0B162C] font-medium">
                      {detailModalRecord.data.sport} ·{' '}
                      {detailModalRecord.data.listingType === 'academy' ? 'Academy' : 'Independent Coach'}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Location</p>
                    <p className="mt-1 text-[#0B162C]">
                      {detailModalRecord.data.address || `${detailModalRecord.data.area}, Ahmedabad`}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Monthly Fee &amp; Experience</p>
                    <p className="mt-1 font-mono-tabular font-bold text-[#0B162C]">
                      ₹{detailModalRecord.data.monthlyFee.toLocaleString('en-IN')}/mo ·{' '}
                      {detailModalRecord.data.experienceYears} years exp
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Qualifications</p>
                    <p className="mt-1 text-[#0B162C]">{detailModalRecord.data.qualifications}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Training Programmes</p>
                  <ul className="mt-2 space-y-1 text-xs">
                    {detailModalRecord.data.programmes.map((p) => (
                      <li key={p} className="flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs space-y-1">
                  <p className="font-semibold text-[#0B162C]">Sample Contact Details (Fictional)</p>
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-500" />
                    <span>{detailModalRecord.data.contactPhone}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-500" />
                    <span>{detailModalRecord.data.contactEmail}</span>
                  </p>
                </div>
              </div>
            )}

            {detailModalRecord.kind === 'facility' && (
              <div className="space-y-4 text-sm text-slate-700">
                <p className="leading-relaxed">{detailModalRecord.data.description}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-500">Facility Type &amp; Sport</p>
                    <p className="mt-1 text-[#0B162C] font-medium">
                      {detailModalRecord.data.facilityType} · {detailModalRecord.data.sport}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Address</p>
                    <p className="mt-1 text-[#0B162C]">{detailModalRecord.data.address}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Pricing &amp; Timings</p>
                    <p className="mt-1 font-mono-tabular font-bold text-[#0B162C]">
                      {detailModalRecord.data.pricingLabel}
                    </p>
                    <p className="mt-0.5 text-slate-600">{detailModalRecord.data.timings}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Sample Venue Contact (Fictional)</p>
                    <p className="mt-1 text-[#0B162C]">{detailModalRecord.data.contactInfo}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Amenities</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {detailModalRecord.data.amenities.map((am) => (
                      <span
                        key={am}
                        className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium"
                      >
                        {am}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {detailModalRecord.kind === 'opportunity' && (
              <div className="space-y-4 text-sm text-slate-700">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-500">Category &amp; Sport</p>
                    <p className="mt-1 text-[#0B162C] font-medium">
                      {detailModalRecord.data.sport} · {detailModalRecord.data.category}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Organiser (Fictional)</p>
                    <p className="mt-1 text-[#0B162C]">{detailModalRecord.data.organiser}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Venue</p>
                    <p className="mt-1 text-[#0B162C]">{detailModalRecord.data.venue}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Schedule &amp; Fee</p>
                    <p className="mt-1 text-[#0B162C] tabular-nums">
                      Event: {detailModalRecord.data.eventDate} · Deadline:{' '}
                      {detailModalRecord.data.registrationDeadline}
                    </p>
                    <p className="mt-0.5 font-mono-tabular font-bold text-[#047857]">
                      {detailModalRecord.data.fees}
                    </p>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <p>
                    <span className="font-semibold text-[#0B162C]">Eligibility:</span>{' '}
                    {detailModalRecord.data.eligibility}
                  </p>
                  <p>
                    <span className="font-semibold text-[#0B162C]">Instructions:</span>{' '}
                    {detailModalRecord.data.applicationInstructions}
                  </p>
                </div>
              </div>
            )}

            {detailModalRecord.kind === 'athlete' && (
              <div className="space-y-4 text-sm text-slate-700">
                <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-500">Sport &amp; Age</p>
                    <p className="mt-1 text-[#0B162C] font-medium">
                      {detailModalRecord.data.preferredSport} · Age {detailModalRecord.data.age}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Area</p>
                    <p className="mt-1 text-[#0B162C]">{detailModalRecord.data.area}, Ahmedabad</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Experience &amp; Skill</p>
                    <p className="mt-1 text-[#0B162C]">
                      {detailModalRecord.data.experienceLevel} · {detailModalRecord.data.skillLevel}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500">Budget &amp; Timings</p>
                    <p className="mt-1 font-mono-tabular font-bold text-[#0B162C]">
                      ₹{detailModalRecord.data.monthlyBudget.toLocaleString('en-IN')}/mo ·{' '}
                      {detailModalRecord.data.preferredTimings}
                    </p>
                  </div>
                </div>
                <p className="text-xs">
                  <span className="font-semibold text-[#0B162C]">Training Goals:</span>{' '}
                  {detailModalRecord.data.trainingGoals}
                </p>
                {detailModalRecord.data.previousAchievements && (
                  <p className="text-xs">
                    <span className="font-semibold text-[#0B162C]">Previous Achievements:</span>{' '}
                    {detailModalRecord.data.previousAchievements}
                  </p>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Read-only fictional demonstration record (editing disabled)</span>
              <button
                type="button"
                onClick={() => setDetailModalRecord(null)}
                className="px-4 py-2 bg-[#0B162C] text-white font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
