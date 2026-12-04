import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Calendar,
  Check,
  Database,
  Flag,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
} from 'lucide-react';
import { ReportModal } from '../components/ReportModal';
import { VerificationBadge } from '../components/VerificationBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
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

export type OpportunityGroupFilter = 'All' | 'competitions_trials' | 'scholarships_camps';

export function matchesOpportunityGroup(
  opp: Opportunity,
  groupFilter: OpportunityGroupFilter
): boolean {
  if (groupFilter === 'All') return true;
  if (groupFilter === 'competitions_trials') {
    return opp.category === 'Competition' || opp.category === 'Trial' || opp.category === 'Tournament';
  }
  return (
    opp.category === 'Scholarship' ||
    opp.category === 'Camp' ||
    opp.category === 'Talent Identification'
  );
}

interface OpportunitiesPageProps {
  opportunities: Opportunity[];
  applications: Application[];
  initialSportFilter?: 'All' | 'Football' | 'Athletics';
  initialGroupFilter?: OpportunityGroupFilter;
  loadingCatalog?: boolean;
  catalogError?: string;
  samplePreviewMode?: boolean;
  onEnableSamplePreview?: () => void;
  onRetryCatalog?: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function OpportunitiesPage({
  opportunities,
  applications,
  initialSportFilter = 'All',
  initialGroupFilter = 'All',
  loadingCatalog = false,
  catalogError = '',
  samplePreviewMode = false,
  onEnableSamplePreview,
  onRetryCatalog,
  onNavigate,
}: OpportunitiesPageProps) {
  const { firebaseUser, userAccount, athleteProfile, isEmailVerified, isSuspended } = useAuth();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<'All' | 'Football' | 'Athletics'>(initialSportFilter);
  const [groupFilter, setGroupFilter] = useState<OpportunityGroupFilter>(initialGroupFilter);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [areaFilter, setAreaFilter] = useState('All');
  const [feeFilter, setFeeFilter] = useState<'All' | 'Free'>('All');
  const [verificationFilter, setVerificationFilter] = useState<'all' | 'verified' | 'unverified'>('all');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [reportTarget, setReportTarget] = useState<Opportunity | null>(null);

  useEffect(() => {
    setSportFilter(initialSportFilter);
  }, [initialSportFilter]);

  useEffect(() => {
    setGroupFilter(initialGroupFilter);
  }, [initialGroupFilter]);

  const competitionsTrialsCount = useMemo(
    () => opportunities.filter((o) => matchesOpportunityGroup(o, 'competitions_trials')).length,
    [opportunities]
  );

  const scholarshipsCampsCount = useMemo(
    () => opportunities.filter((o) => matchesOpportunityGroup(o, 'scholarships_camps')).length,
    [opportunities]
  );

  const filtered = useMemo(() => {
    return opportunities.filter((opp) => {
      if (sportFilter !== 'All' && opp.sport !== sportFilter) return false;
      if (!matchesOpportunityGroup(opp, groupFilter)) return false;
      if (categoryFilter !== 'All' && opp.category !== categoryFilter) return false;
      if (areaFilter !== 'All' && opp.area !== areaFilter) return false;
      if (feeFilter === 'Free' && opp.feeAmount > 0) return false;
      if (verificationFilter === 'verified' && opp.verificationStatus !== 'verified') return false;
      if (verificationFilter === 'unverified' && opp.verificationStatus === 'verified') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${opp.eventName} ${opp.organiser} ${opp.venue} ${opp.eligibility}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    opportunities,
    sportFilter,
    groupFilter,
    categoryFilter,
    areaFilter,
    feeFilter,
    verificationFilter,
    searchQuery,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSportFilter('All');
    setGroupFilter('All');
    setCategoryFilter('All');
    setAreaFilter('All');
    setFeeFilter('All');
    setVerificationFilter('all');
  };

  const getAppForOpp = (oppId: string) =>
    applications.find((a) => a.opportunityId === oppId);

  const handleAction = async (opp: Opportunity, targetStatus: 'saved' | 'applied') => {
    if (!firebaseUser) {
      showToast('info', 'Sign in or create a free athlete account to save or apply.');
      onNavigate('auth');
      return;
    }
    if (!isEmailVerified) {
      const msg = 'Please verify your email address in your Account panel before saving or applying.';
      setFeedback(msg);
      showToast('error', msg);
      return;
    }
    if (isSuspended) {
      const msg = 'Your SportBridge AI account is currently suspended and cannot save or apply to opportunities.';
      setFeedback(msg);
      showToast('error', msg);
      return;
    }

    const existing = getAppForOpp(opp.id);
    setBusyId(opp.id);
    setFeedback('');
    try {
      if (targetStatus === 'saved' && existing?.status === 'saved') {
        await removeSavedApplication(existing.id);
        const msg = `Removed "${opp.eventName}" from saved opportunities.`;
        setFeedback(msg);
        showToast('info', msg);
      } else {
        await upsertApplication({
          athleteId: firebaseUser.uid,
          athleteName:
            athleteProfile?.fullName || userAccount?.displayName || firebaseUser.displayName || 'Athlete',
          opportunity: opp,
          status: targetStatus,
          existingApp: existing,
        });
        const msg =
          targetStatus === 'applied'
            ? `Application submitted for "${opp.eventName}". Track status in your Athlete Dashboard.`
            : `Saved "${opp.eventName}" to your shortlist.`;
        setFeedback(msg);
        showToast('success', msg);
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to update application.';
      setFeedback(errMsg);
      showToast('error', errMsg);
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
              Save upcoming Football and Athletics trials, submit applications, and track your status. Admin Verified events are strictly distinguished from unverified submissions.
            </p>
          </div>
          {firebaseUser ? (
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
            >
              Track My Applications ({applications.length})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
            >
              Post Opportunity / Apply
            </button>
          )}
        </div>

        {/* Filter Controls */}
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search opportunities"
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

            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              aria-label="Filter by area"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Areas</option>
              {AHMEDABAD_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                value={verificationFilter}
                onChange={(e) =>
                  setVerificationFilter(e.target.value as 'all' | 'verified' | 'unverified')
                }
                aria-label="Filter by verification status"
                className="flex-1 px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="verified">Verified Only</option>
                <option value="unverified">Unverified</option>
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

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[
              {
                id: 'All' as OpportunityGroupFilter,
                label: `All Opportunities (${opportunities.length})`,
              },
              {
                id: 'competitions_trials' as OpportunityGroupFilter,
                label: `Competitions & Trials (${competitionsTrialsCount})`,
              },
              {
                id: 'scholarships_camps' as OpportunityGroupFilter,
                label: `Scholarships & Training Camps (${scholarshipsCampsCount})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setGroupFilter(tab.id);
                  setCategoryFilter('All');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  groupFilter === tab.id
                    ? 'bg-[#0B162C] text-white border-[#0B162C]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
            <span className="tabular-nums">
              Showing {filtered.length} of {opportunities.length} opportunities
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

        {feedback && (
          <div className="mt-4 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
            {feedback}
          </div>
        )}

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

        {/* Opportunities List */}
        {loadingCatalog ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 flex items-center justify-center gap-2.5 text-sm text-slate-600">
            <Loader2 className="w-5 h-5 animate-spin text-[#047857]" />
            <span>Loading competitions and trials from Cloud Firestore...</span>
          </div>
        ) : opportunities.length === 0 ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] uppercase tracking-wider">
              <Database className="w-4 h-4" />
              <span>Database Empty · Zero Fabricated Events</span>
            </div>
            <h2 className="text-xl font-bold text-[#0B162C]">
              No trials, camps, or scholarships are currently published
            </h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto">
              SportBridge AI does not invent competitions or scholarships. Verified academies and organisers can publish real Ahmedabad events and trials from their Partner Dashboard.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="px-5 py-2.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
              >
                Submit an Event / Trial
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
            <h2 className="text-lg font-bold text-[#0B162C]">No matching opportunities found</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try resetting your category, locality, or verification filters to view all active Ahmedabad listings.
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
          <div className="mt-8 space-y-5">
            {filtered.map((opp) => {
              const app = getAppForOpp(opp.id);
              const isApplied =
                app?.status === 'applied' ||
                app?.status === 'shortlisted' ||
                app?.status === 'accepted';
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
                      <VerificationBadge
                        status={opp.verificationStatus}
                        isSampleDemo={opp.isSampleDemo}
                        isDemo={opp.isDemo}
                        dataType={opp.dataType}
                      />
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
                      <span className="font-semibold text-[#0B162C]">Eligibility:</span>{' '}
                      {opp.eligibility}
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
