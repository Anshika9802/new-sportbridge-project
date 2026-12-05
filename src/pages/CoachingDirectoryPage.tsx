import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Database,
  Flag,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { EnquiryModal } from '../components/EnquiryModal';
import { ListingMedia } from '../components/ListingMedia';
import { ReportModal } from '../components/ReportModal';
import { VerificationBadge } from '../components/VerificationBadge';
import { estimateDistanceKm } from '../data/demoCatalog';
import {
  AGE_GROUPS,
  AHMEDABAD_AREAS,
  COACHING_CATEGORIES,
  EXPERIENCE_LEVELS,
  TIMING_SLOTS,
  type AppRoute,
  type CoachOrAcademy,
} from '../types/sportbridge';

interface CoachingDirectoryPageProps {
  coaches: CoachOrAcademy[];
  initialSportFilter?: 'All' | 'Football' | 'Athletics';
  initialCategoryFilter?: string;
  loadingCatalog?: boolean;
  catalogError?: string;
  samplePreviewMode?: boolean;
  onEnableSamplePreview?: () => void;
  onRetryCatalog?: () => void;
  onNavigate: (route: AppRoute) => void;
}

function matchesExperienceLevel(item: CoachOrAcademy, level: string): boolean {
  if (level === 'All') return true;
  if (item.experienceLevelsServed && item.experienceLevelsServed.length > 0) {
    return item.experienceLevelsServed.includes(level);
  }
  const skillMap: Record<string, string[]> = {
    Beginner: ['Developing'],
    Intermediate: ['Developing', 'Club Level'],
    Competitive: ['Club Level', 'District Level'],
    'State/National': ['District Level', 'Elite'],
  };
  const targets = skillMap[level] || [];
  return item.skillLevelsServed.some((s) => targets.includes(s));
}

function matchesAgeGroup(item: CoachOrAcademy, ageGroup: string): boolean {
  if (ageGroup === 'All') return true;
  if (item.ageGroups && item.ageGroups.length > 0) {
    return item.ageGroups.includes(ageGroup);
  }
  const hay = `${item.programmes.join(' ')} ${item.description}`.toLowerCase();
  return hay.includes(ageGroup.toLowerCase());
}

function matchesCoachingCategory(item: CoachOrAcademy, categoryFilter: string): boolean {
  if (categoryFilter === 'All') return true;
  if (categoryFilter === 'type:coach') return item.listingType === 'coach';
  if (categoryFilter === 'type:academy') return item.listingType === 'academy';
  if (item.coachingCategory) {
    return item.coachingCategory === categoryFilter;
  }
  const hay = `${item.programmes.join(' ')} ${item.description}`.toLowerCase();
  return hay.includes(categoryFilter.split(' ')[0].toLowerCase());
}

