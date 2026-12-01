import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Lock, Mail, RefreshCw, Shield } from 'lucide-react';
import { BOOTSTRAP_ADMIN_EMAIL, useAuth } from '../context/AuthContext';
import type { AppRoute, UserRole } from '../types/sportbridge';

interface AuthPageProps {
  onNavigate: (route: AppRoute) => void;
}

const ROLE_CARDS: Array<{ role: UserRole; title: string; subtitle: string }> = [
  {
    role: 'athlete',
    title: 'Athlete',
    subtitle: 'Free profile, AI coaching matches, facility discovery & trial applications.',
  },
  {
    role: 'coach',
    title: 'Independent Coach',
    subtitle: 'List Football or Athletics coaching sessions, timings, and respond to enquiries.',
  },
  {
    role: 'academy',
    title: 'Sports Academy',
    subtitle: 'Publish academy programmes, fee structures, trials, and receive athlete leads.',
  },
  {
    role: 'facility_owner',
    title: 'Facility Owner',
    subtitle: 'List Ahmedabad grounds, turfs, or running tracks for verified discovery.',
  },
];

export function AuthPage({ onNavigate }: AuthPageProps) {
  const {
    firebaseUser,
    userAccount,
    isAdmin,
    isEmailVerified,
    pendingRole,
    setPendingRole,
    loginWithGoogle,
    registerWithEmail,
    loginWithEmail,
    resetPassword,
    resendVerificationEmail,
    refreshVerificationState,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [selectedRole, setSelectedRole] = useState<UserRole>(pendingRole);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showProviderNote, setShowProviderNote] = useState(false);

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    setPendingRole(role);
  };

  const formatAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('auth/operation-not-allowed')) {
      setShowProviderNote(true);
      return 'Email/Password sign-in is not yet enabled in the Firebase Console for this project. Use Google Sign-In below immediately, or enable Email/Password under Firebase Console -> Authentication -> Sign-in method.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
      return 'Incorrect email or password. Please check your credentials or use Password Reset.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Switch to Login or reset your password.';
    }
    if (raw.includes('auth/weak-password')) {
      return 'Password must be at least 6 characters long.';
    }
    if (raw.includes('auth/popup-closed-by-user')) {
      return 'Google Sign-In window was closed before completing authentication.';
    }
    return raw;
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      await loginWithGoogle(selectedRole);
      onNavigate('dashboard');
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (mode === 'register') {
        if (!displayName.trim()) {
          setErrorMsg('Please enter your full name or academy name.');
          setBusy(false);
          return;
        }
        await registerWithEmail({
          email,
          password,
          displayName,
          role: selectedRole,
        });
        setStatusMsg(
          'Account created! A verification email has been sent to your inbox. Please verify your email and click "Refresh Verification Status" below.'
        );
      } else if (mode === 'login') {
        await loginWithEmail(email, password);
        onNavigate('dashboard');
      } else {
        await resetPassword(email);
        setStatusMsg('Password reset link sent to your email address. Check your inbox.');
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshVerify = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      const verified = await refreshVerificationState();
      if (verified) {
        onNavigate('dashboard');
      } else {
        setStatusMsg('Email not verified yet. Please click the verification link in your inbox, or use Google Sign-In.');
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  if (firebaseUser) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] py-12 px-4">
        <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-[#047857]" />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#0B162C]">Account Session</h1>
              <p className="text-xs text-slate-500">{firebaseUser.email}</p>
            </div>
          </div>

          {!isEmailVerified ? (
            <div className="mt-6 space-y-4">
              <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm">
                Your email address is not verified yet. Verified accounts are required before creating profiles or submitting enquiries.
              </div>
              {statusMsg && (
                <p className="text-xs text-slate-700 bg-slate-100 rounded-lg p-3">{statusMsg}</p>
              )}
              {errorMsg && (
                <p className="text-xs text-rose-700 bg-rose-50 rounded-lg p-3">{errorMsg}</p>
              )}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRefreshVerify}
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>I Have Verified — Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await resendVerificationEmail();
                    setStatusMsg('Verification email re-sent.');
                  }}
                  className="px-4 py-2.5 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg cursor-pointer"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="px-4 py-2.5 text-rose-700 text-sm font-medium cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <div className="text-sm text-emerald-900">
                  Signed in as <strong>{userAccount?.displayName || firebaseUser.displayName}</strong> · Role:{' '}
                  <strong className="capitalize">{(userAccount?.role || 'athlete').replace('_', ' ')}</strong>
                  {isAdmin && ' (Administrator Verified)'}
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="px-5 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
                >
                  Open My Dashboard
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="px-5 py-2.5 border border-slate-200 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] py-10 px-4">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Role Selection */}
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
            SportBridge AI Access
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
            Select Your Account Role
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Choose how you participate in Ahmedabad’s Football and Athletics ecosystem. Role-based permissions keep athlete data private and listings verified.
          </p>

          <div className="space-y-3 pt-2">
            {ROLE_CARDS.map((item) => {
              const active = selectedRole === item.role;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => handleRoleSelect(item.role)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B162C] text-white border-[#0B162C]'
                      : 'bg-white text-[#0B162C] border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-bold">{item.title}</p>
                  <p className={`mt-1 text-xs ${active ? 'text-slate-300' : 'text-slate-600'}`}>
                    {item.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 space-y-1.5">
            <p className="font-semibold text-[#0B162C]">Administrator Access</p>
            <p>
              Administrator privileges are granted strictly to authorized platform operator emails (such as{' '}
              <span className="font-mono-tabular text-[#0B162C]">{BOOTSTRAP_ADMIN_EMAIL}</span>) upon verified sign-in.
            </p>
          </div>
        </div>

        {/* Right: Authentication Form */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
                setStatusMsg('');
              }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#0B162C] shadow-xs' : 'text-slate-600'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
                setStatusMsg('');
              }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#0B162C] shadow-xs' : 'text-slate-600'
              }`}
            >
              Email Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('reset');
                setErrorMsg('');
                setStatusMsg('');
              }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'reset' ? 'bg-white text-[#0B162C] shadow-xs' : 'text-slate-600'
              }`}
            >
              Reset Password
            </button>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy}
              className="w-full py-3 px-4 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>
                Continue with Google as {ROLE_CARDS.find((r) => r.role === selectedRole)?.title}
              </span>
            </button>
            <p className="mt-2 text-xs text-slate-500 text-center">
              Instant verified authentication · Recommended for fastest onboarding
            </p>
          </div>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs text-slate-400">or use email & password</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name or Organisation Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Aarav Patel / Sabarmati FC"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {statusMsg && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                {statusMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 bg-[#00E676] text-[#0B162C] text-sm font-bold rounded-lg hover:bg-[#1ef08a] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {busy
                ? 'Processing...'
                : mode === 'register'
                  ? `Create ${ROLE_CARDS.find((r) => r.role === selectedRole)?.title} Account`
                  : mode === 'login'
                    ? 'Sign In with Email'
                    : 'Send Password Reset Email'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowProviderNote((s) => !s)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0B162C] cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" />
              <span>Firebase Email/Password Console Setup Guide</span>
            </button>
            {showProviderNote && (
              <div className="mt-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                <p>
                  Google Sign-In is pre-provisioned automatically. To also enable Email/Password registration in your Firebase project:
                </p>
                <p>
                  1. Open Firebase Console → Authentication → Sign-in method.
                </p>
                <p>
                  2. Click <strong>Add new provider</strong> → select <strong>Email/Password</strong> → toggle Enable and Save.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
