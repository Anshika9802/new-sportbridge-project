import { AlertCircle, Ban, Lock, LogOut } from 'lucide-react';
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
  requireAdmin?: boolean;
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
  requireAdmin = false,
  onNavigate,
}: DashboardShellPageProps) {
  const { firebaseUser, userAccount, isAdmin, isSuspended, isEmailVerified, authSyncError, logout } = useAuth();

  if (!firebaseUser || !isEmailVerified) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] py-14 px-4">
        <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="font-display text-3xl font-bold text-[#0B162C]">
            {requireAdmin ? 'Administrator Sign In Required' : 'Sign In Required'}
          </h1>
          <p className="text-sm text-slate-600">
            {!firebaseUser
              ? requireAdmin
                ? 'Please sign in with an authorised administrator account to open the SportBridge AI Admin Dashboard.'
                : 'Please log in or register to access your personalized SportBridge AI dashboard.'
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

  if (isSuspended) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] py-14 px-4">
        <div
          role="alert"
          className="max-w-lg mx-auto bg-white border border-rose-200 rounded-xl p-8 text-center space-y-4"
        >
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center mx-auto">
            <Ban className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#0B162C]">Account Suspended</h1>
          <p className="text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3">
            Your account (<strong>{firebaseUser.email}</strong>) has been suspended by an administrator. Dashboard features, profile editing, enquiries, and applications are disabled.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-5 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
            >
              Contact Support
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                onNavigate('home');
              }}
              className="px-5 py-2.5 border border-slate-300 text-[#0B162C] text-sm font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (authSyncError && !userAccount && !isAdmin) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] py-14 px-4">
        <div
          role="alert"
          className="max-w-lg mx-auto bg-white border border-rose-200 rounded-xl p-8 text-center space-y-4"
        >
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B162C]">
            Unable to Load Account Profile
          </h1>
          <p className="text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3">
            {authSyncError}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="px-5 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Return to Sign In
            </button>
          </div>
        </div>
      </main>
    );
  }

  const role = isAdmin ? 'admin' : userAccount?.role || 'athlete';

  if (requireAdmin && role !== 'admin') {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] py-14 px-4">
        <div
          role="alert"
          className="max-w-lg mx-auto bg-white border border-rose-200 rounded-xl p-8 text-center space-y-4"
        >
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#0B162C]">
            Administrator Access Denied
          </h1>
          <p className="text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3">
            Your account (<strong>{firebaseUser.email}</strong> · role:{' '}
            <strong className="capitalize">{role.replace('_', ' ')}</strong>) does not have administrator permissions. Normal athlete, coach, academy, and facility accounts cannot access administrator functions.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-5 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
            >
              Open My Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="px-5 py-2.5 border border-slate-300 text-[#0B162C] text-sm font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Switch Account
            </button>
          </div>
        </div>
      </main>
    );
  }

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
