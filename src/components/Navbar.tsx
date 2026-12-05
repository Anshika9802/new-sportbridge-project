import { useState } from 'react';
import { Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types/sportbridge';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const NAV_LINKS: Array<{ route: AppRoute; label: string; mobileLabel?: string }> = [
  { route: 'home', label: 'Home' },
  { route: 'coaching', label: 'Coaching' },
  { route: 'facilities', label: 'Facilities' },
  { route: 'opportunities', label: 'Opportunities' },
  { route: 'find-for-me', label: 'Find For Me', mobileLabel: 'Find Opportunities For Me' },
  { route: 'athlete-dashboard', label: 'Athlete Dashboard' },
  { route: 'athletes', label: 'Athletes' },
  { route: 'demo-data', label: 'Demo Data', mobileLabel: 'Explore Demo Data' },
  { route: 'about', label: 'About Us' },
];

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const { firebaseUser, isAdmin, isSuspended, isEmailVerified } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  const isAuthenticated = Boolean(firebaseUser);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 xl:gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B162C] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#00E676] rounded"
        >
          SPORTBRIDGE <span className="text-[#047857]">AI</span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-2.5 xl:gap-4 text-xs xl:text-[13px] font-medium text-slate-600">
          {NAV_LINKS.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                title={item.mobileLabel || item.label}
                onClick={() => handleNav(item.route)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#00E676] ${
                  active
                    ? 'text-[#0B162C] border-[#00E676] font-semibold'
                    : 'border-transparent hover:text-[#0B162C] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              handleNav(
                isAuthenticated
                  ? isSuspended
                    ? 'auth'
                    : isEmailVerified && isAdmin
                      ? 'admin'
                      : 'dashboard'
                  : 'auth'
              )
            }
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-[#0B162C] text-white hover:bg-[#132240] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#00E676]"
          >
            {isAuthenticated && isEmailVerified && isAdmin && (
              <ShieldCheck className="w-4 h-4 text-[#00E676]" />
            )}
            <span>
              {isAuthenticated
                ? isEmailVerified
                  ? isSuspended
                    ? 'Account Suspended'
                    : isAdmin
                      ? 'Admin Dashboard'
                      : 'Dashboard'
                  : 'Verify Account'
                : 'Login / Sign Up'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 text-[#0B162C] hover:bg-slate-50 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-1">
          {NAV_LINKS.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNav(item.route)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentRoute === item.route
                  ? 'bg-slate-100 text-[#0B162C] font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.mobileLabel || item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('register-partner')}
            className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              currentRoute === 'register-partner'
                ? 'bg-slate-100 text-[#0B162C] font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Register Coach / Academy
          </button>
          <button
            type="button"
            onClick={() => handleNav('ai-match')}
            className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
              currentRoute === 'ai-match'
                ? 'bg-slate-100 text-[#0B162C] font-semibold'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            AI Match & Assistant
          </button>
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() =>
                handleNav(
                  isAuthenticated
                    ? isSuspended
                      ? 'auth'
                      : isEmailVerified && isAdmin
                        ? 'admin'
                        : 'dashboard'
                    : 'auth'
                )
              }
              className="w-full py-2.5 px-4 bg-[#0B162C] text-white text-sm font-semibold rounded-lg"
            >
              {isAuthenticated
                ? isSuspended
                  ? 'Account Suspended'
                  : isEmailVerified && isAdmin
                    ? 'Open Admin Dashboard'
                    : 'Open Dashboard'
                : 'Login / Sign Up'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
