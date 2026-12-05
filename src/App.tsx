import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlaskConical, ShieldCheck } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SportBridgeAssistant } from './components/SportBridgeAssistant';
import { SportsOpportunityAnalyticsSection } from './components/SportsOpportunityAnalyticsSection';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import {
  DEMO_ATHLETE_PROFILES,
  DEMO_COACHES_AND_ACADEMIES,
  DEMO_FACILITIES,
  DEMO_OPPORTUNITIES,
} from './data/demoCatalog';
import { AboutPage } from './pages/AboutPage';
import { AIRecommendationsPage } from './pages/AIRecommendationsPage';
import { AthleteDashboardPage } from './pages/AthleteDashboardPage';
import { AthleteProfilesPage } from './pages/AthleteProfilesPage';
import { AuthPage } from './pages/AuthPage';
import { CoachingDirectoryPage } from './pages/CoachingDirectoryPage';
import { DashboardShellPage } from './pages/DashboardShellPage';
import { ExploreDemoDataPage } from './pages/ExploreDemoDataPage';
import { FacilitiesPage } from './pages/FacilitiesPage';
import { FindOpportunitiesPage } from './pages/FindOpportunitiesPage';
import { HomePage, type DirectoryPresetOptions } from './pages/HomePage';
import { InfoPages } from './pages/InfoPages';
import { OpportunitiesPage, type OpportunityGroupFilter } from './pages/OpportunitiesPage';
import { PartnerRegistrationPage } from './pages/PartnerRegistrationPage';
import {
  isDemoRecord,
  subscribeAthleteApplications,
  subscribeAthleteEnquiries,
  subscribeDemoModeSettings,
  subscribeOwnerCoachesAndAcademies,
  subscribeOwnerEnquiries,
  subscribeOwnerFacilities,
  subscribeOwnerSubscriptions,
  subscribePublicCoachesAndAcademies,
  subscribePublicDemoAthleteProfiles,
  subscribePublicFacilities,
  subscribePublicOpportunities,
} from './services/firestoreService';
import type {
  Application,
  AppRoute,
  AthleteProfile,
  CoachOrAcademy,
  DemoModeSettings,
  Enquiry,
  Facility,
  Opportunity,
  SubscriptionIntent,
} from './types/sportbridge';
import type { GroundedAthleteInput } from './utils/aiMatcher';

const PUBLIC_DEMO_STORAGE_KEY = 'sportbridge_public_demo_mode';

