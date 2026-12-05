import React, { useEffect, useState } from 'react';
import { Database, Loader2, MapPin, Sparkles } from 'lucide-react';
import { EnquiryModal } from '../components/EnquiryModal';
import { SportBridgeAssistant } from '../components/SportBridgeAssistant';
import { VerificationBadge } from '../components/VerificationBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { computeGroundedRecommendations, type GroundedAthleteInput } from '../utils/aiMatcher';
import {
  AHMEDABAD_AREAS,
  EXPERIENCE_LEVELS,
  SKILL_LEVELS,
  SPORTS,
  TIMING_SLOTS,
  type AIRecommendationResponse,
  type AppRoute,
  type AthleteProfile,
  type CoachOrAcademy,
  type ExperienceLevel,
  type Facility,
  type Opportunity,
  type PreferredTiming,
  type SkillLevel,
  type SportType,
} from '../types/sportbridge';

interface AIRecommendationsPageProps {
  coaches: CoachOrAcademy[];
  facilities: Facility[];
  opportunities: Opportunity[];
  athleteProfiles?: AthleteProfile[];
  initialPreset?: Partial<GroundedAthleteInput> | null;
  loadingCatalog?: boolean;
  samplePreviewMode?: boolean;
  onEnableSamplePreview?: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function AIRecommendationsPage({
  coaches,
  facilities,
  opportunities,
  athleteProfiles = [],
  initialPreset = null,
  loadingCatalog = false,
  samplePreviewMode = false,
  onEnableSamplePreview,
  onNavigate,
}: AIRecommendationsPageProps) {
  const { athleteProfile } = useAuth();
  const { showToast } = useToast();

  const [sport, setSport] = useState<SportType>(
    initialPreset?.preferredSport || athleteProfile?.preferredSport || 'Football'
  );
  const [area, setArea] = useState<string>(
    initialPreset?.area || athleteProfile?.area || 'Navrangpura'
  );
  const [age, setAge] = useState<number>(initialPreset?.age || athleteProfile?.age || 17);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    initialPreset?.experienceLevel || athleteProfile?.experienceLevel || 'Intermediate'
  );
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(
    initialPreset?.skillLevel || athleteProfile?.skillLevel || 'Club Level'
  );
  const [monthlyBudget, setMonthlyBudget] = useState<number>(
    initialPreset?.monthlyBudget ?? athleteProfile?.monthlyBudget ?? 2000
  );
  const [preferredTimings, setPreferredTimings] = useState<PreferredTiming>(
    initialPreset?.preferredTimings || athleteProfile?.preferredTimings || 'Evening (4:30–7:00 PM)'
  );
  const [trainingGoals, setTrainingGoals] = useState<string>(
    initialPreset?.trainingGoals ||
      athleteProfile?.trainingGoals ||
      'Improve ball control, tactical awareness, and prepare for district selection trials.'
  );

