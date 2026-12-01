import { useMemo, useState } from 'react';
import { Clock, Flag, MapPin, Phone, Search } from 'lucide-react';
import { EnquiryModal } from '../components/EnquiryModal';
import { ListingMedia } from '../components/ListingMedia';
import { ReportModal } from '../components/ReportModal';
import { AHMEDABAD_AREAS, type AppRoute, type Facility } from '../types/sportbridge';

interface FacilitiesPageProps {
  facilities: Facility[];
  onNavigate: (route: AppRoute) => void;
}

export function FacilitiesPage({ facilities, onNavigate }: FacilitiesPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<'All' | 'Football' | 'Athletics'>('All');
  const [areaFilter, setAreaFilter] = useState('All');
  const [maxPrice, setMaxPrice] = useState<number>(0);

  const [enquiryTarget, setEnquiryTarget] = useState<Facility | null>(null);
  const [reportTarget, setReportTarget] = useState<Facility | null>(null);

  const filtered = useMemo(() => {
    return facilities.filter((f) => {
      if (sportFilter !== 'All' && f.sport !== sportFilter && f.sport !== 'Both') return false;
      if (areaFilter !== 'All' && f.area !== areaFilter) return false;
      if (maxPrice > 0 && f.priceAmount > maxPrice) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${f.name} ${f.facilityType} ${f.area} ${f.amenities.join(' ')} ${f.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facilities, sportFilter, areaFilter, maxPrice, searchQuery]);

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
              Discover football turfs, grass pitches, 400m synthetic tracks, running tracks, and athletics training centres prioritised across Ahmedabad.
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
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search track, turf, or amenity..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
            />
          </div>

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
                {sp}
              </button>
            ))}
          </div>

          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            aria-label="Filter facilities by area"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Ahmedabad Areas</option>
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
        </div>

        {/* Facility Cards */}
        {filtered.length === 0 ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 text-center">
            <h2 className="text-lg font-bold text-[#0B162C]">No matching facilities found</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try clearing the area or price filter to see all Ahmedabad grounds and tracks.
            </p>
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
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                      <span>{fac.facilityType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{fac.sport}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          fac.verificationStatus === 'verified'
                            ? 'text-[#047857] font-semibold'
                            : 'text-amber-700 font-medium'
                        }
                      >
                        {fac.verificationStatus === 'verified'
                          ? 'Verified'
                          : fac.isSampleDemo
                            ? 'Sample Demo Data'
                            : 'Pending'}
                      </span>
                    </div>
                    <h2 className="mt-2 text-lg font-bold text-[#0B162C]">{fac.name}</h2>
                    <p className="mt-1 text-xs text-slate-600 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{fac.address}</span>
                    </p>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">{fac.description}</p>
                    <div className="mt-3 space-y-1 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{fac.timings}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{fac.contactInfo}</span>
                      </p>
                      <p className="text-slate-500 pt-1">
                        <span className="font-semibold text-[#0B162C]">Amenities:</span>{' '}
                        {fac.amenities.join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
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

      {enquiryTarget && (
        <EnquiryModal
          target={{
            id: enquiryTarget.id,
            ownerId: enquiryTarget.ownerId,
            name: enquiryTarget.name,
            sport: enquiryTarget.sport === 'Athletics' ? 'Athletics' : 'Football',
            type: 'facility',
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
          targetCollection="facilities"
          onClose={() => setReportTarget(null)}
        />
      )}
    </main>
  );
}
