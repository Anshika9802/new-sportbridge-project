import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  FlaskConical,
  Lock,
  MapPin,
  Search,
  Trophy,
  Users,
} from 'lucide-react';
import {
  FOOTBALL_POSITIONS,
  runRuleBasedOpportunityMatch,
  type FootballPosition,
  type SmartMatchResult,
} from '../utils/opportunityMatcher';
import {
  AHMEDABAD_AREAS,
  EXPERIENCE_LEVELS,
  SPORTS,
  type AppRoute,
  type CoachOrAcademy,
  type ExperienceLevel,
  type Facility,
  type Opportunity,
  type SportType,
} from '../types/sportbridge';

interface FindOpportunitiesPageProps {
  demoCoaches: CoachOrAcademy[];
  demoFacilities: Facility[];
  demoOpportunities: Opportunity[];
  totalDemoRecordsCount: number;
  onNavigate: (route: AppRoute) => void;
}

function DemoDataTag() {
  return (
    <span
      title="Fictional sample record from the SportBridge AI demo dataset (read-only)."
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300 bg-amber-100 text-amber-950 text-[11px] font-bold tracking-wide whitespace-nowrap shrink-0"
    >
      <FlaskConical className="w-3 h-3 text-amber-800 shrink-0" />
      <span>DEMO DATA</span>
    </span>
  );
}

const BUDGET_PRESETS = [
  { label: 'Free (₹0)', value: 0 },
  { label: '₹1,200/mo', value: 1200 },
  { label: '₹2,000/mo', value: 2000 },
  { label: '₹3,500/mo', value: 3500 },
];