  useEffect(() => {
    if (!initialPreset) return;
    if (initialPreset.preferredSport) setSport(initialPreset.preferredSport);
    if (initialPreset.area) setArea(initialPreset.area);
    if (typeof initialPreset.age === 'number') setAge(initialPreset.age);
    if (initialPreset.experienceLevel) setExperienceLevel(initialPreset.experienceLevel);
    if (initialPreset.skillLevel) setSkillLevel(initialPreset.skillLevel);
    if (typeof initialPreset.monthlyBudget === 'number') setMonthlyBudget(initialPreset.monthlyBudget);
    if (initialPreset.preferredTimings) setPreferredTimings(initialPreset.preferredTimings);
    if (initialPreset.trainingGoals) setTrainingGoals(initialPreset.trainingGoals);
  }, [initialPreset]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AIRecommendationResponse | null>(null);

  const [enquiryTarget, setEnquiryTarget] = useState<{
    id: string;
    ownerId: string;
    name: string;
    sport: SportType;
    type: 'coach_academy' | 'facility';
    isSampleDemo: boolean;
  } | null>(null);

  const totalCatalogRecords = coaches.length + facilities.length + opportunities.length;

  const runRecommendations = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');

    if (!Number.isFinite(age) || age < 6 || age > 75) {
      setError('Please enter a valid athlete age between 6 and 75 years.');
      return;
    }
    if (!Number.isFinite(monthlyBudget) || monthlyBudget < 0) {
      setError('Monthly budget cannot be negative.');
      return;
    }
    if (trainingGoals.trim().length < 5) {
      setError('Please describe your training goals (at least 5 characters) for accurate matching.');
      return;
    }
    if (totalCatalogRecords === 0) {
      setResult({
        summary:
          'No coaches, academies, facilities, or opportunities exist in the active database yet. SportBridge AI never generates fictional providers or trials.',
        insufficientDataNote:
          'Partners can submit real Ahmedabad Football and Athletics listings, or turn Public Demo Mode ON to preview the sample catalog.',
        recommendedCoaches: [],
        recommendedFacilities: [],
        recommendedOpportunities: [],
      });
      showToast('info', 'Database currently has 0 listings to match against.');
      return;
    }

    const athleteInput: GroundedAthleteInput = {
      fullName: initialPreset?.fullName || athleteProfile?.fullName || 'Ahmedabad Athlete',
      age,
      area,
      preferredSport: sport,
      experienceLevel,
      skillLevel,
      trainingGoals: trainingGoals.trim(),
      monthlyBudget,
      preferredTimings,
    };

    setLoading(true);
    try {
      const resp = await fetch('./api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          athlete: athleteInput,
          catalog: {
            coachesAndAcademies: coaches.map((c) => ({
              id: c.id,
              listingType: c.listingType,
              name: c.name,
              sport: c.sport,
              area: c.area,
              experienceYears: c.experienceYears,
              experienceLevelsServed: c.experienceLevelsServed,
              ageGroups: c.ageGroups,
              coachingCategory: c.coachingCategory,
              specialisations: c.specialisations,
              skillLevelsServed: c.skillLevelsServed,
              qualifications: c.qualifications,
              programmes: c.programmes,
              monthlyFee: c.monthlyFee,
              timings: c.timings,
              verificationStatus: c.verificationStatus,
              isSampleDemo: c.isSampleDemo,
              isDemo: Boolean(c.isDemo || c.dataType === 'DEMO' || c.isSampleDemo),
              dataType: c.dataType || (c.isSampleDemo ? 'DEMO' : 'LIVE'),
            })),
            facilities: facilities.map((f) => ({
              id: f.id,
              name: f.name,
              sport: f.sport,
              facilityType: f.facilityType,
              area: f.area,
              pricingLabel: f.pricingLabel,
              priceAmount: f.priceAmount,
              timings: f.timings,
              amenities: f.amenities,
              verificationStatus: f.verificationStatus,
              isSampleDemo: f.isSampleDemo,
              isDemo: Boolean(f.isDemo || f.dataType === 'DEMO' || f.isSampleDemo),
              dataType: f.dataType || (f.isSampleDemo ? 'DEMO' : 'LIVE'),
            })),
            opportunities: opportunities.map((o) => ({
              id: o.id,
              eventName: o.eventName,
              sport: o.sport,
              category: o.category,
              organiser: o.organiser,
              area: o.area,
              eventDate: o.eventDate,
              registrationDeadline: o.registrationDeadline,
              eligibility: o.eligibility,
              fees: o.fees,
              feeAmount: o.feeAmount,
              verificationStatus: o.verificationStatus,
              isSampleDemo: o.isSampleDemo,
              isDemo: Boolean(o.isDemo || o.dataType === 'DEMO' || o.isSampleDemo),
              dataType: o.dataType || (o.isSampleDemo ? 'DEMO' : 'LIVE'),
            })),
          },
        }),
      });

      const contentType = resp.headers.get('content-type') || '';
      if (!resp.ok || !contentType.includes('application/json')) {
        const localMatch = computeGroundedRecommendations(athleteInput, {
          coaches,
          facilities,
          opportunities,
        });
        setResult(localMatch);
        showToast('success', 'Personalised recommendations matched against active catalog records.');
        return;
      }

      const data = (await resp.json()) as AIRecommendationResponse & { error?: string };
      setResult(data);
      showToast('success', 'Personalised AI recommendations updated from database records.');
    } catch {
      const localMatch = computeGroundedRecommendations(athleteInput, {
        coaches,
        facilities,
        opportunities,
      });
      setResult(localMatch);
      showToast('success', 'Personalised recommendations matched against active catalog records.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="pb-6 border-b border-slate-200 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
              AI Recommendation Engine · Grounded in Platform Database
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
              Personalised AI Matcher & Sports Assistant
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Evaluates your sport, age, Ahmedabad location, experience, skill level, goals, budget, and preferred timings strictly against real database records—with transparent match reasoning and never any fictional listings.
            </p>
          </div>
          {athleteProfile && (
            <button
              type="button"
              onClick={() => {
                setSport(athleteProfile.preferredSport);
                setArea(athleteProfile.area);
                setAge(athleteProfile.age);
                setExperienceLevel(athleteProfile.experienceLevel);
                setSkillLevel(athleteProfile.skillLevel);
                setMonthlyBudget(athleteProfile.monthlyBudget);
                setPreferredTimings(athleteProfile.preferredTimings);
                setTrainingGoals(athleteProfile.trainingGoals);
                showToast('info', 'Loaded parameters from your saved Athlete Profile.');
              }}
              className="px-4 py-2 border border-slate-300 bg-white text-xs font-semibold text-[#0B162C] rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              Sync From My Saved Profile
            </button>
          )}
        </div>

        {/* Empty Catalog Guard Banner */}
        {!loadingCatalog && totalCatalogRecords === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider flex items-center gap-1.5">
                <Database className="w-4 h-4" />
                <span>Database Has 0 Active Listings</span>
              </p>
              <p className="text-sm text-slate-700">
                Because SportBridge AI never invents providers or trials, AI matching currently has no database records to score. Register genuine listings or ask an administrator to enable Demo Mode.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Register Listing
              </button>
              {!samplePreviewMode && onEnableSamplePreview && (
                <button
                  type="button"
                  onClick={onEnableSamplePreview}
                  className="px-4 py-2 border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Open Demo Data Management
                </button>
              )}
            </div>
          </div>
        )}

        {/* Recommendation Form + Results */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={runRecommendations}
            noValidate
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0B162C]">Athlete Parameters</h2>
              <span className="text-[11px] font-mono-tabular text-slate-500">
                {totalCatalogRecords} DB records
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ai-sport" className="block text-xs font-semibold text-slate-700 mb-1">
                  Sport
                </label>
                <select
                  id="ai-sport"
                  value={sport}
                  onChange={(e) => setSport(e.target.value as SportType)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {SPORTS.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ai-age" className="block text-xs font-semibold text-slate-700 mb-1">
                  Age (Years)
                </label>
                <input
                  id="ai-age"
                  type="number"
                  min={6}
                  max={75}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ai-area" className="block text-xs font-semibold text-slate-700 mb-1">
                Ahmedabad Location
              </label>
              <select
                id="ai-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {AHMEDABAD_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ai-exp" className="block text-xs font-semibold text-slate-700 mb-1">
                  Experience
                </label>
                <select
                  id="ai-exp"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {EXPERIENCE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ai-skill" className="block text-xs font-semibold text-slate-700 mb-1">
                  Skill Level
                </label>
                <select
                  id="ai-skill"
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="ai-budget" className="block text-xs font-semibold text-slate-700 mb-1">
                Monthly Budget (₹ INR)
              </label>
              <input
                id="ai-budget"
                type="number"
                min={0}
                max={50000}
                step={100}
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="ai-timings" className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred Training Timings
              </label>
              <select
                id="ai-timings"
                value={preferredTimings}
                onChange={(e) => setPreferredTimings(e.target.value as PreferredTiming)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {TIMING_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ai-goals" className="block text-xs font-semibold text-slate-700 mb-1">
                Training Goals
              </label>
              <textarea
                id="ai-goals"
                rows={3}
                value={trainingGoals}
                onChange={(e) => setTrainingGoals(e.target.value)}
                maxLength={500}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={loading || loadingCatalog}
              className="w-full py-3 px-4 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#00E676]" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#00E676]" />
              )}
              <span>
                {loading
                  ? 'Analysing Platform Database...'
                  : 'Generate Personalised Recommendations'}
              </span>
            </button>

            {error && (
              <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {error}
              </div>
            )}
          </form>

          {/* AI Results */}
          <div className="lg:col-span-8 space-y-6">
            {!result ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-3">
                <h2 className="text-xl font-bold text-[#0B162C]">
                  Personalised Ahmedabad Matchmaking
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Fill in your sport, age, Ahmedabad locality, experience, skill level, goals, monthly budget, and preferred timings on the left, then click <strong>Generate Personalised Recommendations</strong>.
                </p>
                <p className="text-xs text-slate-500">
                  Every match includes plain-language reasoning referencing actual coaches, academies, facilities, and trials stored in the database—alongside their verification status.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-[#0B162C] text-white rounded-xl p-6">
                  <p className="text-xs font-semibold text-[#00E676] uppercase tracking-wider">
                    AI Analysis Summary
                  </p>
                  <p className="mt-2 text-sm text-slate-200 leading-relaxed">{result.summary}</p>
                  {result.insufficientDataNote && (
                    <p className="mt-3 text-xs text-amber-200 bg-white/10 rounded-lg px-3 py-2">
                      {result.insufficientDataNote}
                    </p>
                  )}
                </div>

                {/* Recommended Coaches & Academies */}
                <section className="space-y-3">
                  <h3 className="text-base font-bold text-[#0B162C]">
                    Recommended Coaches & Academies ({result.recommendedCoaches.length})
                  </h3>
                  {result.recommendedCoaches.length === 0 ? (
                    <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-xl p-4">
                      No coaching listings matched all your current criteria in the database. Try increasing your monthly budget or broadening timings.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {result.recommendedCoaches.map((rec) => {
                        const match = coaches.find((c) => c.id === rec.id);
                        if (!match) return null;
                        return (
                          <div
                            key={rec.id}
                            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row justify-between gap-4"
                          >
                            <div className="space-y-2">
                              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                                <span className="font-mono-tabular font-bold text-[#047857]">
                                  {rec.matchPercentage}% Match
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{match.sport}</span>
                                <VerificationBadge
                                  status={match.verificationStatus}
                                  isSampleDemo={match.isSampleDemo}
                                  isDemo={match.isDemo}
                                  dataType={match.dataType}
                                  compact
                                />
                              </div>
                              <h4 className="text-lg font-bold text-[#0B162C]">{match.name}</h4>
                              <p className="text-xs text-slate-600 flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                <span>{match.area}, Ahmedabad · {match.timings.join(', ')}</span>
                              </p>
                              <div className="pt-1">
                                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                                  Why this matches you
                                </p>
                                <ul className="text-xs text-slate-700 space-y-1 mt-1">
                                  {rec.reasons.map((r, i) => (
                                    <li key={i}>• {r}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>

                            <div className="sm:w-44 shrink-0 flex flex-col sm:items-end justify-between gap-3">
                              <div className="sm:text-right">
                                <p className="text-xs text-slate-500">Monthly Fee</p>
                                <p className="font-mono-tabular text-base font-bold text-[#0B162C] tabular-nums">
                                  ₹{match.monthlyFee.toLocaleString('en-IN')}/mo
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setEnquiryTarget({
                                    id: match.id,
                                    ownerId: match.ownerId,
                                    name: match.name,
                                    sport: match.sport,
                                    type: 'coach_academy',
                                    isSampleDemo: match.isSampleDemo,
                                  })
                                }
                                className="px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
                              >
                                Send Enquiry
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Recommended Facilities */}
                <section className="space-y-3">
                  <h3 className="text-base font-bold text-[#0B162C]">
                    Recommended Training Facilities ({result.recommendedFacilities.length})
                  </h3>
                  {result.recommendedFacilities.length === 0 ? (
                    <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-xl p-4">
                      No training facilities in the database matched your current criteria.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {result.recommendedFacilities.map((rec) => {
                        const fac = facilities.find((f) => f.id === rec.id);
                        if (!fac) return null;
                        return (
                          <div key={rec.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                              <span className="font-mono-tabular font-bold text-[#047857]">
                                {rec.matchPercentage}% Match · {fac.area}
                              </span>
                              <VerificationBadge
                                status={fac.verificationStatus}
                                isSampleDemo={fac.isSampleDemo}
                                isDemo={fac.isDemo}
                                dataType={fac.dataType}
                                compact
                              />
                            </div>
                            <h4 className="text-base font-bold text-[#0B162C]">{fac.name}</h4>
                            <p className="text-xs font-mono-tabular text-slate-700">{fac.pricingLabel}</p>
                            <ul className="text-xs text-slate-600 space-y-1 pt-1">
                              {rec.reasons.map((r, i) => (
                                <li key={i}>• {r}</li>
                              ))}
                            </ul>
                            <button
                              type="button"
                              onClick={() =>
                                setEnquiryTarget({
                                  id: fac.id,
                                  ownerId: fac.ownerId,
                                  name: fac.name,
                                  sport: fac.sport === 'Athletics' ? 'Athletics' : 'Football',
                                  type: 'facility',
                                  isSampleDemo: fac.isSampleDemo,
                                })
                              }
                              className="mt-2 px-3.5 py-1.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              Enquire Venue
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Recommended Opportunities */}
                <section className="space-y-3">
                  <h3 className="text-base font-bold text-[#0B162C]">
                    Recommended Trials & Competitions ({result.recommendedOpportunities.length})
                  </h3>
                  {result.recommendedOpportunities.length === 0 ? (
                    <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-xl p-4">
                      No upcoming competitions, trials, or scholarships matched your current criteria.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {result.recommendedOpportunities.map((rec) => {
                        const opp = opportunities.find((o) => o.id === rec.id);
                        if (!opp) return null;
                        return (
                          <div key={rec.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                              <span className="font-mono-tabular font-bold text-[#047857]">
                                {rec.matchPercentage}% Match · {opp.category}
                              </span>
                              <VerificationBadge
                                status={opp.verificationStatus}
                                isSampleDemo={opp.isSampleDemo}
                                isDemo={opp.isDemo}
                                dataType={opp.dataType}
                                compact
                              />
                            </div>
                            <h4 className="text-base font-bold text-[#0B162C]">{opp.eventName}</h4>
                            <p className="text-xs text-slate-600 tabular-nums">
                              {opp.area} · Event: {opp.eventDate} · {opp.fees}
                            </p>
                            <ul className="text-xs text-slate-600 space-y-1 pt-1">
                              {rec.reasons.map((r, i) => (
                                <li key={i}>• {r}</li>
                              ))}
                            </ul>
                            <button
                              type="button"
                              onClick={() => onNavigate('opportunities')}
                              className="mt-2 px-3.5 py-1.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              Open Opportunities Page
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        </div>

        {/* Embedded SportBridge Assistant */}
        <section className="pt-4">
          <SportBridgeAssistant
            coaches={coaches}
            facilities={facilities}
            opportunities={opportunities}
            athleteProfiles={athleteProfiles}
            onNavigate={onNavigate}
            embedded
          />
        </section>
      </div>

      {enquiryTarget && (
        <EnquiryModal
          target={enquiryTarget}
          onClose={() => setEnquiryTarget(null)}
          onNavigate={onNavigate}
        />
      )}
    </main>
  );
}
