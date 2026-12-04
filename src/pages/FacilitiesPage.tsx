import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Database,
  Flag,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { EnquiryModal } from '../components/EnquiryModal';
import { ListingMedia } from '../components/ListingMedia';
import { ReportModal } from '../components/ReportModal';
import { VerificationBadge } from '../components/VerificationBadge';
import {
  AHMEDABAD_AREAS,
  FACILITY_TYPES,
  type AppRoute,
  type Facility,
} from '../types/sportbridge';

interface FacilitiesPageProps {
  facilities: Facility[];
  initialSportFilter?: 'All' | 'Football' | 'Athletics';
  loadingCatalog?: boolean;
  catalogError?: string;
  samplePreviewMode?: boolean;
  onEnableSamplePreview?: () => void;
  onRetryCatalog?: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function FacilitiesPage({
  facilities,
  initialSportFilter = 'All',
  loadingCatalog = false,
  catalogError = '',
  samplePreviewMode = false,
  onEnableSamplePreview,
  onRetryCatalog,
  onNavigate,
}: FacilitiesPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<'All' | 'Football' | 'Athletics'>(initialSportFilter);
  const [facilityTypeFilter, setFacilityTypeFilter] = useState<string>('All');
  const [areaFilter, setAreaFilter] = useState('All');
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [verificationFilter, setVerificationFilter] = useState<'all' | 'verified' | 'unverified'>('all');

  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);
  const [enquiryTarget, setEnquiryTarget] = useState<Facility | null>(null);
  const [reportTarget, setReportTarget] = useState<Facility | null>(null);

  useEffect(() => {
    setSportFilter(initialSportFilter);
  }, [initialSportFilter]);

