import { useCallback, useEffect, useMemo, useState } from 'react';
import { Info, ShieldCheck } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SportBridgeAssistant } from './components/SportBridgeAssistant';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import {
  DEMO_COACHES_AND_ACADEMIES,
  DEMO_FACILITIES,
  DEMO_OPPORTUNITIES,
} from './data/demoCatalog';
import { AboutPage } from './pages/AboutPage';
import { AIRecommendationsPage } from './pages/AIRecommendationsPage';
import { AuthPage } from './pages/AuthPage';
import { CoachingDirectoryPage } from './pages/CoachingDirectoryPage';
import { DashboardShellPage } from './pages/DashboardShellPage';
import { FacilitiesPage } from './pages/FacilitiesPage';
import { HomePage } from './pages/HomePage';
import { InfoPages } from './pages/InfoPages';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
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
  subscribePublicFacilities,
  subscribePublicOpportunities,
} from './services/firestoreService';
import type {
  Application,
  AppRoute,
  CoachOrAcademy,
  DemoModeSettings,
  Enquiry,
  Facility,
  Opportunity,
  SubscriptionIntent,
} from './types/sportbridge';

function SportBridgeAppContent() {
  const { firebaseUser, isAdmin, isSuspended, isEmailVerified } = useAuth();
  const isAuthorisedAdmin = Boolean(firebaseUser && isEmailVerified && isAdmin);

  const [route, setRoute] = useState<AppRoute>('home');
  const [quickSportFilter, setQuickSportFilter] = useState<'All' | 'Football' | 'Athletics'>('All');

  // Live Firestore collections
  const [dbCoaches, setDbCoaches] = useState<CoachOrAcademy[]>([]);
  const [dbFacilities, setDbFacilities] = useState<Facility[]>([]);
  const [dbOpportunities, setDbOpportunities] = useState<Opportunity[]>([]);

  const [loadingState, setLoadingState] = useState({
    coaches: true,
    facilities: true,
    opportunities: true,
  });
  const [catalogError, setCatalogError] = useState('');
  const [retryCounter, setRetryCounter] = useState(0);

  // Global admin-persisted Demo Mode setting in Firestore (platformSettings/demoMode)
  const [demoSettings, setDemoSettings] = useState<DemoModeSettings | null>(null);

  // User-specific Firestore collections
  const [applications, setApplications] = useState<Application[]>([]);
  const [athleteEnquiries, setAthleteEnquiries] = useState<Enquiry[]>([]);
  const [ownerCoaches, setOwnerCoaches] = useState<CoachOrAcademy[]>([]);
  const [ownerFacilities, setOwnerFacilities] = useState<Facility[]>([]);
  const [ownerEnquiries, setOwnerEnquiries] = useState<Enquiry[]>([]);
  const [ownerSubscriptions, setOwnerSubscriptions] = useState<SubscriptionIntent[]>([]);

  // Subscribe to global Demo Mode setting
  useEffect(() => {
    const unsubDemo = subscribeDemoModeSettings((settings) => {
      setDemoSettings(settings);
    });
    return () => unsubDemo();
  }, []);

  // Subscribe to public catalog collections
  useEffect(() => {
    setLoadingState({ coaches: true, facilities: true, opportunities: true });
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

    return () => {
      unsubCoaches();
      unsubFacilities();
      unsubOpps();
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

  const samplePreviewMode = Boolean(demoSettings?.demoModeEnabled);

  // Separate live database records from DEMO records strictly by Demo Mode toggle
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

  const loadingCatalog =
    loadingState.coaches || loadingState.facilities || loadingState.opportunities;

  const navigate = useCallback((nextRoute: AppRoute) => {
    if (nextRoute !== 'coaching' && nextRoute !== 'opportunities') {
      setQuickSportFilter('All');
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openAdminDemoControls = useMemo(
    () => (isAuthorisedAdmin ? () => navigate('admin') : undefined),
    [isAuthorisedAdmin, navigate]
  );

  const retryCatalog = useCallback(() => {
    setRetryCounter((c) => c + 1);
  }, []);

  const handleSelectSportQuickFilter = (
    targetRoute: AppRoute,
    sport: 'Football' | 'Athletics'
  ) => {
    setQuickSportFilter(sport);
    setRoute(targetRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0B162C]">
      <Navbar currentRoute={route} onNavigate={navigate} />

      {samplePreviewMode && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-950">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 font-medium">
              <Info className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>DEMO MODE: ON</strong> — Fictional pre-launch Ahmedabad test records are displayed alongside genuine records and tagged <strong>DEMO</strong>.
              </span>
            </span>
            {isAuthorisedAdmin && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0B162C] text-white rounded-md font-semibold hover:bg-[#132240] cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#00E676]" />
                <span>Manage in Demo Data Management</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex-1">
        {route === 'home' && (
          <HomePage
            coaches={coaches}
            facilities={facilities}
            opportunities={opportunities}
            loadingCatalog={loadingCatalog}
            catalogError={catalogError}
            samplePreviewMode={samplePreviewMode}
            onEnableSamplePreview={openAdminDemoControls}
            onRetryCatalog={retryCatalog}
            onNavigate={navigate}
            onSelectSportQuickFilter={handleSelectSportQuickFilter}
          />
        )}
        {route === 'coaching' && (
          <CoachingDirectoryPage
            coaches={coaches}
            initialSportFilter={quickSportFilter}
            loadingCatalog={loadingCatalog}
            catalogError={catalogError}
            samplePreviewMode={samplePreviewMode}
            onEnableSamplePreview={openAdminDemoControls}
            onRetryCatalog={retryCatalog}
            onNavigate={navigate}
          />
        )}
        {route === 'facilities' && (
          <FacilitiesPage
            facilities={facilities}
            loadingCatalog={loadingCatalog}
            catalogError={catalogError}
            samplePreviewMode={samplePreviewMode}
            onEnableSamplePreview={openAdminDemoControls}
            onRetryCatalog={retryCatalog}
            onNavigate={navigate}
          />
        )}
        {route === 'opportunities' && (
          <OpportunitiesPage
            opportunities={opportunities}
            applications={applications}
            initialSportFilter={quickSportFilter}
            loadingCatalog={loadingCatalog}
            catalogError={catalogError}
            samplePreviewMode={samplePreviewMode}
            onEnableSamplePreview={openAdminDemoControls}
            onRetryCatalog={retryCatalog}
            onNavigate={navigate}
          />
        )}
        {route === 'ai-match' && (
          <AIRecommendationsPage
            coaches={coaches}
            facilities={facilities}
            opportunities={opportunities}
            loadingCatalog={loadingCatalog}
            samplePreviewMode={samplePreviewMode}
            onEnableSamplePreview={openAdminDemoControls}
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
