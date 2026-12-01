import { useMemo, useState } from 'react';
import { Flag, Mail, MapPin, Phone, Search, ShieldCheck, X } from 'lucide-react';
import { EnquiryModal } from '../components/EnquiryModal';
import { ListingMedia } from '../components/ListingMedia';
import { ReportModal } from '../components/ReportModal';
import { estimateDistanceKm } from '../data/demoCatalog';
import {
  AHMEDABAD_AREAS,
  SKILL_LEVELS,
  TIMING_SLOTS,
  type AppRoute,
  type CoachOrAcademy,
} from '../types/sportbridge';

interface CoachingDirectoryPageProps {
  coaches: CoachOrAcademy[];
  initialSportFilter?: 'All' | 'Football' | 'Athletics';
  onNavigate: (route: AppRoute) => void;
}

export function CoachingDirectoryPage({
  coaches,
  initialSportFilter = 'All',
  onNavigate,
}: CoachingDirectoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<'All' | 'Football' | 'Athletics'>(initialSportFilter);
  const [areaFilter, setAreaFilter] = useState<string>('All');
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(0); // 0 = Any
  const [maxFee, setMaxFee] = useState<number>(0); // 0 = Any
  const [minExp, setMinExp] = useState<number>(0);
  const [skillFilter, setSkillFilter] = useState<string>('All');
  const [timingFilter, setTimingFilter] = useState<string>('All');

  const [selectedListing, setSelectedListing] = useState<CoachOrAcademy | null>(null);
  const [enquiryTarget, setEnquiryTarget] = useState<CoachOrAcademy | null>(null);
  const [reportTarget, setReportTarget] = useState<CoachOrAcademy | null>(null);

  const referenceArea = areaFilter !== 'All' ? areaFilter : 'Navrangpura';

  const filtered = useMemo(() => {
    return coaches.filter((item) => {
      if (sportFilter !== 'All' && item.sport !== sportFilter) return false;
      if (areaFilter !== 'All' && maxDistanceKm === 0 && item.area !== areaFilter) return false;
      if (maxDistanceKm > 0) {
        const dist = estimateDistanceKm(referenceArea, item.area);
        if (dist > maxDistanceKm) return false;
      }
      if (maxFee > 0 && item.monthlyFee > maxFee) return false;
      if (minExp > 0 && item.experienceYears < minExp) return false;
      if (skillFilter !== 'All' && !item.skillLevelsServed.includes(skillFilter)) return false;
      if (timingFilter !== 'All' && !item.timings.includes(timingFilter)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${item.name} ${item.area} ${item.qualifications} ${item.programmes.join(' ')} ${item.description}`.toLowerCase();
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
    maxFee,
    minExp,
    skillFilter,
    timingFilter,
    searchQuery,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSportFilter('All');
    setAreaFilter('All');
    setMaxDistanceKm(0);
    setMaxFee(0);
    setMinExp(0);
    setSkillFilter('All');
    setTimingFilter('All');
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
              Compare monthly fees, qualifications, batch timings, and distances across Ahmedabad. Verified listings are approved by SportBridge administrators; demonstration entries are clearly marked.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="px-5 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Register Coach / Academy
          </button>
        </div>

        {/* Filter Bar */}
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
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
                aria-label="Filter by Ahmedabad area"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="All">All Areas</option>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <select
              value={maxFee}
              onChange={(e) => setMaxFee(Number(e.target.value))}
              aria-label="Filter by monthly fees"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value={0}>Any Monthly Fee</option>
              <option value={1500}>Up to ₹1,500 / month</option>
              <option value={2000}>Up to ₹2,000 / month</option>
              <option value={2500}>Up to ₹2,500 / month</option>
              <option value={4000}>Up to ₹4,000 / month</option>
            </select>

            <select
              value={minExp}
              onChange={(e) => setMinExp(Number(e.target.value))}
              aria-label="Filter by coaching experience"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value={0}>Any Experience</option>
              <option value={3}>3+ Years Experience</option>
              <option value={5}>5+ Years Experience</option>
              <option value={10}>10+ Years Experience</option>
            </select>

            <select
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              aria-label="Filter by skill level"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Skill Levels</option>
              {SKILL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>

            <select
              value={timingFilter}
              onChange={(e) => setTimingFilter(e.target.value)}
              aria-label="Filter by timing"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Training Timings</option>
              {TIMING_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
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

        {/* Listings Grid */}
        {filtered.length === 0 ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 text-center">
            <h2 className="text-lg font-bold text-[#0B162C]">No matching coaches or academies found</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try broadening your monthly budget, Ahmedabad neighbourhood, or timing filter.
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
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                        <span>{item.sport}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.listingType === 'academy' ? 'Academy' : 'Coach'}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            item.verificationStatus === 'verified'
                              ? 'text-[#047857] font-semibold'
                              : 'text-amber-700 font-medium'
                          }
                        >
                          {item.verificationStatus === 'verified'
                            ? 'Verified'
                            : item.isSampleDemo
                              ? 'Sample Demo'
                              : 'Pending'}
                        </span>
                      </div>

                      <h2 className="mt-2 text-lg font-bold text-[#0B162C]">{item.name}</h2>

                      <p className="mt-1 text-xs text-slate-600 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {item.area}, Ahmedabad (~{dist} km from {referenceArea})
                        </span>
                      </p>

                      <div className="mt-3 space-y-1 text-xs text-slate-600">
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
        <div className="fixed inset-0 z-50 bg-[#0B162C]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {selectedListing.sport} · {selectedListing.listingType === 'academy' ? 'Academy' : 'Independent Coach'} ·{' '}
                  {selectedListing.verificationStatus === 'verified' ? 'Verified' : 'Sample Demo Data'}
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#0B162C]">{selectedListing.name}</h2>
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
                  ₹{selectedListing.monthlyFee.toLocaleString('en-IN')}/month · {selectedListing.experienceYears} yrs exp
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Qualifications</p>
                <p className="mt-1 text-[#0B162C]">{selectedListing.qualifications}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Skill Levels Served</p>
                <p className="mt-1 text-[#0B162C]">{selectedListing.skillLevelsServed.join(', ')}</p>
              </div>
            </div>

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
            isSampleDemo: enquiryTarget.isSampleDemo,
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