  useEffect(() => {
    if (!selectedFacility) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedFacility(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedFacility]);

  const filtered = useMemo(() => {
    return facilities.filter((f) => {
      if (sportFilter !== 'All' && f.sport !== sportFilter && f.sport !== 'Both') return false;
      if (facilityTypeFilter !== 'All' && f.facilityType !== facilityTypeFilter) return false;
      if (areaFilter !== 'All' && f.area !== areaFilter) return false;
      if (maxPrice > 0 && f.priceAmount > maxPrice) return false;
      if (verificationFilter === 'verified' && f.verificationStatus !== 'verified') return false;
      if (verificationFilter === 'unverified' && f.verificationStatus === 'verified') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${f.name} ${f.facilityType} ${f.area} ${f.amenities.join(' ')} ${f.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    facilities,
    sportFilter,
    facilityTypeFilter,
    areaFilter,
    maxPrice,
    verificationFilter,
    searchQuery,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSportFilter('All');
    setFacilityTypeFilter('All');
    setAreaFilter('All');
    setMaxPrice(0);
    setVerificationFilter('all');
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
              Ahmedabad Training Infrastructure
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
              Football Grounds & Athletics Tracks
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Discover football turfs, grass grounds, 400m synthetic running tracks, and athletics training centres across Ahmedabad with transparent verification labels.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="px-5 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] whitespace-nowrap shrink-0 cursor-pointer"
          >
            List Your Facility
          </button>
        </div>

        {/* Filters */}
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search facilities"
                placeholder="Search track, turf, or amenity..."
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

            <div className="md:col-span-4">
              <select
                value={facilityTypeFilter}
                onChange={(e) => setFacilityTypeFilter(e.target.value)}
                aria-label="Filter by facility type"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="All">All Facility Types</option>
                {FACILITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              aria-label="Filter facilities by area"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Ahmedabad Localities</option>
              {AHMEDABAD_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>

            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              aria-label="Filter facilities by maximum price"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value={0}>Any Pricing</option>
              <option value={500}>Up to ₹500</option>
              <option value={1000}>Up to ₹1,000</option>
              <option value={2000}>Up to ₹2,000</option>
            </select>

            <select
              value={verificationFilter}
              onChange={(e) =>
                setVerificationFilter(e.target.value as 'all' | 'verified' | 'unverified')
              }
              aria-label="Filter facilities by verification status"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">All Verification Statuses</option>
              <option value="verified">Admin Verified Only</option>
              <option value="unverified">Unverified / Other</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
            <span className="tabular-nums">
              Showing {filtered.length} of {facilities.length} facilities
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

        {/* Facility Cards */}
        {loadingCatalog ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 flex items-center justify-center gap-2.5 text-sm text-slate-600">
            <Loader2 className="w-5 h-5 animate-spin text-[#047857]" />
            <span>Loading Ahmedabad facilities from Cloud Firestore...</span>
          </div>
        ) : facilities.length === 0 ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] uppercase tracking-wider">
              <Database className="w-4 h-4" />
              <span>Database Empty · Zero Fabricated Venues</span>
            </div>
            <h2 className="text-xl font-bold text-[#0B162C]">
              No sports facilities have been published yet
            </h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto">
              Venue managers and municipal sports partners can list real football grounds, floodlit turfs, and synthetic running tracks across Ahmedabad.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="px-5 py-2.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
              >
                List a Sports Facility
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
            <h2 className="text-lg font-bold text-[#0B162C]">No matching facilities found</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try clearing the facility type, locality, or price filter to see all Ahmedabad grounds and tracks.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 bg-[#0B162C] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((fac) => (
              <div
                key={fac.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col sm:flex-row"
              >
                <div className="sm:w-56 shrink-0">
                  <ListingMedia
                    src={fac.photoUrl}
                    alt={fac.name}
                    sport={fac.sport}
                    title={fac.name}
                    className="h-48 sm:h-full w-full"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {fac.facilityType} · {fac.sport}
                      </span>
                      <VerificationBadge
                        status={fac.verificationStatus}
                        isSampleDemo={fac.isSampleDemo}
                        isDemo={fac.isDemo}
                        dataType={fac.dataType}
                        compact
                      />
                    </div>
                    <h2 className="mt-2 text-lg font-bold text-[#0B162C]">{fac.name}</h2>
                    <p className="mt-1 text-xs text-slate-600 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{fac.address}</span>
                    </p>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {fac.description}
                    </p>
                    <div className="mt-3 space-y-1 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{fac.timings}</span>
                      </p>
                      <p className="text-slate-500 pt-1">
                        <span className="font-semibold text-[#0B162C]">Amenities:</span>{' '}
                        {fac.amenities.join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs font-bold text-[#0B162C]">
                      {fac.pricingLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReportTarget(fac)}
                        className="p-2 text-slate-400 hover:text-rose-700 cursor-pointer"
                        title="Report facility"
                      >
                        <Flag className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedFacility(fac)}
                        className="px-3 py-1.5 border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => setEnquiryTarget(fac)}
                        className="px-3.5 py-1.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
                      >
                        Enquire
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Facility Details Modal */}
      {selectedFacility && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedFacility.name}
          className="fixed inset-0 z-50 bg-[#0B162C]/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">
                    {selectedFacility.facilityType} · {selectedFacility.sport}
                  </span>
                  <VerificationBadge
                    status={selectedFacility.verificationStatus}
                    isSampleDemo={selectedFacility.isSampleDemo}
                    isDemo={selectedFacility.isDemo}
                    dataType={selectedFacility.dataType}
                  />
                </div>
                <h2 className="mt-1.5 text-2xl font-bold text-[#0B162C]">
                  {selectedFacility.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFacility(null)}
                aria-label="Close venue details"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{selectedFacility.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-t border-slate-100 pt-4">
              <div>
                <p className="font-semibold text-slate-500">Address & Area</p>
                <p className="mt-1 text-sm text-[#0B162C]">{selectedFacility.address}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Pricing & Timings</p>
                <p className="mt-1 text-sm font-mono-tabular font-bold text-[#0B162C]">
                  {selectedFacility.pricingLabel}
                </p>
                <p className="mt-0.5 text-slate-600">{selectedFacility.timings}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Amenities</p>
                <p className="mt-1 text-slate-700">{selectedFacility.amenities.join(' · ')}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Venue Contact</p>
                <p className="mt-1 text-slate-700 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{selectedFacility.contactInfo}</span>
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedFacility(null)}
                className="px-4 py-2 border border-slate-200 text-sm font-medium rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = selectedFacility;
                  setSelectedFacility(null);
                  setEnquiryTarget(target);
                }}
                className="px-5 py-2 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
              >
                Enquire Slot Availability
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
            sport: enquiryTarget.sport === 'Athletics' ? 'Athletics' : 'Football',
            type: 'facility',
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
          targetCollection="facilities"
          onClose={() => setReportTarget(null)}
        />
      )}
    </main>
  );
}