function SportBridgeAppContent() {
  const { firebaseUser, isAdmin, isSuspended, isEmailVerified } = useAuth();
  const isAuthorisedAdmin = Boolean(firebaseUser && isEmailVerified && isAdmin);

  const [route, setRoute] = useState<AppRoute>('home');
  const [quickSportFilter, setQuickSportFilter] = useState<'All' | 'Football' | 'Athletics'>('All');
  const [quickCategoryFilter, setQuickCategoryFilter] = useState<string>('All');
  const [quickOppGroupFilter, setQuickOppGroupFilter] = useState<OpportunityGroupFilter>('All');
  const [aiPreset, setAiPreset] = useState<Partial<GroundedAthleteInput> | null>(null);
  const [selectedDemoAthleteId, setSelectedDemoAthleteId] = useState<string | null>(null);

  // Public Demo Mode accessible to every visitor without requiring admin login (default ON)
  const [publicDemoMode, setPublicDemoMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(PUBLIC_DEMO_STORAGE_KEY) !== 'off';
    } catch {
      return true;
    }
  });

  const setPublicDemoModeWithPersist = useCallback((enabled: boolean) => {
    setPublicDemoMode(enabled);
    try {
      window.localStorage.setItem(PUBLIC_DEMO_STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {
      // Ignore storage write errors in restricted privacy contexts
    }
  }, []);

  // Live Firestore collections
  const [dbCoaches, setDbCoaches] = useState<CoachOrAcademy[]>([]);
  const [dbFacilities, setDbFacilities] = useState<Facility[]>([]);
  const [dbOpportunities, setDbOpportunities] = useState<Opportunity[]>([]);
  const [dbDemoAthletes, setDbDemoAthletes] = useState<AthleteProfile[]>([]);

  const [loadingState, setLoadingState] = useState({
    coaches: true,
    facilities: true,
    opportunities: true,
    athletes: true,
  });
  const [catalogError, setCatalogError] = useState('');
  const [retryCounter, setRetryCounter] = useState(0);

  // Global admin-persisted Demo Mode setting in Firestore (platformSettings/demoMode) kept separate for admin management
  const [_adminDemoSettings, setAdminDemoSettings] = useState<DemoModeSettings | null>(null);

  // User-specific Firestore collections
  const [applications, setApplications] = useState<Application[]>([]);
  const [athleteEnquiries, setAthleteEnquiries] = useState<Enquiry[]>([]);
  const [ownerCoaches, setOwnerCoaches] = useState<CoachOrAcademy[]>([]);
  const [ownerFacilities, setOwnerFacilities] = useState<Facility[]>([]);
  const [ownerEnquiries, setOwnerEnquiries] = useState<Enquiry[]>([]);
  const [ownerSubscriptions, setOwnerSubscriptions] = useState<SubscriptionIntent[]>([]);

  // Subscribe to global admin Demo Mode settings (separate from Public Demo Mode)
  useEffect(() => {
    const unsubDemo = subscribeDemoModeSettings((settings) => {
      setAdminDemoSettings(settings);
    });
    return () => unsubDemo();
  }, []);

  // Subscribe to public catalog collections & public read-only demo athlete profiles
  useEffect(() => {
    setLoadingState({ coaches: true, facilities: true, opportunities: true, athletes: true });
    setCatalogError('');

    const unsubCoaches = subscribePublicCoachesAndAcademies(
      (items) => {
        setDbCoaches(items);
        setLoadingState((prev) => ({ ...prev, coaches: false }));
      },
      (msg) => {
        setCatalogError(msg);
        setLoadingState((prev) => ({ ...prev, coaches: false }));
      }
    );

    const unsubFacilities = subscribePublicFacilities(
      (items) => {
        setDbFacilities(items);
        setLoadingState((prev) => ({ ...prev, facilities: false }));
      },
      (msg) => {
        setCatalogError((prev) => prev || msg);
        setLoadingState((prev) => ({ ...prev, facilities: false }));
      }
    );

    const unsubOpps = subscribePublicOpportunities(
      (items) => {
        setDbOpportunities(items);
        setLoadingState((prev) => ({ ...prev, opportunities: false }));
      },
      (msg) => {
        setCatalogError((prev) => prev || msg);
        setLoadingState((prev) => ({ ...prev, opportunities: false }));
      }
    );

    const unsubDemoAthletes = subscribePublicDemoAthleteProfiles(
      (items) => {
        setDbDemoAthletes(items);
        setLoadingState((prev) => ({ ...prev, athletes: false }));
      },
      () => {
        // Fallback to bundled read-only DEMO_ATHLETE_PROFILES silently if offline
        setLoadingState((prev) => ({ ...prev, athletes: false }));
      }
    );

    return () => {
      unsubCoaches();
      unsubFacilities();
      unsubOpps();
      unsubDemoAthletes();
    };
  }, [retryCounter]);

  // Subscribe to authenticated user collections only when verified, signed in, and not suspended
  useEffect(() => {
    if (!firebaseUser || !isEmailVerified || isSuspended) {
      setApplications([]);
      setAthleteEnquiries([]);
      setOwnerCoaches([]);
      setOwnerFacilities([]);
      setOwnerEnquiries([]);
      setOwnerSubscriptions([]);
      return;
    }

    const uid = firebaseUser.uid;
    const unsubs = [
      subscribeAthleteApplications(uid, setApplications),
      subscribeAthleteEnquiries(uid, setAthleteEnquiries),
      subscribeOwnerCoachesAndAcademies(uid, setOwnerCoaches),
      subscribeOwnerFacilities(uid, setOwnerFacilities),
      subscribeOwnerEnquiries(uid, setOwnerEnquiries),
      subscribeOwnerSubscriptions(uid, setOwnerSubscriptions),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [firebaseUser, isEmailVerified, isSuspended]);

  const samplePreviewMode = publicDemoMode;

  // Live database records combined with read-only DEMO records when Public Demo Mode is ON
  const coaches = useMemo(() => {
    const liveOnly = dbCoaches.filter((c) => !isDemoRecord(c));
    if (!samplePreviewMode) return liveOnly;
    const dbDemo = dbCoaches.filter((c) => isDemoRecord(c));
    const mergedDemoIds = new Set([...liveOnly.map((c) => c.id), ...dbDemo.map((c) => c.id)]);
    return [
      ...liveOnly,
      ...dbDemo,
      ...DEMO_COACHES_AND_ACADEMIES.filter((d) => !mergedDemoIds.has(d.id)),
    ];
  }, [dbCoaches, samplePreviewMode]);

  const facilities = useMemo(() => {
    const liveOnly = dbFacilities.filter((f) => !isDemoRecord(f));
    if (!samplePreviewMode) return liveOnly;
    const dbDemo = dbFacilities.filter((f) => isDemoRecord(f));
    const mergedDemoIds = new Set([...liveOnly.map((f) => f.id), ...dbDemo.map((f) => f.id)]);
    return [
      ...liveOnly,
      ...dbDemo,
      ...DEMO_FACILITIES.filter((d) => !mergedDemoIds.has(d.id)),
    ];
  }, [dbFacilities, samplePreviewMode]);

  const opportunities = useMemo(() => {
    const liveOnly = dbOpportunities.filter((o) => !isDemoRecord(o));
    if (!samplePreviewMode) return liveOnly;
    const dbDemo = dbOpportunities.filter((o) => isDemoRecord(o));
    const mergedDemoIds = new Set([...liveOnly.map((o) => o.id), ...dbDemo.map((o) => o.id)]);
    return [
      ...liveOnly,
      ...dbDemo,
      ...DEMO_OPPORTUNITIES.filter((d) => !mergedDemoIds.has(d.id)),
    ];
  }, [dbOpportunities, samplePreviewMode]);

  const athleteProfiles = useMemo(() => {
    if (!samplePreviewMode) return [];
    const dbDemo = dbDemoAthletes.filter(
      (a) => a.isDemo === true || a.dataType === 'DEMO'
    );
    const seenIds = new Set(dbDemo.map((a) => a.id || a.userId));
    return [
      ...dbDemo,
      ...DEMO_ATHLETE_PROFILES.filter((d) => !seenIds.has(d.id || d.userId)),
    ];
  }, [dbDemoAthletes, samplePreviewMode]);

  // Dedicated read-only 61-record slice sourced strictly from existing Firestore demo docs + demoCatalog.ts fallback
  const demoOnlyCoaches = useMemo(() => {
    const dbDemo = dbCoaches.filter((c) => isDemoRecord(c));
    const seenIds = new Set(dbDemo.map((c) => c.id));
    return [...dbDemo, ...DEMO_COACHES_AND_ACADEMIES.filter((d) => !seenIds.has(d.id))];
  }, [dbCoaches]);

  const demoOnlyFacilities = useMemo(() => {
    const dbDemo = dbFacilities.filter((f) => isDemoRecord(f));
    const seenIds = new Set(dbDemo.map((f) => f.id));
    return [...dbDemo, ...DEMO_FACILITIES.filter((d) => !seenIds.has(d.id))];
  }, [dbFacilities]);

  const demoOnlyOpportunities = useMemo(() => {
    const dbDemo = dbOpportunities.filter((o) => isDemoRecord(o));
    const seenIds = new Set(dbDemo.map((o) => o.id));
    return [...dbDemo, ...DEMO_OPPORTUNITIES.filter((d) => !seenIds.has(d.id))];
  }, [dbOpportunities]);

  const demoOnlyAthleteProfiles = useMemo(() => {
    const dbDemo = dbDemoAthletes.filter(
      (a) => a.isDemo === true || a.dataType === 'DEMO'
    );
    const seenIds = new Set(dbDemo.map((a) => a.id || a.userId));
    return [...dbDemo, ...DEMO_ATHLETE_PROFILES.filter((d) => !seenIds.has(d.id || d.userId))];
  }, [dbDemoAthletes]);

  const loadingCatalog =
    loadingState.coaches || loadingState.facilities || loadingState.opportunities;

  const navigate = useCallback((nextRoute: AppRoute) => {
    setQuickSportFilter('All');
    setQuickCategoryFilter('All');
    setQuickOppGroupFilter('All');
    if (nextRoute !== 'ai-match') {
      setAiPreset(null);
    }
    if (nextRoute !== 'athlete-dashboard') {
      setSelectedDemoAthleteId(null);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const enablePublicDemoPreview = useCallback(() => {
    setPublicDemoModeWithPersist(true);
  }, [setPublicDemoModeWithPersist]);

  const retryCatalog = useCallback(() => {
    setRetryCounter((c) => c + 1);
  }, []);

  const handleSelectSportQuickFilter = (
    targetRoute: AppRoute,
    sport: 'Football' | 'Athletics'
  ) => {
    setQuickSportFilter(sport);
    setQuickCategoryFilter('All');
    setQuickOppGroupFilter('All');
    setRoute(targetRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDirectoryPreset = (
    targetRoute: AppRoute,
    options?: DirectoryPresetOptions
  ) => {
    setQuickSportFilter(options?.sport || 'All');
    setQuickCategoryFilter(options?.category || 'All');
    setQuickOppGroupFilter(options?.oppGroup || 'All');
    setRoute(targetRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMatchAthleteInAI = (preset: Partial<GroundedAthleteInput>) => {
    setAiPreset(preset);
    setRoute('ai-match');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAthleteDashboard = (athleteId?: string) => {
    setSelectedDemoAthleteId(athleteId || null);
    setRoute('athlete-dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalVisibleDemoCount =
    coaches.filter((c) => isDemoRecord(c)).length +
    facilities.filter((f) => isDemoRecord(f)).length +
    opportunities.filter((o) => isDemoRecord(o)).length +
    athleteProfiles.length;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0B162C]">
      <Navbar currentRoute={route} onNavigate={navigate} />

      {samplePreviewMode ? (
        <div
          role="region"
          aria-label="Public Demo Mode Notice"
          className="bg-amber-50 border-b border-amber-200 text-amber-950"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border border-amber-400 bg-amber-200/80 text-amber-950 font-bold tracking-wide uppercase shrink-0">
                <FlaskConical className="w-3.5 h-3.5 text-amber-900" />
                <span>DEMO MODE</span>
              </span>
              <span className="font-medium leading-snug">
                Demo Mode: All displayed records are fictional sample data created for demonstration purposes. They do not represent verified real-world listings.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="hidden sm:inline-block text-[11px] font-semibold text-amber-900 tabular-nums">
                {totalVisibleDemoCount} Demo Records · Read-Only
              </span>
              <button
                type="button"
                onClick={() => navigate('find-for-me')}
                className="px-2.5 py-1 bg-[#00E676] border border-emerald-500 text-[#0B162C] rounded-md font-bold hover:bg-[#1ef08a] cursor-pointer"
              >
                Find Opportunities For Me
              </button>
              <button
                type="button"
                onClick={() => navigate('demo-data')}
                className="px-2.5 py-1 bg-white border border-amber-300 text-amber-950 rounded-md font-semibold hover:bg-amber-100 cursor-pointer"
              >
                Explore Demo Data (61)
              </button>
              <button
                type="button"
                onClick={() => navigate('athlete-dashboard')}
                className="px-2.5 py-1 bg-white border border-amber-300 text-amber-950 rounded-md font-semibold hover:bg-amber-100 cursor-pointer"
              >
                Athlete Dashboard
              </button>
              <button
                type="button"
                onClick={() => navigate('athletes')}
                className="px-2.5 py-1 bg-white border border-amber-300 text-amber-950 rounded-md font-semibold hover:bg-amber-100 cursor-pointer"
              >
                Athlete Profiles ({athleteProfiles.length})
              </button>
              <button
                type="button"
                onClick={() => setPublicDemoModeWithPersist(false)}
                className="px-2.5 py-1 bg-white border border-amber-300 text-amber-950 rounded-md font-semibold hover:bg-amber-100 cursor-pointer"
              >
                Hide Demo Data
              </button>
              {isAuthorisedAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0B162C] text-white rounded-md font-semibold hover:bg-[#132240] cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00E676]" />
                  <span>Admin Demo Controls</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-100 border-b border-slate-200 text-slate-700">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>
              Public Demo Mode is hidden. Showing only genuine verified/submitted records.
            </span>
            <button
              type="button"
              onClick={enablePublicDemoPreview}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0B162C] text-white rounded-md font-semibold hover:bg-[#132240] cursor-pointer"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#00E676]" />
              <span>Turn Public Demo Mode ON (61 Records)</span>
            </button>
          </div>
        </div>
      )}

      <div className="flex-1">
        {route === 'home' && (
          <HomePage
            coaches={coaches}
            facilities={facilities}
            opportunities={opportunities}
            athleteProfiles={athleteProfiles}
            demoCoaches={demoOnlyCoaches}
            demoFacilities={demoOnlyFacilities}
            demoOpportunities={demoOnlyOpportunities}
            demoAthleteProfiles={demoOnlyAthleteProfiles}
            loadingCatalog={loadingCatalog}
            catalogError={catalogError}
            samplePreviewMode={samplePreviewMode}
            onEnableSamplePreview={enablePublicDemoPreview}
            onRetryCatalog={retryCatalog}
            onNavigate={navigate}
            onSelectSportQuickFilter={handleSelectSportQuickFilter}
            onOpenDirectoryPreset={handleOpenDirectoryPreset}
          />
        )}
        {route === 'coaching' && (
          <CoachingDirectoryPage
            coaches={coaches}
            initialSportFilter={quickSportFilter}
            initialCategoryFilter={quickCategoryFilter}
            loadingCatalog={loadingCatalog}
            catalogError={catalogError}
            samplePreviewMode={samplePreviewMode}
            onEnableSamplePreview={enablePublicDemoPreview}
            onRetryCatalog={retryCatalog}
            onNavigate={navigate}
          />
        )}
        {route === 'facilities' && (
          <FacilitiesPage
            facilities={facilities}
            initialSportFilter={quickSportFilter}
            loadingCatalog={loadingCatalog}
            catalogError={catalogError}
            samplePreviewMode={samplePreviewMode}
            onEnableSamplePreview={enablePublicDemoPreview}
            onRetryCatalog={retryCatalog}
            onNavigate={navigate}
          />
        )}
        {route === 'opportunities' && (
          <OpportunitiesPage
            opportunities={opportunities}
            applications={applications}
            initialSportFilter={quickSportFilter}
            initialGroupFilter={quickOppGroupFilter}
            loadingCatalog={loadingCatalog}
            catalogError={catalogError}
            samplePreviewMode={samplePreviewMode}
            onEnableSamplePreview={enablePublicDemoPreview}
            onRetryCatalog={retryCatalog}
            onNavigate={navigate}
          />
        )}
        {route === 'athletes' && (
          <AthleteProfilesPage
            athleteProfiles={athleteProfiles}
            loadingCatalog={loadingState.athletes}
            samplePreviewMode={samplePreviewMode}
            onEnableSamplePreview={enablePublicDemoPreview}
            onMatchAthleteInAI={handleMatchAthleteInAI}
            onOpenAthleteDashboard={handleOpenAthleteDashboard}
            onNavigate={navigate}
          />
        )}
        {route === 'athlete-dashboard' && (
          <AthleteDashboardPage
            coaches={coaches}
            facilities={facilities}
            opportunities={opportunities}
            applications={applications}
            enquiries={athleteEnquiries}
            demoAthleteProfiles={demoOnlyAthleteProfiles}
            initialDemoAthleteId={selectedDemoAthleteId}
            standalone
            onNavigate={navigate}
          />
        )}
        {route === 'register-partner' && (
          <PartnerRegistrationPage
            mySubmissions={ownerCoaches}
            onNavigate={navigate}
          />
        )}
        {route === 'demo-data' && (
          <ExploreDemoDataPage
            demoCoaches={demoOnlyCoaches}
            demoFacilities={demoOnlyFacilities}
            demoOpportunities={demoOnlyOpportunities}
            demoAthleteProfiles={demoOnlyAthleteProfiles}
            loadingCatalog={loadingCatalog && loadingState.athletes}
            onNavigate={navigate}
          />
        )}
        {route === 'find-for-me' && (
          <FindOpportunitiesPage
            demoCoaches={demoOnlyCoaches}
            demoFacilities={demoOnlyFacilities}
            demoOpportunities={demoOnlyOpportunities}
            totalDemoRecordsCount={
              demoOnlyCoaches.length +
              demoOnlyFacilities.length +
              demoOnlyOpportunities.length +
              demoOnlyAthleteProfiles.length
            }
            onNavigate={navigate}
          />
        )}
        {route === 'analytics' && (
          <SportsOpportunityAnalyticsSection
            demoCoaches={demoOnlyCoaches}
            demoFacilities={demoOnlyFacilities}
            demoOpportunities={demoOnlyOpportunities}
            demoAthleteProfiles={demoOnlyAthleteProfiles}
            standalone
            onNavigate={navigate}
          />
        )}
        {route === 'ai-match' && (
          <AIRecommendationsPage
            coaches={coaches}
            facilities={facilities}
            opportunities={opportunities}
            athleteProfiles={athleteProfiles}
            loadingCatalog={loadingCatalog}
            samplePreviewMode={samplePreviewMode}
            onEnableSamplePreview={enablePublicDemoPreview}
            initialPreset={aiPreset}
            onNavigate={navigate}
          />
        )}
        {route === 'about' && <AboutPage onNavigate={navigate} />}
        {(route === 'faq' || route === 'contact' || route === 'privacy' || route === 'terms') && (
          <InfoPages page={route} onNavigate={navigate} />
        )}
        {route === 'auth' && <AuthPage onNavigate={navigate} />}
        {(route === 'dashboard' || route === 'admin') && (
          <DashboardShellPage
            coaches={coaches}
            facilities={facilities}
            opportunities={opportunities}
            applications={applications}
            athleteEnquiries={athleteEnquiries}
            ownerCoaches={ownerCoaches}
            ownerFacilities={ownerFacilities}
            ownerEnquiries={ownerEnquiries}
            ownerSubscriptions={ownerSubscriptions}
            requireAdmin={route === 'admin'}
            onNavigate={navigate}
          />
        )}
      </div>

      <Footer onNavigate={navigate} />

      {route !== 'ai-match' && (
        <SportBridgeAssistant
          coaches={coaches}
          facilities={facilities}
          opportunities={opportunities}
          athleteProfiles={athleteProfiles}
          onNavigate={navigate}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <SportBridgeAppContent />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