export function CoachingDirectoryPage({
  coaches,
  initialSportFilter = 'All',
  initialCategoryFilter = 'All',
  loadingCatalog = false,
  catalogError = '',
  samplePreviewMode = false,
  onEnableSamplePreview,
  onRetryCatalog,
  onNavigate,
}: CoachingDirectoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<'All' | 'Football' | 'Athletics'>(initialSportFilter);
  const [areaFilter, setAreaFilter] = useState<string>('All');
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(0);
  const [ageGroupFilter, setAgeGroupFilter] = useState<string>('All');
  const [experienceFilter, setExperienceFilter] = useState<string>('All');
  const [maxFee, setMaxFee] = useState<number>(0);
  const [timingFilter, setTimingFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategoryFilter);
  const [verificationFilter, setVerificationFilter] = useState<'all' | 'verified' | 'unverified'>('all');

  const [selectedListing, setSelectedListing] = useState<CoachOrAcademy | null>(null);
  const [enquiryTarget, setEnquiryTarget] = useState<CoachOrAcademy | null>(null);
  const [reportTarget, setReportTarget] = useState<CoachOrAcademy | null>(null);

  useEffect(() => {
    setSportFilter(initialSportFilter);
  }, [initialSportFilter]);

  useEffect(() => {
    setCategoryFilter(initialCategoryFilter);
  }, [initialCategoryFilter]);

  useEffect(() => {
    if (!selectedListing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedListing(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedListing]);

  const referenceArea = areaFilter !== 'All' ? areaFilter : 'Navrangpura';

  const filtered = useMemo(() => {
    return coaches.filter((item) => {
      if (sportFilter !== 'All' && item.sport !== sportFilter) return false;
      if (areaFilter !== 'All' && maxDistanceKm === 0 && item.area !== areaFilter) return false;
      if (maxDistanceKm > 0) {
        const dist = estimateDistanceKm(referenceArea, item.area);
        if (dist > maxDistanceKm) return false;
      }
      if (!matchesAgeGroup(item, ageGroupFilter)) return false;
      if (!matchesExperienceLevel(item, experienceFilter)) return false;
      if (maxFee > 0 && item.monthlyFee > maxFee) return false;
      if (timingFilter !== 'All' && !item.timings.includes(timingFilter)) return false;
      if (!matchesCoachingCategory(item, categoryFilter)) return false;

      if (verificationFilter === 'verified' && item.verificationStatus !== 'verified') return false;
      if (verificationFilter === 'unverified' && item.verificationStatus === 'verified') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${item.name} ${item.area} ${item.qualifications} ${item.coachingCategory || ''} ${(item.specialisations || []).join(' ')} ${item.programmes.join(' ')} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    coaches,
    sportFilter,
    areaFilter,
    maxDistanceKm,
    referenceArea,
    ageGroupFilter,
    experienceFilter,
    maxFee,
    timingFilter,
    categoryFilter,
    verificationFilter,
    searchQuery,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSportFilter('All');
    setAreaFilter('All');
    setMaxDistanceKm(0);
    setAgeGroupFilter('All');
    setExperienceFilter('All');
    setMaxFee(0);
    setTimingFilter('All');
    setCategoryFilter('All');
    setVerificationFilter('all');
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
              Ahmedabad Directory · Football & Athletics
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
              Coaches & Sports Academies
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Compare monthly fees, age groups, experience levels, batch timings, and coaching categories across Ahmedabad. Admin Verified listings are approved strictly by SportBridge Administrators.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('register-partner')}
            className="px-5 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Register Coach / Academy
          </button>
        </div>

        {/* 7-Dimension Filter Bar */}
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search coaching directory"
                placeholder="Search by coach, academy, qualification, or programme..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
              />
            </div>

            <div className="md:col-span-3 flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'Football', 'Athletics'] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSportFilter(sp)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    sportFilter === sp ? 'bg-white text-[#0B162C] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {sp}
                </button>
              ))}
            </div>

            <div className="md:col-span-2">
              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                aria-label="Filter by Ahmedabad locality"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="All">All Ahmedabad Localities</option>
                {AHMEDABAD_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={maxDistanceKm}
                onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
                aria-label="Filter by distance"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value={0}>Any Distance</option>
                <option value={4}>Within 4 km ({referenceArea})</option>
                <option value={8}>Within 8 km ({referenceArea})</option>
                <option value={12}>Within 12 km ({referenceArea})</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-1">
            <select
              value={ageGroupFilter}
              onChange={(e) => setAgeGroupFilter(e.target.value)}
              aria-label="Filter by age group"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Age Groups</option>
              {AGE_GROUPS.map((age) => (
                <option key={age} value={age}>
                  {age}
                </option>
              ))}
            </select>

            <select
              value={experienceFilter}
              onChange={(e) => setExperienceFilter(e.target.value)}
              aria-label="Filter by athlete experience level"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Experience Levels</option>
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>

            <select
              value={maxFee}
              onChange={(e) => setMaxFee(Number(e.target.value))}
              aria-label="Filter by monthly budget"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value={0}>Any Monthly Budget</option>
              <option value={1500}>Up to ₹1,500 / month</option>
              <option value={2000}>Up to ₹2,000 / month</option>
              <option value={2500}>Up to ₹2,500 / month</option>
              <option value={4000}>Up to ₹4,000 / month</option>
              <option value={6000}>Up to ₹6,000 / month</option>
            </select>

            <select
              value={timingFilter}
              onChange={(e) => setTimingFilter(e.target.value)}
              aria-label="Filter by training availability"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Training Timings</option>
              {TIMING_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by coaching category"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Coaching Categories</option>
              <option value="type:coach">Independent Coaches</option>
              <option value="type:academy">Sports Academies</option>
              {COACHING_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={verificationFilter}
              onChange={(e) =>
                setVerificationFilter(e.target.value as 'all' | 'verified' | 'unverified')
              }
              aria-label="Filter by verification status"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">All Verification Statuses</option>
              <option value="verified">Admin Verified Only</option>
              <option value="unverified">Unverified / Other</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
            <span className="tabular-nums">
              Showing {filtered.length} of {coaches.length} coaching listings
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[#0B162C] hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {catalogError && (
          <div className="mt-6 p-4 rounded-xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-900">
            <span className="inline-flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
              <span>{catalogError}</span>
            </span>
            {onRetryCatalog && (
              <button
                type="button"
                onClick={onRetryCatalog}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-rose-300 rounded-md font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {/* Loading / Empty Database / Filtered Listings */}
        {loadingCatalog ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 flex items-center justify-center gap-2.5 text-sm text-slate-600">
            <Loader2 className="w-5 h-5 animate-spin text-[#047857]" />
            <span>Loading coaching directory from Cloud Firestore...</span>
          </div>
        ) : coaches.length === 0 ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] uppercase tracking-wider">
              <Database className="w-4 h-4" />
              <span>Database Empty · Zero Fabricated Listings</span>
            </div>
            <h2 className="text-xl font-bold text-[#0B162C]">
              No coaches or academies have been registered in the database yet
            </h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto">
              SportBridge AI only displays real Football and Athletics coaches submitted to the platform. Coaches and academies in Ahmedabad can register today to list their sessions.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('register-partner')}
                className="px-5 py-2.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
              >
                Register as Coach / Academy
              </button>
              {!samplePreviewMode && onEnableSamplePreview && (
                <button
                  type="button"
                  onClick={onEnableSamplePreview}
                  className="px-5 py-2.5 border border-slate-300 bg-white text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Open Demo Data Management
                </button>
              )}
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 text-center">
            <h2 className="text-lg font-bold text-[#0B162C]">No matching coaches or academies found</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try broadening your age group, experience level, monthly budget, Ahmedabad locality, or timing filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 bg-[#0B162C] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const dist = estimateDistanceKm(referenceArea, item.area);
              return (
                <div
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
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">
                          {item.sport} · {item.listingType === 'academy' ? 'Academy' : 'Coach'}
                        </span>
                        <VerificationBadge
                          status={item.verificationStatus}
                          isSampleDemo={item.isSampleDemo}
                          isDemo={item.isDemo}
                          dataType={item.dataType}
                        />
                      </div>

                      <h2 className="mt-2 text-lg font-bold text-[#0B162C]">{item.name}</h2>

                      <p className="mt-1 text-xs text-slate-600 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {item.area}, Ahmedabad (~{dist} km from {referenceArea})
                        </span>
                      </p>

                      <div className="mt-3 space-y-1 text-xs text-slate-600">
                        {item.coachingCategory && (
                          <p>
                            <span className="font-semibold text-[#0B162C]">Category:</span>{' '}
                            {item.coachingCategory}
                          </p>
                        )}
                        {item.ageGroups && item.ageGroups.length > 0 && (
                          <p>
                            <span className="font-semibold text-[#0B162C]">Age Groups:</span>{' '}
                            {item.ageGroups.join(', ')}
                          </p>
                        )}
                        <p>
                          <span className="font-semibold text-[#0B162C]">Experience:</span>{' '}
                          <span className="tabular-nums">{item.experienceYears} years</span>
                        </p>
                        <p>
                          <span className="font-semibold text-[#0B162C]">Qualifications:</span>{' '}
                          {item.qualifications}
                        </p>
                        <p>
                          <span className="font-semibold text-[#0B162C]">Timings:</span>{' '}
                          {item.timings.join(', ')}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular text-base font-bold text-[#0B162C] tabular-nums">
                          ₹{item.monthlyFee.toLocaleString('en-IN')}/mo
                        </span>
                        <button
                          type="button"
                          onClick={() => setReportTarget(item)}
                          title="Report listing"
                          className="text-xs text-slate-400 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>Report</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedListing(item)}
                          className="py-2 px-3 border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          Full Details
                        </button>
                        <button
                          type="button"
                          onClick={() => setEnquiryTarget(item)}
                          className="py-2 px-3 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
                        >
                          Enquire Now
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Listing Detail Modal */}
      {selectedListing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedListing.name}
          className="fixed inset-0 z-50 bg-[#0B162C]/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">
                    {selectedListing.sport} ·{' '}
                    {selectedListing.listingType === 'academy' ? 'Academy' : 'Independent Coach'}
                  </span>
                  <VerificationBadge
                    status={selectedListing.verificationStatus}
                    isSampleDemo={selectedListing.isSampleDemo}
                    isDemo={selectedListing.isDemo}
                    dataType={selectedListing.dataType}
                  />
                </div>
                <h2 className="mt-1.5 text-2xl font-bold text-[#0B162C]">{selectedListing.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedListing(null)}
                aria-label="Close details"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-4 text-sm text-slate-700 leading-relaxed">{selectedListing.description}</p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-t border-slate-100 pt-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">Location</p>
                <p className="mt-1 text-[#0B162C]">
                  {selectedListing.address || `${selectedListing.area}, Ahmedabad`}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Monthly Fees & Experience</p>
                <p className="mt-1 font-mono-tabular font-bold text-[#0B162C]">
                  ₹{selectedListing.monthlyFee.toLocaleString('en-IN')}/month ·{' '}
                  {selectedListing.experienceYears} yrs exp
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Qualifications</p>
                <p className="mt-1 text-[#0B162C]">{selectedListing.qualifications}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Skill Levels & Age Groups</p>
                <p className="mt-1 text-[#0B162C]">
                  {selectedListing.skillLevelsServed.join(', ')}
                  {selectedListing.ageGroups?.length
                    ? ` · Ages: ${selectedListing.ageGroups.join(', ')}`
                    : ''}
                </p>
              </div>
              {selectedListing.headCoachName && (
                <div>
                  <p className="text-xs font-semibold text-slate-500">Head Coach / Director</p>
                  <p className="mt-1 text-[#0B162C]">
                    {selectedListing.headCoachName}
                    {selectedListing.coachCount ? ` · ${selectedListing.coachCount} Coaches` : ''}
                  </p>
                </div>
              )}
              {selectedListing.sessionFormat && (
                <div>
                  <p className="text-xs font-semibold text-slate-500">Coaching Format</p>
                  <p className="mt-1 text-[#0B162C]">
                    {selectedListing.sessionFormat}
                    {selectedListing.languagesSpoken?.length
                      ? ` · ${selectedListing.languagesSpoken.join(', ')}`
                      : ''}
                  </p>
                </div>
              )}
              {selectedListing.facilitiesAvailable && selectedListing.facilitiesAvailable.length > 0 && (
                <div className="sm:col-span-2">
                  <p className="text-xs font-semibold text-slate-500">Academy Facilities</p>
                  <p className="mt-1 text-[#0B162C]">
                    {selectedListing.facilitiesAvailable.join(', ')}
                  </p>
                </div>
              )}
            </div>

            {selectedListing.specialisations && selectedListing.specialisations.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold text-slate-500">Specialisations</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedListing.specialisations.map((sp) => (
                    <span
                      key={sp}
                      className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium"
                    >
                      {sp}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5">
              <p className="text-xs font-semibold text-slate-500">Training Programmes</p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                {selectedListing.programmes.map((prog) => (
                  <li key={prog} className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0" />
                    <span>{prog}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs text-slate-700 space-y-1.5">
              <p className="font-semibold text-[#0B162C]">Contact Information</p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-500" />
                <span>{selectedListing.contactPhone}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-500" />
                <span>{selectedListing.contactEmail}</span>
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedListing(null)}
                className="px-4 py-2 border border-slate-200 text-sm font-medium rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = selectedListing;
                  setSelectedListing(null);
                  setEnquiryTarget(target);
                }}
                className="px-5 py-2 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
              >
                Send Training Enquiry
              </button>
            </div>
          </div>
        </div>
      )}

      {enquiryTarget && (
        <EnquiryModal
          target={{
            id: enquiryTarget.id,
            ownerId: enquiryTarget.ownerId,
            name: enquiryTarget.name,
            sport: enquiryTarget.sport,
            type: 'coach_academy',
            isSampleDemo: Boolean(enquiryTarget.isSampleDemo || enquiryTarget.isDemo || enquiryTarget.dataType === 'DEMO'),
          }}
          onClose={() => setEnquiryTarget(null)}
          onNavigate={onNavigate}
        />
      )}

      {reportTarget && (
        <ReportModal
          targetId={reportTarget.id}
          targetName={reportTarget.name}
          targetCollection="coachesAndAcademies"
          onClose={() => setReportTarget(null)}
        />
      )}
    </main>
  );
}