export function FindOpportunitiesPage({
  demoCoaches,
  demoFacilities,
  demoOpportunities,
  totalDemoRecordsCount,
  onNavigate,
}: FindOpportunitiesPageProps) {
  const [age, setAge] = useState<number>(16);
  const [sport, setSport] = useState<SportType>('Football');
  const [footballPosition, setFootballPosition] = useState<FootballPosition>('Midfielder');
  const [location, setLocation] = useState<string>('Navrangpura');
  const [monthlyBudget, setMonthlyBudget] = useState<number>(2000);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('Intermediate');
  const [strictNearbyOnly, setStrictNearbyOnly] = useState<boolean>(false);

  const [formError, setFormError] = useState('');
  const [matchResult, setMatchResult] = useState<SmartMatchResult | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!Number.isFinite(age) || age < 6 || age > 75) {
      setFormError('Please enter a valid athlete age between 6 and 75 years.');
      return;
    }
    if (!Number.isFinite(monthlyBudget) || monthlyBudget < 0) {
      setFormError('Monthly budget cannot be negative.');
      return;
    }

    const result = runRuleBasedOpportunityMatch(
      {
        age: Math.round(age),
        sport,
        footballPosition: sport === 'Football' ? footballPosition : 'Any Position',
        location,
        monthlyBudget: Math.round(monthlyBudget),
        experienceLevel,
        strictNearbyOnly,
      },
      {
        coaches: demoCoaches,
        facilities: demoFacilities,
        opportunities: demoOpportunities,
      }
    );
    setMatchResult(result);
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <section className="bg-[#0B162C] text-white rounded-2xl p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#00E676]/40 bg-[#00E676]/15 text-[#00E676] text-xs font-bold tracking-wide uppercase">
                  <Compass className="w-3.5 h-3.5" />
                  <span>Rule-Based Smart Matching</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-amber-300/60 bg-amber-400/20 text-amber-200 text-xs font-bold tracking-wide uppercase">
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>DEMO DATA ({totalDemoRecordsCount} Records)</span>
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
                Find Opportunities For Me
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Enter your age, sport, football position (if applicable), Ahmedabad location, monthly budget, and experience level. Our transparent matching engine filters the existing {totalDemoRecordsCount} SportBridge AI demo records to recommend suitable academies, coaches, facilities, trials, and scholarships.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('demo-data')}
              className="px-4 py-2.5 border border-white/25 text-white text-xs font-semibold rounded-lg hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-center"
            >
              Browse All {totalDemoRecordsCount} Demo Records
            </button>
          </div>

          <div
            role="note"
            className="mt-6 bg-amber-50 border border-amber-300 text-amber-950 rounded-xl p-3.5 flex items-start gap-2.5 text-xs"
          >
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Demo Mode Disclaimer:</strong> Recommendations are matched strictly from the existing fictional demo dataset (never invented) and labelled <strong>DEMO DATA</strong> in read-only mode.
            </span>
          </div>
        </section>

        {/* Form + Results Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Athlete Intake Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4 lg:sticky lg:top-24"
          >
            <div>
              <h2 className="text-lg font-bold text-[#0B162C]">Your Profile Details</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                All 6 parameters guide rule-based eligibility and ranking.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="match-age" className="block text-xs font-semibold text-slate-700 mb-1">
                  1. Age (Years)
                </label>
                <input
                  id="match-age"
                  type="number"
                  min={6}
                  max={75}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-[#0B162C]"
                />
              </div>

              <div>
                <label htmlFor="match-sport" className="block text-xs font-semibold text-slate-700 mb-1">
                  2. Sport
                </label>
                <select
                  id="match-sport"
                  value={sport}
                  onChange={(e) => setSport(e.target.value as SportType)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B162C]"
                >
                  {SPORTS.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Football Position (if applicable) */}
            <div>
              <label htmlFor="match-position" className="block text-xs font-semibold text-slate-700 mb-1">
                3. Football Position (if applicable)
              </label>
              {sport === 'Football' ? (
                <select
                  id="match-position"
                  value={footballPosition}
                  onChange={(e) => setFootballPosition(e.target.value as FootballPosition)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B162C]"
                >
                  {FOOTBALL_POSITIONS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="px-3 py-2 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg">
                  Not applicable for Athletics (tracks sprint, middle-distance, jumps &amp; throws).
                </div>
              )}
            </div>

            {/* 4. Location */}
            <div>
              <label htmlFor="match-location" className="block text-xs font-semibold text-slate-700 mb-1">
                4. Location (Ahmedabad)
              </label>
              <select
                id="match-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B162C]"
              >
                <option value="All Ahmedabad">All Ahmedabad</option>
                {AHMEDABAD_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
              {location !== 'All Ahmedabad' && (
                <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={strictNearbyOnly}
                    onChange={(e) => setStrictNearbyOnly(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Strict nearby only (within 8 km of {location})</span>
                </label>
              )}
            </div>

            {/* 5. Monthly Budget */}
            <div>
              <label htmlFor="match-budget" className="block text-xs font-semibold text-slate-700 mb-1">
                5. Monthly Budget (₹ INR)
              </label>
              <input
                id="match-budget"
                type="number"
                min={0}
                max={100000}
                step={100}
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-[#0B162C]"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {BUDGET_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setMonthlyBudget(preset.value)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                      monthlyBudget === preset.value
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 6. Experience Level */}
            <div>
              <label htmlFor="match-experience" className="block text-xs font-semibold text-slate-700 mb-1">
                6. Experience Level
              </label>
              <select
                id="match-experience"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B162C]"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 bg-[#00E676] text-[#0B162C] text-sm font-bold rounded-lg hover:bg-[#1ef08a] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>Find Opportunities For Me</span>
            </button>

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}
          </form>

          {/* Results Column */}
          <div className="lg:col-span-8 space-y-6">
            {!matchResult ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-4">
                <h2 className="font-display text-2xl font-bold text-[#0B162C]">
                  Personalised Opportunity Finder
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Fill out your 6 athlete details on the left and click <strong>Find Opportunities For Me</strong>. We evaluate age brackets, sport, football position specialisation, distance from your Ahmedabad location, monthly budget ceiling, and experience level against the existing 61 demo records.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 pt-2">
                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
                    <p className="font-bold text-[#0B162C]">Transparent Rule-Based Logic</p>
                    <p className="mt-1 text-slate-600">
                      Every recommendation explains exactly why it matches—budget savings, age bracket, distance in km, and coaching focus.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
                    <p className="font-bold text-[#0B162C]">5 Opportunity Categories Covered</p>
                    <p className="mt-1 text-slate-600">
                      Academies, Coaches, Sports Facilities, Competitions &amp; Trials, and Scholarships &amp; Training Camps.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Summary Banner */}
                <div
                  className={`rounded-xl p-6 border ${
                    matchResult.totalMatches === 0
                      ? 'bg-rose-50 border-rose-200 text-rose-950'
                      : 'bg-[#0B162C] border-[#0B162C] text-white'
                  }`}
                >
                  <p
                    className={`text-xs font-semibold uppercase tracking-wider ${
                      matchResult.totalMatches === 0 ? 'text-rose-700' : 'text-[#00E676]'
                    }`}
                  >
                    {matchResult.totalMatches === 0
                      ? 'No Suitable Results Found'
                      : `Smart Match Summary · ${matchResult.totalMatches} Matches`}
                  </p>
                  <p
                    className={`mt-2 text-sm leading-relaxed ${
                      matchResult.totalMatches === 0 ? 'text-rose-900' : 'text-slate-200'
                    }`}
                  >
                    {matchResult.summary}
                  </p>
                  {matchResult.totalMatches === 0 && (
                    <p className="mt-2 text-xs text-rose-800">
                      Try increasing your monthly budget, widening your location distance, or switching experience level. SportBridge AI never invents academies or opportunities when no dataset record fits.
                    </p>
                  )}
                </div>

                {/* 1. Suitable Academies */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#0B162C] flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-[#047857]" />
                      <span>Suitable Academies ({matchResult.academies.length})</span>
                    </h3>
                    <DemoDataTag />
                  </div>
                  {matchResult.academies.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-600">
                      {matchResult.emptyNotes.academies}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {matchResult.academies.map(({ record, matchPercentage, reasons }) => (
                        <article
                          key={record.id}
                          className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row justify-between gap-4"
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono-tabular font-bold text-[#047857]">
                                {matchPercentage}% Match
                              </span>
                              <span className="text-slate-400">·</span>
                              <span className="text-slate-600">{record.coachingCategory || 'Academy'}</span>
                              <DemoDataTag />
                            </div>
                            <h4 className="text-lg font-bold text-[#0B162C]">{record.name}</h4>
                            <p className="text-xs text-slate-600 flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{record.area}, Ahmedabad · {record.timings.join(', ')}</span>
                            </p>
                            <ul className="text-xs text-slate-700 space-y-1 pt-1">
                              {reasons.map((r, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5" />
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="sm:w-40 shrink-0 flex flex-col sm:items-end justify-between gap-2 border-t sm:border-t-0 pt-3 sm:pt-0">
                            <div className="sm:text-right">
                              <p className="text-xs text-slate-500">Monthly Fee</p>
                              <p className="font-mono-tabular text-base font-bold text-[#0B162C] tabular-nums">
                                ₹{record.monthlyFee.toLocaleString('en-IN')}/mo
                              </p>
                            </div>
                            <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              <span>Read-only demo</span>
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                {/* 2. Relevant Coaches */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#0B162C] flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#047857]" />
                      <span>Relevant Coaches ({matchResult.coaches.length})</span>
                    </h3>
                    <DemoDataTag />
                  </div>
                  {matchResult.coaches.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-600">
                      {matchResult.emptyNotes.coaches}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {matchResult.coaches.map(({ record, matchPercentage, reasons }) => (
                        <article
                          key={record.id}
                          className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-3"
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-mono-tabular font-bold text-[#047857]">
                                {matchPercentage}% Match · {record.area}
                              </span>
                              <DemoDataTag />
                            </div>
                            <h4 className="text-base font-bold text-[#0B162C]">{record.name}</h4>
                            <p className="text-xs text-slate-500">
                              {record.coachingCategory || record.sport} · {record.experienceYears} yrs exp
                            </p>
                            <ul className="text-xs text-slate-700 space-y-1 pt-1">
                              {reasons.map((r, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5" />
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                            <span className="font-mono-tabular font-bold text-[#0B162C]">
                              ₹{record.monthlyFee.toLocaleString('en-IN')}/mo
                            </span>
                            <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              <span>Read-only demo</span>
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                {/* 3. Sports Facilities */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#0B162C] flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#047857]" />
                      <span>Sports Facilities ({matchResult.facilities.length})</span>
                    </h3>
                    <DemoDataTag />
                  </div>
                  {matchResult.facilities.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-600">
                      {matchResult.emptyNotes.facilities}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {matchResult.facilities.map(({ record, matchPercentage, reasons }) => (
                        <article
                          key={record.id}
                          className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-3"
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-mono-tabular font-bold text-[#047857]">
                                {matchPercentage}% Match · {record.facilityType}
                              </span>
                              <DemoDataTag />
                            </div>
                            <h4 className="text-base font-bold text-[#0B162C]">{record.name}</h4>
                            <p className="text-xs font-mono-tabular text-slate-700">
                              {record.pricingLabel}
                            </p>
                            <ul className="text-xs text-slate-700 space-y-1 pt-1">
                              {reasons.map((r, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5" />
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                            <span>{record.timings}</span>
                            <span className="text-[11px] inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              <span>Read-only demo</span>
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                {/* 4. Competitions & Trials */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#0B162C] flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-[#047857]" />
                      <span>Competitions &amp; Trials ({matchResult.competitionsAndTrials.length})</span>
                    </h3>
                    <DemoDataTag />
                  </div>
                  {matchResult.competitionsAndTrials.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-600">
                      {matchResult.emptyNotes.competitionsAndTrials}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {matchResult.competitionsAndTrials.map(({ record, matchPercentage, reasons }) => (
                        <article
                          key={record.id}
                          className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-3"
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-mono-tabular font-bold text-[#047857]">
                                {matchPercentage}% Match · {record.category}
                              </span>
                              <DemoDataTag />
                            </div>
                            <h4 className="text-base font-bold text-[#0B162C]">{record.eventName}</h4>
                            <p className="text-xs text-slate-600 flex items-center gap-1.5 tabular-nums">
                              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>
                                {record.eventDate} · Deadline {record.registrationDeadline} · {record.fees}
                              </span>
                            </p>
                            <ul className="text-xs text-slate-700 space-y-1 pt-1">
                              {reasons.map((r, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5" />
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                            <span className="truncate pr-2">{record.venue}</span>
                            <span className="text-[11px] inline-flex items-center gap-1 shrink-0">
                              <Lock className="w-3 h-3" />
                              <span>Read-only</span>
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                {/* 5. Scholarships & Training Camps */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#0B162C] flex items-center gap-2">
                      <Award className="w-4 h-4 text-[#047857]" />
                      <span>
                        Scholarships &amp; Training Camps ({matchResult.scholarshipsAndCamps.length})
                      </span>
                    </h3>
                    <DemoDataTag />
                  </div>
                  {matchResult.scholarshipsAndCamps.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-600">
                      {matchResult.emptyNotes.scholarshipsAndCamps}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {matchResult.scholarshipsAndCamps.map(({ record, matchPercentage, reasons }) => (
                        <article
                          key={record.id}
                          className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-3"
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-mono-tabular font-bold text-[#047857]">
                                {matchPercentage}% Match · {record.category}
                              </span>
                              <DemoDataTag />
                            </div>
                            <h4 className="text-base font-bold text-[#0B162C]">{record.eventName}</h4>
                            <p className="text-xs text-slate-600 flex items-center gap-1.5 tabular-nums">
                              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>
                                {record.eventDate} · Deadline {record.registrationDeadline} · {record.fees}
                              </span>
                            </p>
                            <ul className="text-xs text-slate-700 space-y-1 pt-1">
                              {reasons.map((r, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5" />
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                            <span className="truncate pr-2">{record.venue}</span>
                            <span className="text-[11px] inline-flex items-center gap-1 shrink-0">
                              <Lock className="w-3 h-3" />
                              <span>Read-only</span>
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
