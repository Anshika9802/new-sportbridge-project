import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Database,
  Eye,
  Loader2,
  Lock,
  Power,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { VerificationBadge } from '../components/VerificationBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DEMO_DATASET_COUNTS } from '../data/demoCatalog';
import {
  deleteDemoDataAdmin,
  isDemoRecord,
  listAllAthleteProfilesAdmin,
  listAllCoachesAdmin,
  listAllFacilitiesAdmin,
  listAllOpportunitiesAdmin,
  listAllReportsAdmin,
  listAllUsersAdmin,
  moderateCoachOrAcademyAdmin,
  moderateFacilityAdmin,
  moderateOpportunityAdmin,
  resetDemoDataAdmin,
  seedDemoCatalogToFirestore,
  setDemoModeEnabledAdmin,
  subscribeDemoModeSettings,
  updateReportAdmin,
  updateUserStatusAdmin,
} from '../services/firestoreService';
import type {
  AthleteProfile,
  CoachOrAcademy,
  DemoModeSettings,
  Facility,
  Opportunity,
  Report,
  UserAccount,
  UserRole,
  VerificationStatus,
} from '../types/sportbridge';

type DemoInspectorCategory =
  | 'all'
  | 'football_academies'
  | 'football_coaches'
  | 'football_facilities'
  | 'athletics_coaches'
  | 'athletics_facilities'
  | 'competitions_trials'
  | 'scholarships_camps'
  | 'athlete_profiles';

