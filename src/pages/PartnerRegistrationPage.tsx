import { useState } from 'react';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  FlaskConical,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { CoachAcademyRegistrationForms } from '../components/CoachAcademyRegistrationForms';
import { VerificationBadge } from '../components/VerificationBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { AppRoute, CoachOrAcademy } from '../types/sportbridge';
import { formatFirebaseAuthError } from '../utils/authHelpers';

interface PartnerRegistrationPageProps {
  mySubmissions: CoachOrAcademy[];
  onNavigate: (route: AppRoute) => void;
}

export function PartnerRegistrationPage({
  mySubmissions,
  onNavigate,
}: PartnerRegistrationPageProps) {
  const {
    firebaseUser,
    isSuspended,
    isEmailVerified,
    loginWithGoogle,
    resendVerificationEmail,
    refreshVerificationState,
  } = useAuth();
  const { showToast } = useToast();

  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const [authError, setAuthError] = useState('');

  const handlePartnerGoogleAuth = async (role: 'academy' | 'coach') => {
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');
    try {
      const result = await loginWithGoogle(role);
      if (result.accountStatus === 'suspended' && !result.isAdmin) {
        setAuthError(
          'Your account is suspended. Please contact SportBridge AI support before submitting a listing.'
        );
      } else {
        showToast('success', 'Signed in! Complete your registration form below.');
      }
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');
    try {
      const res = await refreshVerificationState();
      if (res?.isEmailVerified) {
        showToast('success', 'Email verified! You can now submit your registration.');
      } else {
        setAuthNotice('Email verification has not been completed yet. Please check your inbox.');
      }
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResendEmail = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await resendVerificationEmail();
      setAuthNotice('Verification email sent again. Click the link in your inbox, then refresh.');
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const liveSubmissions = mySubmissions.filter((item) => !item.isDemo && !item.isSampleDemo);

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('coaching')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B162C] mb-3 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Coaching &amp; Academies Directory</span>
            </button>
            <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
              Partner Onboarding · Football &amp; Athletics in Ahmedabad
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
              Coach &amp; Sports Academy Registration
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Submit your Ahmedabad Sports Academy or Individual Coach profile for administrator review. New listings are strictly marked <strong>Pending Verification</strong> and never published automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold">
              <FlaskConical className="w-3.5 h-3.5 text-amber-700" />
              <span>Demo Data Strictly Separate</span>
            </span>
          </div>
        </div>

        {/* Auth / Verification Gate */}
        {!firebaseUser ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#0B162C] text-[#00E676] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#0B162C]">
                  Verify Identity to Register Your Academy or Coaching Profile
                </h2>
                <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                  To protect athletes and keep submissions tied to a verified account without exposing private user data, please sign in with Google or an email-verified SportBridge account first. Every submission starts as <strong>Pending Verification</strong>.
                </p>
              </div>
            </div>

            {authError && (
              <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {authError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={authBusy}
                onClick={() => handlePartnerGoogleAuth('academy')}
                className="px-5 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] disabled:opacity-50 cursor-pointer"
              >
                {authBusy ? 'Signing In...' : 'Continue with Google (Sports Academy)'}
              </button>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => handlePartnerGoogleAuth('coach')}
                className="px-5 py-2.5 bg-[#047857] text-white text-sm font-semibold rounded-lg hover:bg-[#065f46] disabled:opacity-50 cursor-pointer"
              >
                {authBusy ? 'Signing In...' : 'Continue with Google (Individual Coach)'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="px-5 py-2.5 border border-slate-300 text-[#0B162C] text-sm font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Use Email &amp; Password Sign Up
              </button>
            </div>
          </div>
        ) : !isEmailVerified ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-bold text-[#0B162C]">
                  Email Verification Required Before Submitting
                </h2>
                <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                  You are signed in as <strong>{firebaseUser.email}</strong>, but your email is not verified yet. Please click the verification link sent to your inbox, then refresh below.
                </p>
              </div>
            </div>
            {authNotice && (
              <p className="text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                {authNotice}
              </p>
            )}
            {authError && (
              <p className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                {authError}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={authBusy}
                onClick={handleRefreshVerification}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>I Have Verified — Refresh</span>
              </button>
              <button
                type="button"
                disabled={authBusy}
                onClick={handleResendEmail}
                className="px-4 py-2 bg-white border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg cursor-pointer"
              >
                Resend Verification Email
              </button>
            </div>
          </div>
        ) : isSuspended ? (
          <div
            role="alert"
            className="bg-white border border-rose-200 rounded-xl p-8 text-center space-y-3"
          >
            <Ban className="w-7 h-7 text-rose-700 mx-auto" />
            <h2 className="text-xl font-bold text-[#0B162C]">Account Suspended</h2>
            <p className="text-sm text-rose-800 max-w-lg mx-auto">
              This account is currently suspended and cannot submit new coach or academy registrations.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Sports Academy & Individual Coach Forms */}
            <div className="lg:col-span-8">
              <CoachAcademyRegistrationForms />
            </div>

            {/* Right: Owner-Scoped Submission Status & Verification Policy */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#0B162C]">
                    Your Submitted Registrations ({liveSubmissions.length})
                  </h2>
                  <ShieldCheck className="w-4 h-4 text-[#047857]" />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Only you and authorised SportBridge administrators can view your <strong>Pending Verification</strong> submissions. Nothing appears publicly until approved.
                </p>

                {liveSubmissions.length === 0 ? (
                  <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs text-slate-600">
                    You have not submitted any live coach or academy registrations yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {liveSubmissions.map((item) => (
                      <div key={item.id} className="py-3 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-bold text-[#0B162C]">{item.name}</p>
                          <VerificationBadge
                            status={item.verificationStatus}
                            isSampleDemo={item.isSampleDemo}
                            isDemo={item.isDemo}
                            dataType={item.dataType}
                            compact
                          />
                        </div>
                        <p className="text-xs text-slate-600">
                          {item.listingType === 'academy' ? 'Sports Academy' : 'Individual Coach'} ·{' '}
                          {item.sport} · {item.area} · ₹{item.monthlyFee.toLocaleString('en-IN')}/mo
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {item.verificationStatus === 'verified'
                            ? 'Approved by administrator and published in Coaching Directory.'
                            : item.verificationStatus === 'rejected'
                              ? 'Not approved for public directory.'
                              : 'Pending Verification — hidden from public directory until Admin approval.'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#0B162C] text-white rounded-xl p-5 space-y-3 text-xs">
                <p className="font-bold text-[#00E676] uppercase tracking-wider">
                  Verification &amp; Data Separation Standards
                </p>
                <ul className="space-y-2 text-slate-300 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>All new registrations default to Pending Verification and are never auto-published.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#00E676] shrink-0 mt-0.5" />
                    <span>Only authorised SportBridge AI administrators can approve and publish live listings.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#00E676] shrink-0 mt-0.5" />
                    <span>All 61 fictional DEMO records remain strictly separated from genuine submitted records.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Lock className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                    <span>Private account details and unverified contacts are never disclosed publicly.</span>
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
