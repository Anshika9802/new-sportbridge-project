import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AdminDashboardPage } from './AdminDashboardPage';
import { AthleteDashboardPage } from './AthleteDashboardPage';
import { PartnerDashboardPage } from './PartnerDashboardPage';
import type {
  Application,
  AppRoute,
  CoachOrAcademy,
  Enquiry,
  Facility,
  Opportunity,
  SubscriptionIntent,
} from '../types/sportbridge';

interface DashboardShellPageProps {
  coaches: CoachOrAcademy[];
  facilities: Facility[];
  opportunities: Opportunity[];
  applications: Application[];
  athleteEnquiries: Enquiry[];
  ownerCoaches: CoachOrAcademy[];
  ownerFacilities: Facility[];
  ownerEnquiries: Enquiry[];
  ownerSubscriptions: SubscriptionIntent[];
  onNavigate: (route: AppRoute) => void;
}

export function DashboardShellPage({
  coaches,
  facilities,
  opportunities,
  applications,
  athleteEnquiries,
  ownerCoaches,
  ownerFacilities,
  ownerEnquiries,
  ownerSubscriptions,
  onNavigate,
}: DashboardShellPageProps) {
  const { firebaseUser, userAccount, isAdmin, isEmailVerified, logout } = useAuth();

  if (!firebaseUser || !isEmailVerified) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] py-14 px-4">
        <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="font-display text-3xl font-bold text-[#0B162C]">
            Sign In Required
          </h1>
          <p className="text-sm text-slate-600">
            {!firebaseUser
              ? 'Please log in or register to access your personalized SportBridge AI dashboard.'
              : 'Please complete email verification before accessing your dashboard.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="px-6 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            Go to Authentication
          </button>
        </div>
      </main>
    );
  }

  const role = isAdmin ? 'admin' : userAccount?.role || 'athlete';

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-8">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Dashboard Context Header */}
        <div className="bg-[#0B162C] text-white rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#00E676] uppercase tracking-wider">
              {role === 'admin'
                ? 'Administrator Workspace'
                : role === 'coach' || role === 'academy' || role === 'facility_owner'
                  ? 'Coach, Academy & Facility Partner Workspace'
                  : 'Athlete Development Workspace'}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-white">
              Welcome, {userAccount?.displayName || firebaseUser.displayName || 'SportBridge Member'}
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              {firebaseUser.email} · Ahmedabad Launch Cohort
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('ai-match')}
              className="px-4 py-2 bg-[#00E676] text-[#0B162C] text-xs font-bold rounded-lg hover:bg-[#1ef08a] cursor-pointer whitespace-nowrap"
            >
              AI Match & Assistant
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                onNavigate('home');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-white/25 text-white text-xs font-semibold rounded-lg hover:bg-white/10 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {role === 'admin' ? (
          <AdminDashboardPage />
        ) : role === 'coach' || role === 'academy' || role === 'facility_owner' ? (
          <PartnerDashboardPage
            myCoaches={ownerCoaches}
            myFacilities={ownerFacilities}
            incomingEnquiries={ownerEnquiries}
            mySubscriptions={ownerSubscriptions}
          />
        ) : (
          <AthleteDashboardPage
            coaches={coaches}
            facilities={facilities}
            opportunities={opportunities}
            applications={applications}
            enquiries={athleteEnquiries}
            onNavigate={onNavigate}
          />
        )}
      </div>
    </main>
  );
}
