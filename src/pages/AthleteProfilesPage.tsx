import { useMemo, useState } from 'react';
import {
  Award,
  Clock,
  FlaskConical,
  Loader2,
  Lock,
  MapPin,
  Search,
  Sparkles,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { VerificationBadge } from '../components/VerificationBadge';
import {
  AHMEDABAD_AREAS,
  EXPERIENCE_LEVELS,
  SKILL_LEVELS,
  type AppRoute,
  type AthleteProfile,
} from '../types/sportbridge';
import type { GroundedAthleteInput } from '../utils/aiMatcher';

interface AthleteProfilesPageProps {
  athleteProfiles: AthleteProfile[];
  loadingCatalog?: boolean;
  samplePreviewMode?: boolean;
  onEnableSamplePreview?: () => void;
  onMatchAthleteInAI?: (preset: Partial<GroundedAthleteInput>) => void;
  onOpenAthleteDashboard?: (athleteId?: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function AthleteProfilesPage({
  athleteProfiles,
  loadingCatalog = false,
  samplePreviewMode = true,
  onEnableSamplePreview,
  onMatchAthleteInAI,
  onOpenAthleteDashboard,
  onNavigate,
}: AthleteProfilesPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<'All' | 'Football' | 'Athletics'>('All');
  const [areaFilter, setAreaFilter] = useState('All');
  const [experienceFilter, setExperienceFilter] = useState('All');
  const [skillFilter, setSkillFilter] = useState('All');
  const [maxBudget, setMaxBudget] = useState<number>(0);

  const filtered = useMemo(() => {
    return athleteProfiles.filter((athlete) => {
      if (sportFilter !== 'All' && athlete.preferredSport !== sportFilter) return false;
      if (areaFilter !== 'All' && athlete.area !== areaFilter) return false;
      if (experienceFilter !== 'All' && athlete.experienceLevel !== experienceFilter) return false;
      if (skillFilter !== 'All' && athlete.skillLevel !== skillFilter) return false;
      if (maxBudget > 0 && athlete.monthlyBudget > maxBudget) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${athlete.fullName} ${athlete.area} ${athlete.preferredSport} ${athlete.trainingGoals} ${athlete.previousAchievements || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [athleteProfiles, sportFilter, areaFilter, experienceFilter, skillFilter, maxBudget, searchQuery]);

  const resetFilters = () => {
    setSearchQuery('');
    setSportFilter('All');
    setAreaFilter('All');
    setExperienceFilter('All');
    setSkillFilter('All');
    setMaxBudget(0);
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-slate-200">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                Ahmedabad Talent Showcase · Football &amp; Athletics
              </p>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300 bg-amber-100 text-amber-950 text-[11px] font-bold">
                <FlaskConical className="w-3 h-3 text-amber-800" />
                <span>READ-ONLY DEMO PROFILES</span>
              </span>
            </div>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
              Sample Athlete Profiles ({athleteProfiles.length})
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Explore fictional Ahmedabad Football and Athletics athlete profiles demonstrating goals, age brackets, training timings, and budgets. All profiles displayed here are strictly read-only demonstration records; real athlete accounts remain private.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onOpenAthleteDashboard ? onOpenAthleteDashboard() : onNavigate('athlete-dashboard')
              }
              className="px-4 py-2.5 bg-[#00E676] text-[#0B162C] text-sm font-bold rounded-lg hover:bg-[#1ef08a] whitespace-nowrap cursor-pointer"
            >
              Open Athlete Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="px-4 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] whitespace-nowrap cursor-pointer"
            >
              Create Your Athlete Profile
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search sample athlete profiles"
                placeholder="Search athlete name, goal, or achievement..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
              />
            </div>

            <div className="md:col-span-3 flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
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

            <div className="md:col-span-2">
              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                aria-label="Filter athletes by area"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="All">All Ahmedabad Areas</option>
                {AHMEDABAD_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 grid grid-cols-2 gap-2">
              <select
                value={experienceFilter}
                onChange={(e) => setExperienceFilter(e.target.value)}
                aria-label="Filter by experience level"
                className="px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="All">All Experience</option>
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
              <select
                value={skillFilter}
                onChange={(e) => setSkillFilter(e.target.value)}
                aria-label="Filter by skill level"
                className="px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="All">All Skills</option>
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="tabular-nums font-medium text-slate-700">
                Showing {filtered.length} of {athleteProfiles.length} sample athlete profiles
              </span>
              <select
                value={maxBudget}
                onChange={(e) => setMaxBudget(Number(e.target.value))}
                aria-label="Filter by monthly training budget"
                className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white text-slate-700"
              >
                <option value={0}>Any Training Budget</option>
                <option value={1500}>Budget up to ₹1,500/mo</option>
                <option value={2000}>Budget up to ₹2,000/mo</option>
                <option value={3000}>Budget up to ₹3,000/mo</option>
              </select>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#0B162C] hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {loadingCatalog ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 flex items-center justify-center gap-2.5 text-sm text-slate-600">
            <Loader2 className="w-5 h-5 animate-spin text-[#047857]" />
            <span>Loading sample athlete profiles...</span>
          </div>
        ) : athleteProfiles.length === 0 ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
            <h2 className="text-xl font-bold text-[#0B162C]">
              Public Demo Mode is Currently Turned Off
            </h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto">
              Live athlete profiles stay private to their owners and verified partners. Turn Public Demo Mode back ON to browse all 15 fictional Ahmedabad athlete profiles.
            </p>
            {!samplePreviewMode && onEnableSamplePreview && (
              <button
                type="button"
                onClick={onEnableSamplePreview}
                className="px-5 py-2.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
              >
                Turn Public Demo Mode ON
              </button>
            )}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-10 text-center">
            <h2 className="text-lg font-bold text-[#0B162C]">No matching athlete profiles found</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try resetting your sport, Ahmedabad locality, experience, or budget filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 bg-[#0B162C] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((athlete) => (
              <article
                key={athlete.id || athlete.userId}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#047857]">
                      {athlete.preferredSport} · Age {athlete.age}
                      {athlete.isUnder18 ? ' (Youth U-18)' : ''}
                    </span>
                    <VerificationBadge
                      status="sample_demo"
                      isDemo={Boolean(athlete.isDemo ?? true)}
                      dataType={athlete.dataType || 'DEMO'}
                      compact
                    />
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-[#0B162C]">{athlete.fullName}</h2>
                    <p className="mt-1 text-xs text-slate-600 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{athlete.area}, Ahmedabad</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg p-3">
                    <div>
                      <p className="text-[11px] text-slate-500">Experience</p>
                      <p className="font-semibold text-[#0B162C]">{athlete.experienceLevel}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Skill Level</p>
                      <p className="font-semibold text-[#0B162C]">{athlete.skillLevel}</p>
                    </div>
                    <div className="col-span-2 pt-1 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-slate-500 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{athlete.preferredTimings}</span>
                      </span>
                      <span className="font-mono-tabular font-bold text-[#0B162C] inline-flex items-center gap-1">
                        <Wallet className="w-3 h-3 text-[#047857]" />
                        <span>₹{athlete.monthlyBudget.toLocaleString('en-IN')}/mo</span>
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    <span className="font-semibold text-[#0B162C]">Goals: </span>
                    {athlete.trainingGoals}
                  </p>

                  {athlete.previousAchievements && (
                    <p className="text-xs text-slate-600 flex items-start gap-1.5">
                      <Award className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5" />
                      <span>{athlete.previousAchievements}</span>
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>Read-only demo record</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAthleteDashboard
                          ? onOpenAthleteDashboard(athlete.id || athlete.userId)
                          : onNavigate('athlete-dashboard')
                      }
                      className="px-2.5 py-1.5 border border-slate-300 bg-white text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      Dashboard
                    </button>
                    {onMatchAthleteInAI && (
                      <button
                        type="button"
                        onClick={() =>
                          onMatchAthleteInAI({
                            fullName: athlete.fullName,
                            age: athlete.age,
                            area: athlete.area,
                            preferredSport: athlete.preferredSport,
                            experienceLevel: athlete.experienceLevel,
                            skillLevel: athlete.skillLevel,
                            trainingGoals: athlete.trainingGoals,
                            monthlyBudget: athlete.monthlyBudget,
                            preferredTimings: athlete.preferredTimings,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#00E676]" />
                        <span>AI Match</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-start gap-2.5">
            <UserCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
            <span>
              Notice: These 15 athlete profiles are fictional demonstration profiles tagged <strong>DEMO</strong>. Visitors can inspect and test AI matching against them in read-only mode without modifying or deleting any records.
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
