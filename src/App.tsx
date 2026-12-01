import { useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SportBridgeAssistant } from './components/SportBridgeAssistant';
import { AuthProvider, useAuth } from './context/AuthContext';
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
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import {
  subscribeAthleteApplications,
  subscribeAthleteEnquiries,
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
  Enquiry,
  Facility,
  Opportunity,
  SubscriptionIntent,
} from './types/sportbridge';

function SportBridgeAppContent() {
  const { firebaseUser, isEmailVerified } = useAuth();
  const [route, setRoute] = useState<AppRoute>('home');
  const [quickSportFilter, setQuickSportFilter] = useState<'All' | 'Football' | 'Athletics'>('All');

  // Live Firestore collections
  const [dbCoaches, setDbCoaches] = useState<CoachOrAcademy[]>([]);
  const [dbFacilities, setDbFacilities] = useState<Facility[]>([]);
  const [dbOpportunities, setDbOpportunities] = useState<Opportunity[]>([]);

  // User-specific Firestore collections
  const [applications, setApplications] = useState<Application[]>([]);
  const [athleteEnquiries, setAthleteEnquiries] = useState<Enquiry[]>([]);
  const [ownerCoaches, setOwnerCoaches] = useState<CoachOrAcademy[]>([]);
  const [ownerFacilities, setOwnerFacilities] = useState<Facility[]>([]);
  const [ownerEnquiries, setOwnerEnquiries] = useState<Enquiry[]>([]);
  const [ownerSubscriptions, setOwnerSubscriptions] = useState<SubscriptionIntent[]>([]);

  // Subscribe to public catalog collections
  useEffect(() => {
    const unsubCoaches = subscribePublicCoachesAndAcademies(setDbCoaches);
    const unsubFacilities = subscribePublicFacilities(setDbFacilities);
    const unsubOpps = subscribePublicOpportunities(setDbOpportunities);
    return () => {
      unsubCoaches();
      unsubFacilities();
      unsubOpps();
    };
  }, []);

  // Subscribe to authenticated user collections only when verified & signed in
  useEffect(() => {
    if (!firebaseUser || !isEmailVerified) {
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
  }, [firebaseUser, isEmailVerified]);

  // Merge Firestore live records with clearly labelled sample demo fallback if empty
  const coaches = useMemo(
    () => (dbCoaches.length > 0 ? dbCoaches : DEMO_COACHES_AND_ACADEMIES),
    [dbCoaches]
  );
  const facilities = useMemo(
    () => (dbFacilities.length > 0 ? dbFacilities : DEMO_FACILITIES),
    [dbFacilities]
  );
  const opportunities = useMemo(
    () => (dbOpportunities.length > 0 ? dbOpportunities : DEMO_OPPORTUNITIES),
    [dbOpportunities]
  );

  const hasLiveDatabaseData =
    dbCoaches.length > 0 || dbFacilities.length > 0 || dbOpportunities.length > 0;

  const navigate = (nextRoute: AppRoute) => {
    if (nextRoute !== 'coaching' && nextRoute !== 'opportunities') {
      setQuickSportFilter('All');
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

      <div className="flex-1">
        {route === 'home' && (
          <HomePage
            coaches={coaches}
            facilities={facilities}
            opportunities={opportunities}
            hasLiveDatabaseData={hasLiveDatabaseData}
            onNavigate={navigate}
            onSelectSportQuickFilter={handleSelectSportQuickFilter}
          />
        )}
        {route === 'coaching' && (
          <CoachingDirectoryPage
            coaches={coaches}
            initialSportFilter={quickSportFilter}
            onNavigate={navigate}
          />
        )}
        {route === 'facilities' && (
          <FacilitiesPage facilities={facilities} onNavigate={navigate} />
        )}
        {route === 'opportunities' && (
          <OpportunitiesPage
            opportunities={opportunities}
            applications={applications}
            initialSportFilter={quickSportFilter}
            onNavigate={navigate}
          />
        )}
        {route === 'ai-match' && (
          <AIRecommendationsPage
            coaches={coaches}
            facilities={facilities}
            opportunities={opportunities}
            onNavigate={navigate}
          />
        )}
        {route === 'about' && <AboutPage onNavigate={navigate} />}
        {route === 'auth' && <AuthPage onNavigate={navigate} />}
        {route === 'dashboard' && (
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
      <AuthProvider>
        <SportBridgeAppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