export function AdminDashboardPage() {
  const { firebaseUser, userAccount, isAdmin, isEmailVerified } = useAuth();
  const { showToast } = useToast();
  const adminEmail = userAccount?.email || firebaseUser?.email || 'admin';
  const isAuthorisedAdmin = Boolean(firebaseUser && isEmailVerified && isAdmin);

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [athletes, setAthletes] = useState<AthleteProfile[]>([]);
  const [coaches, setCoaches] = useState<CoachOrAcademy[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [reports, setReports] = useState<Report[]>([]);

  const [demoSettings, setDemoSettings] = useState<DemoModeSettings | null>(null);
  const [demoSettingsLoaded, setDemoSettingsLoaded] = useState(false);
  const [demoInspectorOpen, setDemoInspectorOpen] = useState(true);
  const [demoCategory, setDemoCategory] = useState<DemoInspectorCategory>('all');
  const [pendingDemoAction, setPendingDemoAction] = useState<null | 'reset' | 'delete'>(null);

  const [moderationTab, setModerationTab] = useState<'coaches' | 'facilities' | 'opportunities'>('coaches');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const unsub = subscribeDemoModeSettings((settings) => {
      setDemoSettings(settings);
      setDemoSettingsLoaded(true);
    });
    return () => unsub();
  }, []);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [u, a, c, f, o, r] = await Promise.all([
        listAllUsersAdmin(),
        listAllAthleteProfilesAdmin(),
        listAllCoachesAdmin(),
        listAllFacilitiesAdmin(),
        listAllOpportunitiesAdmin(),
        listAllReportsAdmin(),
      ]);
      setUsers(u);
      setAthletes(a);
      setCoaches(c);
      setFacilities(f);
      setOpportunities(o);
      setReports(r);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load admin records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthorisedAdmin) {
      setLoading(false);
      return;
    }
    loadAdminData();
  }, [isAuthorisedAdmin, loadAdminData]);

  // Separate LIVE genuine records from DEMO records
  const liveCoaches = useMemo(() => coaches.filter((c) => !isDemoRecord(c)), [coaches]);
  const liveFacilities = useMemo(() => facilities.filter((f) => !isDemoRecord(f)), [facilities]);
  const liveOpportunities = useMemo(
    () => opportunities.filter((o) => !isDemoRecord(o)),
    [opportunities]
  );
  const liveAthletes = useMemo(() => athletes.filter((a) => !isDemoRecord(a)), [athletes]);

  const demoCoaches = useMemo(() => coaches.filter((c) => isDemoRecord(c)), [coaches]);
  const demoFacilities = useMemo(() => facilities.filter((f) => isDemoRecord(f)), [facilities]);
  const demoOpportunities = useMemo(
    () => opportunities.filter((o) => isDemoRecord(o)),
    [opportunities]
  );
  const demoAthletes = useMemo(() => athletes.filter((a) => isDemoRecord(a)), [athletes]);

  const demoFootballAcademies = useMemo(
    () => demoCoaches.filter((c) => c.listingType === 'academy' && c.sport === 'Football'),
    [demoCoaches]
  );
  const demoFootballCoaches = useMemo(
    () => demoCoaches.filter((c) => c.listingType === 'coach' && c.sport === 'Football'),
    [demoCoaches]
  );
  const demoAthleticsCoaches = useMemo(
    () => demoCoaches.filter((c) => c.listingType === 'coach' && c.sport === 'Athletics'),
    [demoCoaches]
  );
  const demoFootballFacilities = useMemo(
    () => demoFacilities.filter((f) => f.sport === 'Football'),
    [demoFacilities]
  );
  const demoAthleticsFacilities = useMemo(
    () => demoFacilities.filter((f) => f.sport === 'Athletics'),
    [demoFacilities]
  );
  const demoCompetitionsTrials = useMemo(
    () =>
      demoOpportunities.filter((o) =>
        ['Competition', 'Trial', 'Tournament'].includes(o.category)
      ),
    [demoOpportunities]
  );
  const demoScholarshipsCamps = useMemo(
    () =>
      demoOpportunities.filter((o) =>
        ['Scholarship', 'Camp', 'Talent Identification'].includes(o.category)
      ),
    [demoOpportunities]
  );

  const totalDemoInDb =
    demoCoaches.length + demoFacilities.length + demoOpportunities.length + demoAthletes.length;
  const demoModeEnabled = Boolean(demoSettings?.demoModeEnabled);

  const handleSeedDemo = async () => {
    if (!isAuthorisedAdmin) return;
    setBusy(true);
    setPendingDemoAction(null);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await seedDemoCatalogToFirestore();
      await setDemoModeEnabledAdmin(true, DEMO_DATASET_COUNTS.total, adminEmail);
      const msg =
        res.totalSeeded === 0
          ? `All ${DEMO_DATASET_COUNTS.total} DEMO records are already stored in Firestore and Demo Mode is ON.`
          : `Seeded ${res.totalSeeded} new DEMO records (${res.coachesSeeded} coaches/academies, ${res.facilitiesSeeded} facilities, ${res.opportunitiesSeeded} opportunities, ${res.athletesSeeded} athlete profiles) and enabled Demo Mode. Genuine records untouched.`;
      setStatusMsg(msg);
      showToast('success', 'Demo data seeded into Firestore and Demo Mode switched ON.');
      await loadAdminData();
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Failed to seed demo records.';
      setErrorMsg(errText);
      showToast('error', errText);
    } finally {
      setBusy(false);
    }
  };

  const handleResetDemo = async () => {
    if (!isAuthorisedAdmin) return;
    setBusy(true);
    setStatusMsg('');
    setErrorMsg('');
    setPendingDemoAction(null);
    try {
      const res = await resetDemoDataAdmin(adminEmail);
      setStatusMsg(
        `Reset complete: cleared ${res.deletedTotal} old DEMO records and freshly seeded ${res.seededTotal} DEMO records. Genuine user and provider records were untouched.`
      );
      showToast('success', `Demo dataset reset (${res.seededTotal} records ready).`);
      await loadAdminData();
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Failed to reset demo dataset.';
      setErrorMsg(errText);
      showToast('error', errText);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDemo = async () => {
    if (!isAuthorisedAdmin) return;
    setBusy(true);
    setStatusMsg('');
    setErrorMsg('');
    setPendingDemoAction(null);
    try {
      const res = await deleteDemoDataAdmin(adminEmail);
      setStatusMsg(
        `Deleted ${res.totalDeleted} DEMO records (${res.deletedCoaches} coaches/academies, ${res.deletedFacilities} facilities, ${res.deletedOpportunities} opportunities, ${res.deletedAthletes} athlete profiles). Genuine user and provider records were preserved.`
      );
      showToast('info', `Removed ${res.totalDeleted} demo records from Firestore.`);
      await loadAdminData();
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Failed to delete demo records.';
      setErrorMsg(errText);
      showToast('error', errText);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleDemoMode = async () => {
    if (!isAuthorisedAdmin) return;
    setBusy(true);
    setPendingDemoAction(null);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const nextState = !demoModeEnabled;
      await setDemoModeEnabledAdmin(nextState, totalDemoInDb, adminEmail);
      setStatusMsg(
        nextState
          ? `Demo Mode switched ON and saved to Firestore. ${totalDemoInDb === 0 ? 'Click "Seed Missing Demo Data (61)" if you also want all 61 DEMO records stored in Firestore (preview listings are already active).' : 'Clearly badged DEMO listings are now visible across the platform.'}`
          : 'Demo Mode switched OFF and saved to Firestore. Public pages now hide all DEMO listings and show live genuine records only.'
      );
      showToast('info', `Demo Mode switched ${nextState ? 'ON' : 'OFF'}.`);
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Failed to update Demo Mode toggle.';
      setErrorMsg(errText);
      showToast('error', errText);
    } finally {
      setBusy(false);
    }
  };

  const runModeration = async (id: string, fn: () => Promise<void>, successMessage: string) => {
    setActionId(id);
    setErrorMsg('');
    try {
      await fn();
      showToast('success', successMessage);
      await loadAdminData();
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Moderation update failed.';
      setErrorMsg(errText);
      showToast('error', errText);
    } finally {
      setActionId(null);
    }
  };

  const pendingCoaches = liveCoaches.filter((c) => c.verificationStatus === 'pending');
  const pendingFacilities = liveFacilities.filter((f) => f.verificationStatus === 'pending');
  const pendingOpportunities = liveOpportunities.filter((o) => o.verificationStatus === 'pending');
  const totalPending =
    pendingCoaches.length + pendingFacilities.length + pendingOpportunities.length;

  const registeredCoachesCount = users.filter((u) => u.role === 'coach').length;
  const registeredAcademiesCount = users.filter((u) => u.role === 'academy').length;
  const registeredAthletesCount = Math.max(
    liveAthletes.length,
    users.filter((u) => u.role === 'athlete').length
  );
  const openReports = reports.filter((r) => r.status === 'open');

  // Unified row view for the Demo Records Inspector
  const demoRows = useMemo(() => {
    type DemoRow = {
      id: string;
      group: DemoInspectorCategory;
      groupLabel: string;
      title: string;
      sport: string;
      area: string;
      meta: string;
      contact: string;
    };

    const rows: DemoRow[] = [
      ...demoFootballAcademies.map((c) => ({
        id: c.id,
        group: 'football_academies' as const,
        groupLabel: 'Football Academy',
        title: c.name,
        sport: c.sport,
        area: c.area,
        meta: `₹${c.monthlyFee}/mo · ${c.ageGroups?.join(', ') || 'All ages'} · ${c.timings[0] || ''}`,
        contact: `${c.contactPhone} · ${c.contactEmail}`,
      })),
      ...demoFootballCoaches.map((c) => ({
        id: c.id,
        group: 'football_coaches' as const,
        groupLabel: 'Football Coach',
        title: c.name,
        sport: c.sport,
        area: c.area,
        meta: `₹${c.monthlyFee}/mo · ${c.experienceYears} yrs · ${c.coachingCategory || 'Coach'}`,
        contact: `${c.contactPhone} · ${c.contactEmail}`,
      })),
      ...demoAthleticsCoaches.map((c) => ({
        id: c.id,
        group: 'athletics_coaches' as const,
        groupLabel: 'Athletics Coach',
        title: c.name,
        sport: c.sport,
        area: c.area,
        meta: `₹${c.monthlyFee}/mo · ${c.experienceYears} yrs · ${c.coachingCategory || 'Coach'}`,
        contact: `${c.contactPhone} · ${c.contactEmail}`,
      })),
      ...demoFootballFacilities.map((f) => ({
        id: f.id,
        group: 'football_facilities' as const,
        groupLabel: 'Football Facility',
        title: f.name,
        sport: f.sport,
        area: f.area,
        meta: `${f.facilityType} · ${f.pricingLabel}`,
        contact: f.contactInfo,
      })),
      ...demoAthleticsFacilities.map((f) => ({
        id: f.id,
        group: 'athletics_facilities' as const,
        groupLabel: 'Athletics Facility',
        title: f.name,
        sport: f.sport,
        area: f.area,
        meta: `${f.facilityType} · ${f.pricingLabel}`,
        contact: f.contactInfo,
      })),
      ...demoCompetitionsTrials.map((o) => ({
        id: o.id,
        group: 'competitions_trials' as const,
        groupLabel: `Opportunity (${o.category})`,
        title: o.eventName,
        sport: o.sport,
        area: o.area,
        meta: `${o.eventDate} · ${o.fees}`,
        contact: o.organiser,
      })),
      ...demoScholarshipsCamps.map((o) => ({
        id: o.id,
        group: 'scholarships_camps' as const,
        groupLabel: `Opportunity (${o.category})`,
        title: o.eventName,
        sport: o.sport,
        area: o.area,
        meta: `${o.eventDate} · ${o.fees}`,
        contact: o.organiser,
      })),
      ...demoAthletes.map((a) => ({
        id: a.id || a.userId,
        group: 'athlete_profiles' as const,
        groupLabel: 'Athlete Profile',
        title: `${a.fullName} (Age ${a.age})`,
        sport: a.preferredSport,
        area: a.area,
        meta: `${a.experienceLevel} · ${a.skillLevel} · Budget ₹${a.monthlyBudget}/mo`,
        contact: a.guardianContact ? `Guardian: ${a.guardianContact}` : 'Adult demo profile',
      })),
    ];

    if (demoCategory === 'all') return rows;
    return rows.filter((r) => r.group === demoCategory);
  }, [
    demoCategory,
    demoFootballAcademies,
    demoFootballCoaches,
    demoAthleticsCoaches,
    demoFootballFacilities,
    demoAthleticsFacilities,
    demoCompetitionsTrials,
    demoScholarshipsCamps,
    demoAthletes,
  ]);

  if (!isAuthorisedAdmin) {
    return (
      <div className="bg-white border border-rose-200 rounded-xl p-8 text-center space-y-3">
        <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-bold text-[#0B162C]">Authorised Administrator Access Required</h2>
        <p className="text-xs text-slate-600 max-w-md mx-auto">
          Only verified platform administrators can access Demo Data Management, Demo Mode ON/OFF controls, or listing verification approvals.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
            Administrator Governance Console
          </p>
          <h2 className="text-2xl font-bold text-[#0B162C]">
            Demo Data Management, Verification & Moderation
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Admin-only workspace to switch Demo Mode ON/OFF, manage pre-launch DEMO data, and verify genuine listings.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAdminData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 bg-white text-xs font-semibold text-[#0B162C] rounded-lg hover:bg-slate-50 cursor-pointer w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Console</span>
        </button>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* ADMIN-ONLY DEMO DATA MANAGEMENT */}
      <section
        id="demo-data-management"
        className="bg-white border-2 border-[#0B162C]/20 rounded-xl p-6 space-y-5 shadow-xs"
      >
        {/* Top Row: Clear Title + Live Status Box + Interactive Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-slate-200">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#0B162C] text-white text-[11px] font-bold uppercase tracking-wide">
                Admin Only
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-950 text-[11px] font-bold uppercase tracking-wide">
                Pre-Launch Testing
              </span>
            </div>
            <h3 className="text-xl font-bold text-[#0B162C] flex items-center gap-2">
              <Database className="w-5 h-5 text-[#047857]" />
              <span>Demo Data Management</span>
            </h3>
            <p className="text-xs text-slate-600 max-w-2xl">
              Control platform-wide Demo Mode visibility and manage the {DEMO_DATASET_COUNTS.total} fictional Ahmedabad DEMO records (
              <strong className="text-[#0B162C]">{totalDemoInDb} / {DEMO_DATASET_COUNTS.total}</strong> currently saved in Firestore).
              Genuine user and provider records are never modified or deleted.
            </p>
          </div>

          {/* Persistent Demo Mode Status + Toggle Switch */}
          <div
            className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border ${
              demoModeEnabled
                ? 'bg-emerald-50/80 border-emerald-300'
                : 'bg-slate-50 border-slate-300'
            }`}
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Demo Mode Status
              </p>
              <div className="mt-1 flex items-center gap-2">
                <span
                  className={`inline-block w-2.5 h-2.5 rounded-full ${
                    demoModeEnabled ? 'bg-[#047857]' : 'bg-slate-400'
                  }`}
                />
                <span className="text-lg font-extrabold text-[#0B162C]" data-testid="demo-mode-status">
                  {demoSettingsLoaded ? (demoModeEnabled ? 'ON' : 'OFF') : 'Loading...'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {demoModeEnabled
                  ? 'Demo listings are visible across public pages'
                  : 'Demo listings are hidden (live records only)'}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={demoModeEnabled}
                aria-label="Toggle Demo Mode ON or OFF"
                onClick={handleToggleDemoMode}
                disabled={busy || !demoSettingsLoaded}
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 border-transparent transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#0B162C] ${
                  demoModeEnabled ? 'bg-[#047857]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                    demoModeEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={handleToggleDemoMode}
                disabled={busy || !demoSettingsLoaded}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                  demoModeEnabled
                    ? 'bg-white text-[#0B162C] border-slate-300 hover:bg-slate-100'
                    : 'bg-[#047857] text-white border-[#047857] hover:bg-[#065f46]'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                <span>{demoModeEnabled ? 'Turn Demo Mode OFF' : 'Turn Demo Mode ON'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSeedDemo}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] disabled:opacity-50 cursor-pointer"
            >
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Database className="w-3.5 h-3.5 text-[#00E676]" />
              )}
              <span>Seed Missing Demo Data ({DEMO_DATASET_COUNTS.total})</span>
            </button>

            <button
              type="button"
              onClick={() => setPendingDemoAction('reset')}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-slate-300 bg-white text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </button>

            <button
              type="button"
              onClick={() => setPendingDemoAction('delete')}
              disabled={busy || totalDemoInDb === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold rounded-lg hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Demo Records</span>
            </button>
          </div>

          <p className="text-[11px] text-slate-500">
            Firestore persistence: <code className="bg-slate-100 px-1 rounded">platformSettings/demoMode</code>
            {demoSettings?.updatedBy ? ` · Updated by ${demoSettings.updatedBy}` : ''}
          </p>
        </div>

        {/* Confirmation Prompt Before Resetting or Deleting Demo Data */}
        {pendingDemoAction && (
          <div
            role="alertdialog"
            aria-label={pendingDemoAction === 'reset' ? 'Confirm Reset Demo Data' : 'Confirm Delete Demo Records'}
            className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-2.5 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  {pendingDemoAction === 'reset'
                    ? 'Confirm Reset Demo Data?'
                    : `Confirm Delete ${totalDemoInDb} Demo Records?`}
                </p>
                <p className="mt-0.5 text-amber-900">
                  {pendingDemoAction === 'reset'
                    ? `This will clear existing DEMO records (${totalDemoInDb}) and freshly seed all ${DEMO_DATASET_COUNTS.total} fictional Ahmedabad DEMO records. Genuine user and provider records will NOT be modified or deleted.`
                    : `This will permanently remove all ${totalDemoInDb} DEMO records (isDemo: true, dataType: "DEMO") from Firestore. Genuine user and provider records will NOT be modified or deleted.`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={pendingDemoAction === 'reset' ? handleResetDemo : handleDeleteDemo}
                disabled={busy}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-white text-xs font-bold rounded-lg cursor-pointer disabled:opacity-50 ${
                  pendingDemoAction === 'delete'
                    ? 'bg-rose-700 hover:bg-rose-800'
                    : 'bg-[#0B162C] hover:bg-[#132240]'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {pendingDemoAction === 'reset' ? 'Confirm Reset Demo Data' : 'Confirm Delete Demo Records'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPendingDemoAction(null)}
                disabled={busy}
                className="px-3 py-2 border border-slate-300 bg-white text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* 8-Category Demo Inventory Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {[
            { label: 'Football Academies', actual: demoFootballAcademies.length, target: DEMO_DATASET_COUNTS.footballAcademies },
            { label: 'Football Coaches', actual: demoFootballCoaches.length, target: DEMO_DATASET_COUNTS.footballCoaches },
            { label: 'Football Facilities', actual: demoFootballFacilities.length, target: DEMO_DATASET_COUNTS.footballFacilities },
            { label: 'Athletics Coaches', actual: demoAthleticsCoaches.length, target: DEMO_DATASET_COUNTS.athleticsCoaches },
            { label: 'Athletics Facilities', actual: demoAthleticsFacilities.length, target: DEMO_DATASET_COUNTS.athleticsFacilities },
            { label: 'Competitions & Trials', actual: demoCompetitionsTrials.length, target: DEMO_DATASET_COUNTS.competitionsAndTrials },
            { label: 'Scholarships & Camps', actual: demoScholarshipsCamps.length, target: DEMO_DATASET_COUNTS.scholarshipsAndCamps },
            { label: 'Athlete Profiles', actual: demoAthletes.length, target: DEMO_DATASET_COUNTS.athleteProfiles },
          ].map((item) => (
            <div key={item.label} className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3">
              <p className="font-mono-tabular text-lg font-bold text-[#0B162C] tabular-nums">
                {loading ? '—' : `${item.actual}/${item.target}`}
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{item.label}</p>
            </div>
          ))}
        </div>

        {/* View All Demo Records Inspector */}
        <div className="pt-2 border-t border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setDemoInspectorOpen((v) => !v)}
              className="inline-flex items-center gap-2 text-sm font-bold text-[#0B162C] cursor-pointer"
            >
              <Eye className="w-4 h-4 text-[#047857]" />
              <span>View All Demo Records in Firestore ({totalDemoInDb})</span>
              <span className="text-xs font-medium text-slate-500">
                {demoInspectorOpen ? '— Hide' : '— Expand'}
              </span>
            </button>
          </div>

          {demoInspectorOpen && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: `All (${totalDemoInDb})` },
                  { id: 'football_academies', label: `Football Academies (${demoFootballAcademies.length})` },
                  { id: 'football_coaches', label: `Football Coaches (${demoFootballCoaches.length})` },
                  { id: 'football_facilities', label: `Football Facilities (${demoFootballFacilities.length})` },
                  { id: 'athletics_coaches', label: `Athletics Coaches (${demoAthleticsCoaches.length})` },
                  { id: 'athletics_facilities', label: `Athletics Facilities (${demoAthleticsFacilities.length})` },
                  { id: 'competitions_trials', label: `Competitions & Trials (${demoCompetitionsTrials.length})` },
                  { id: 'scholarships_camps', label: `Scholarships & Camps (${demoScholarshipsCamps.length})` },
                  { id: 'athlete_profiles', label: `Athlete Profiles (${demoAthletes.length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDemoCategory(tab.id as DemoInspectorCategory)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                      demoCategory === tab.id
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {totalDemoInDb === 0 ? (
                <div className="p-5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
                  <span>
                    0 DEMO records are currently stored in Firestore. Click <strong>Seed Missing Demo Data ({DEMO_DATASET_COUNTS.total})</strong> to populate all fictional Ahmedabad test records.
                  </span>
                </div>
              ) : (
                <div className="overflow-x-auto max-h-96 overflow-y-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-2 px-3 font-semibold">Badge</th>
                        <th className="py-2 px-3 font-semibold">Category</th>
                        <th className="py-2 px-3 font-semibold">Name / Title</th>
                        <th className="py-2 px-3 font-semibold">Sport · Area</th>
                        <th className="py-2 px-3 font-semibold">Details</th>
                        <th className="py-2 px-3 font-semibold">Test Contact</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {demoRows.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3">
                            <VerificationBadge status="sample_demo" isDemo dataType="DEMO" compact />
                          </td>
                          <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{row.groupLabel}</td>
                          <td className="py-2 px-3 font-semibold text-[#0B162C]">{row.title}</td>
                          <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                            {row.sport} · {row.area}
                          </td>
                          <td className="py-2 px-3 text-slate-600">{row.meta}</td>
                          <td className="py-2 px-3 text-slate-500 font-mono-tabular">{row.contact}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Genuine Platform KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
        {[
          { label: 'Live Athletes', value: registeredAthletesCount },
          { label: 'Live Coaches', value: registeredCoachesCount },
          { label: 'Live Academies', value: registeredAcademiesCount },
          { label: 'Live Facilities', value: liveFacilities.length },
          { label: 'Live Opportunities', value: liveOpportunities.length },
          { label: 'Pending Reviews', value: totalPending },
          { label: 'Open Reports', value: openReports.length },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="font-mono-tabular text-2xl font-bold text-[#0B162C] tabular-nums">
              {loading ? '—' : stat.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Pending Verification Queue (Live Submissions Only) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#0B162C] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#047857]" />
            <span>Pending Verification Requests — Live Submissions ({totalPending})</span>
          </h3>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#047857]" />
            <span>Loading verification queue...</span>
          </p>
        ) : totalPending === 0 ? (
          <p className="text-sm text-slate-500">
            All submitted genuine coaches, academies, facilities, and opportunities have been reviewed. (DEMO records are excluded from verification approval.)
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {pendingCoaches.map((c) => (
              <div key={c.id} className="py-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-[#0B162C] text-[11px] font-bold">
                      {c.listingType === 'academy' ? 'Sports Academy' : 'Individual Coach'}
                    </span>
                    <span className="text-xs text-slate-500">
                      {c.sport} · {c.area} · {c.experienceYears} yrs exp
                    </span>
                    <VerificationBadge
                      status={c.verificationStatus}
                      isSampleDemo={c.isSampleDemo}
                      isDemo={c.isDemo}
                      dataType={c.dataType}
                      compact
                    />
                  </div>
                  <p className="text-sm font-bold text-[#0B162C]">{c.name}</p>
                  <p className="text-xs text-slate-600">
                    <strong>Qualifications:</strong> {c.qualifications} · <strong>Fee:</strong> ₹{c.monthlyFee}/mo
                  </p>
                  {c.headCoachName && (
                    <p className="text-xs text-slate-600">
                      <strong>Head Coach / Director:</strong> {c.headCoachName}
                      {c.coachCount ? ` (${c.coachCount} coaches)` : ''}
                    </p>
                  )}
                  {c.sessionFormat && (
                    <p className="text-xs text-slate-600">
                      <strong>Format:</strong> {c.sessionFormat}
                      {c.languagesSpoken?.length ? ` · Languages: ${c.languagesSpoken.join(', ')}` : ''}
                    </p>
                  )}
                  {c.address && (
                    <p className="text-xs text-slate-600">
                      <strong>Address:</strong> {c.address}
                    </p>
                  )}
                  <p className="text-xs text-slate-600">
                    <strong>Verification Contact (Admin Only):</strong> {c.contactPhone} · {c.contactEmail}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                    {c.description}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={actionId === c.id}
                    onClick={() =>
                      runModeration(
                        c.id,
                        () => moderateCoachOrAcademyAdmin(c.id, { verificationStatus: 'verified' }),
                        `Approved and published "${c.name}" to the Coaching Directory.`
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#047857] text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve &amp; Publish</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionId === c.id}
                    onClick={() =>
                      runModeration(
                        c.id,
                        () => moderateCoachOrAcademyAdmin(c.id, { verificationStatus: 'rejected' }),
                        `Rejected "${c.name}". It will remain hidden from public listings.`
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}

            {pendingFacilities.map((f) => (
              <div key={f.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Facility ({f.facilityType}) · {f.sport} · {f.area}
                  </p>
                  <p className="text-sm font-bold text-[#0B162C]">{f.name}</p>
                  <p className="text-xs text-slate-600">{f.address}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={actionId === f.id}
                    onClick={() =>
                      runModeration(
                        f.id,
                        () => moderateFacilityAdmin(f.id, 'verified'),
                        `Verified facility "${f.name}".`
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#047857] text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionId === f.id}
                    onClick={() =>
                      runModeration(
                        f.id,
                        () => moderateFacilityAdmin(f.id, 'rejected'),
                        `Rejected facility "${f.name}".`
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}

            {pendingOpportunities.map((o) => (
              <div key={o.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Opportunity ({o.category}) · {o.sport} · {o.area}
                  </p>
                  <p className="text-sm font-bold text-[#0B162C]">{o.eventName}</p>
                  <p className="text-xs text-slate-600">
                    {o.organiser} · {o.eventDate}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={actionId === o.id}
                    onClick={() =>
                      runModeration(
                        o.id,
                        () => moderateOpportunityAdmin(o.id, 'verified'),
                        `Verified event "${o.eventName}".`
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#047857] text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionId === o.id}
                    onClick={() =>
                      runModeration(
                        o.id,
                        () => moderateOpportunityAdmin(o.id, 'rejected'),
                        `Rejected event "${o.eventName}".`
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Genuine Directory Listings Moderation */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[#0B162C]">
              Live Directory Verification & Moderation
            </h3>
            <p className="text-xs text-slate-500">
              Only genuine submissions (<code className="bg-slate-100 px-1 rounded">dataType: &quot;LIVE&quot;</code>) appear here and are eligible for Admin Verified approval.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {[
              { id: 'coaches', label: `Coaches (${liveCoaches.length})` },
              { id: 'facilities', label: `Facilities (${liveFacilities.length})` },
              { id: 'opportunities', label: `Opportunities (${liveOpportunities.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModerationTab(tab.id as typeof moderationTab)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  moderationTab === tab.id ? 'bg-white text-[#0B162C] shadow-xs' : 'text-slate-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {moderationTab === 'coaches' && (
          liveCoaches.length === 0 ? (
            <p className="text-sm text-slate-500">No genuine coaching submissions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4 font-semibold">Name</th>
                    <th className="py-2 pr-4 font-semibold">Sport / Area</th>
                    <th className="py-2 pr-4 font-semibold text-right">Fee</th>
                    <th className="py-2 pr-4 font-semibold">Verification</th>
                    <th className="py-2 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {liveCoaches.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-semibold text-[#0B162C]">{c.name}</td>
                      <td className="py-2.5 pr-4 text-slate-600">
                        {c.sport} · {c.area}
                      </td>
                      <td className="py-2.5 pr-4 text-right font-mono-tabular tabular-nums">
                        ₹{c.monthlyFee}
                      </td>
                      <td className="py-2.5 pr-4">
                        <VerificationBadge
                          status={c.verificationStatus}
                          isSampleDemo={c.isSampleDemo}
                          isDemo={c.isDemo}
                          dataType={c.dataType}
                          compact
                        />
                      </td>
                      <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                        <select
                          aria-label={`Verification status for ${c.name}`}
                          value={c.verificationStatus}
                          disabled={actionId === c.id}
                          onChange={(e) =>
                            runModeration(
                              c.id,
                              () =>
                                moderateCoachOrAcademyAdmin(c.id, {
                                  verificationStatus: e.target.value as VerificationStatus,
                                }),
                              `Updated verification status for "${c.name}".`
                            )
                          }
                          className="px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                        >
                          <option value="pending">pending</option>
                          <option value="verified">verified</option>
                          <option value="rejected">rejected</option>
                        </select>
                        <button
                          type="button"
                          disabled={actionId === c.id}
                          onClick={() =>
                            runModeration(
                              c.id,
                              () => moderateCoachOrAcademyAdmin(c.id, { isFeatured: !c.isFeatured }),
                              `${c.isFeatured ? 'Removed featured flag from' : 'Featured'} "${c.name}".`
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded-md cursor-pointer"
                        >
                          <Star
                            className={`w-3 h-3 ${
                              c.isFeatured ? 'text-amber-500 fill-amber-500' : 'text-slate-400'
                            }`}
                          />
                          <span>{c.isFeatured ? 'Featured' : 'Feature'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {moderationTab === 'facilities' && (
          liveFacilities.length === 0 ? (
            <p className="text-sm text-slate-500">No genuine facility submissions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4 font-semibold">Facility</th>
                    <th className="py-2 pr-4 font-semibold">Type / Area</th>
                    <th className="py-2 pr-4 font-semibold">Pricing</th>
                    <th className="py-2 pr-4 font-semibold">Verification</th>
                    <th className="py-2 font-semibold text-right">Status Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {liveFacilities.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-semibold text-[#0B162C]">{f.name}</td>
                      <td className="py-2.5 pr-4 text-slate-600">
                        {f.facilityType} · {f.area}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">{f.pricingLabel}</td>
                      <td className="py-2.5 pr-4">
                        <VerificationBadge
                          status={f.verificationStatus}
                          isSampleDemo={f.isSampleDemo}
                          isDemo={f.isDemo}
                          dataType={f.dataType}
                          compact
                        />
                      </td>
                      <td className="py-2.5 text-right">
                        <select
                          aria-label={`Verification status for ${f.name}`}
                          value={f.verificationStatus}
                          disabled={actionId === f.id}
                          onChange={(e) =>
                            runModeration(
                              f.id,
                              () => moderateFacilityAdmin(f.id, e.target.value as VerificationStatus),
                              `Updated verification status for "${f.name}".`
                            )
                          }
                          className="px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                        >
                          <option value="pending">pending</option>
                          <option value="verified">verified</option>
                          <option value="rejected">rejected</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {moderationTab === 'opportunities' && (
          liveOpportunities.length === 0 ? (
            <p className="text-sm text-slate-500">No genuine opportunity submissions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4 font-semibold">Event</th>
                    <th className="py-2 pr-4 font-semibold">Sport / Category</th>
                    <th className="py-2 pr-4 font-semibold">Date</th>
                    <th className="py-2 pr-4 font-semibold">Verification</th>
                    <th className="py-2 font-semibold text-right">Status Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {liveOpportunities.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-semibold text-[#0B162C]">{o.eventName}</td>
                      <td className="py-2.5 pr-4 text-slate-600">
                        {o.sport} · {o.category}
                      </td>
                      <td className="py-2.5 pr-4 font-mono-tabular tabular-nums">{o.eventDate}</td>
                      <td className="py-2.5 pr-4">
                        <VerificationBadge
                          status={o.verificationStatus}
                          isSampleDemo={o.isSampleDemo}
                          isDemo={o.isDemo}
                          dataType={o.dataType}
                          compact
                        />
                      </td>
                      <td className="py-2.5 text-right">
                        <select
                          aria-label={`Verification status for ${o.eventName}`}
                          value={o.verificationStatus}
                          disabled={actionId === o.id}
                          onChange={(e) =>
                            runModeration(
                              o.id,
                              () => moderateOpportunityAdmin(o.id, e.target.value as VerificationStatus),
                              `Updated verification status for "${o.eventName}".`
                            )
                          }
                          className="px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                        >
                          <option value="pending">pending</option>
                          <option value="verified">verified</option>
                          <option value="rejected">rejected</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </section>

      {/* Reported Listings */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-bold text-[#0B162C]">Reported Listings ({reports.length})</h3>
        {reports.length === 0 ? (
          <p className="text-sm text-slate-500">No user reports submitted.</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {reports.map((rep) => (
              <div key={rep.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#0B162C]">
                    {rep.targetName} ·{' '}
                    <span className="capitalize text-xs font-semibold text-rose-700">{rep.status}</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{rep.reason}</p>
                </div>
                {rep.status === 'open' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={actionId === rep.id}
                      onClick={() =>
                        runModeration(
                          rep.id,
                          () => updateReportAdmin(rep.id, 'resolved', 'Reviewed by administrator'),
                          `Resolved report for "${rep.targetName}".`
                        )
                      }
                      className="px-3 py-1.5 bg-[#047857] text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      disabled={actionId === rep.id}
                      onClick={() =>
                        runModeration(
                          rep.id,
                          () => updateReportAdmin(rep.id, 'dismissed', 'No issue found'),
                          `Dismissed report for "${rep.targetName}".`
                        )
                      }
                      className="px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* User Management & Platform Activity */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-bold text-[#0B162C]">User Management ({users.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-semibold">Name</th>
                <th className="py-2 pr-4 font-semibold">Email</th>
                <th className="py-2 pr-4 font-semibold">Role</th>
                <th className="py-2 pr-4 font-semibold">Status</th>
                <th className="py-2 font-semibold text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.uid} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-semibold text-[#0B162C]">{u.displayName}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{u.email}</td>
                  <td className="py-2.5 pr-4 capitalize">
                    <select
                      aria-label={`Role for ${u.displayName}`}
                      value={u.role}
                      disabled={actionId === u.uid}
                      onChange={(e) =>
                        runModeration(
                          u.uid,
                          () => updateUserStatusAdmin(u.uid, u.accountStatus, e.target.value as UserRole),
                          `Updated role for ${u.displayName}.`
                        )
                      }
                      className="px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                    >
                      <option value="athlete">athlete</option>
                      <option value="coach">coach</option>
                      <option value="academy">academy</option>
                      <option value="facility_owner">facility_owner</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-2.5 pr-4 capitalize">{u.accountStatus}</td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      disabled={actionId === u.uid}
                      onClick={() => {
                        const next = u.accountStatus === 'active' ? 'suspended' : 'active';
                        runModeration(
                          u.uid,
                          () => updateUserStatusAdmin(u.uid, next),
                          `Set ${u.displayName} status to ${next}.`
                        );
                      }}
                      className="px-2.5 py-1 border border-slate-300 rounded hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      {u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
