import { useMemo, useState } from 'react';
import { Bookmark, Calendar, Check, Flag, MapPin, Search } from 'lucide-react';
import { ReportModal } from '../components/ReportModal';
import { useAuth } from '../context/AuthContext';
import {
  removeSavedApplication,
  upsertApplication,
} from '../services/firestoreService';
import {
  AHMEDABAD_AREAS,
  OPPORTUNITY_CATEGORIES,
  type Application,
  type AppRoute,
  type Opportunity,
} from '../types/sportbridge';

interface OpportunitiesPageProps {
  opportunities: Opportunity[];
  applications: Application[];
  initialSportFilter?: 'All' | 'Football' | 'Athletics';
  onNavigate: (route: AppRoute) => void;
}

export function OpportunitiesPage({
  opportunities,
  applications,
  initialSportFilter = 'All',
  onNavigate,
}: OpportunitiesPageProps) {
  const { firebaseUser, userAccount, athleteProfile, isEmailVerified } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<'All' | 'Football' | 'Athletics'>(initialSportFilter);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [areaFilter, setAreaFilter] = useState('All');
  const [feeFilter, setFeeFilter] = useState<'All' | 'Free'>('All');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [reportTarget, setReportTarget] = useState<Opportunity | null>(null);

  const filtered = useMemo(() => {
    return opportunities.filter((opp) => {
      if (sportFilter !== 'All' && opp.sport !== sportFilter) return false;
      if (categoryFilter !== 'All' && opp.category !== categoryFilter) return false;
      if (areaFilter !== 'All' && opp.area !== areaFilter) return false;
      if (feeFilter === 'Free' && opp.feeAmount > 0) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${opp.eventName} ${opp.organiser} ${opp.venue} ${opp.eligibility}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [opportunities, sportFilter, categoryFilter, areaFilter, feeFilter, searchQuery]);

  const getAppForOpp = (oppId: string) =>
    applications.find((a) => a.opportunityId === oppId);

  const handleAction = async (opp: Opportunity, targetStatus: 'saved' | 'applied') => {
    if (!firebaseUser) {
      onNavigate('auth');
      return;
    }
    if (!isEmailVerified) {
      setFeedback('Please verify your email address in Account Settings before saving or applying.');
      return;
    }

    const existing = getAppForOpp(opp.id);
    setBusyId(opp.id);
    setFeedback('');
    try {
      if (targetStatus === 'saved' && existing?.status === 'saved') {
        await removeSavedApplication(existing.id);
        setFeedback(`Removed "${opp.eventName}" from saved opportunities.`);
      } else {
        await upsertApplication({
          athleteId: firebaseUser.uid,
          athleteName:
            athleteProfile?.fullName || userAccount?.displayName || firebaseUser.displayName || 'Athlete',
          opportunity: opp,
          status: targetStatus,
          existingApp: existing,
        });
        setFeedback(
          targetStatus === 'applied'
            ? `Application submitted for "${opp.eventName}". Track status in your Athlete Dashboard.`
            : `Saved "${opp.eventName}" to your shortlist.`
        );
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update application.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-8 border-b border-slate-200 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
              Tournaments · Trials · Camps · Scholarships
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
              Sports Opportunities in Ahmedabad
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Save upcoming trials, submit applications, and track your status. Demonstration events are clearly labelled so real verified events are never mixed with sample placeholders.
            </p>
          </div>
          {firebaseUser && (
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
            >
              Track My Applications ({applications.length})
            </button>
          )}
        </div>

        {/* Filter Controls */}
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search event, organiser, or venue..."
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
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by opportunity category"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Categories</option>
            {OPPORTUNITY_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              aria-label="Filter by area"
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Areas</option>
              {AHMEDABAD_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setFeeFilter((f) => (f === 'All' ? 'Free' : 'All'))}
              className={`px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap ${
                feeFilter === 'Free'
                  ? 'bg-[#0B162C] text-white border-[#0B162C]'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              Free Only
            </button>
          </div>
        </div>

        {feedback && (
          <div className="mt-4 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
            {feedback}
          </div>
        )}

        {/* Opportunities List */}
        {filtered.length === 0 ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 text-center">
            <h2 className="text-lg font-bold text-[#0B162C]">No matching opportunities found</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try resetting your category or area filters to view all active Ahmedabad listings.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {filtered.map((opp) => {
              const app = getAppForOpp(opp.id);
              const isApplied = app?.status === 'applied' || app?.status === 'shortlisted' || app?.status === 'accepted';
              const isSaved = app?.status === 'saved';

              return (
                <article
                  key={opp.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                >
                  <div className="space-y-3 max-w-3xl">
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#0B162C]">{opp.sport}</span>
                      <span aria-hidden="true">·</span>
                      <span>{opp.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{opp.organiser}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          opp.verificationStatus === 'verified'
                            ? 'text-[#047857] font-semibold'
                            : 'text-amber-700 font-medium'
                        }
                      >
                        {opp.verificationStatus === 'verified'
                          ? 'Verified Event'
                          : opp.isSampleDemo
                            ? 'Sample Demo Data (Not a Real Live Trial)'
                            : 'Pending Verification'}
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-[#0B162C]">{opp.eventName}</h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{opp.venue}</span>
                      </p>
                      <p className="flex items-center gap-1.5 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Event: {opp.eventDate} · Deadline: {opp.registrationDeadline}
                        </span>
                      </p>
                    </div>

                    <p className="text-xs text-slate-700">
                      <span className="font-semibold text-[#0B162C]">Eligibility:</span> {opp.eligibility}
                    </p>
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold text-[#0B162C]">Application Instructions:</span>{' '}
                      {opp.applicationInstructions}
                    </p>
                  </div>

                  <div className="lg:w-64 shrink-0 flex flex-col items-start lg:items-end justify-between gap-4 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-6">
                    <div className="lg:text-right">
                      <p className="text-xs text-slate-500">Entry Fee</p>
                      <p className="font-mono-tabular text-base font-bold text-[#047857]">
                        {opp.fees}
                      </p>
                      {app && (
                        <p className="mt-1 text-xs font-semibold text-[#0B162C] capitalize">
                          Status: {app.status}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full lg:justify-end">
                      <button
                        type="button"
                        onClick={() => setReportTarget(opp)}
                        title="Report listing"
                        className="p-2 text-slate-400 hover:text-rose-700 cursor-pointer"
                      >
                        <Flag className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        disabled={busyId === opp.id || isApplied}
                        onClick={() => handleAction(opp, 'saved')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                          isSaved
                            ? 'bg-slate-100 border-slate-300 text-[#0B162C]'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>{isSaved ? 'Saved' : 'Save'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyId === opp.id || isApplied}
                        onClick={() => handleAction(opp, 'applied')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] disabled:opacity-60 cursor-pointer"
                      >
                        {isApplied && <Check className="w-3.5 h-3.5 text-[#00E676]" />}
                        <span>{isApplied ? 'Applied' : 'Apply Now'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {reportTarget && (
        <ReportModal
          targetId={reportTarget.id}
          targetName={reportTarget.eventName}
          targetCollection="opportunities"
          onClose={() => setReportTarget(null)}
        />
      )}
    </main>
  );
}
