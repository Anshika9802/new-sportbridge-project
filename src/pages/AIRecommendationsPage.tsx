import React, { useState } from 'react';
import { MapPin, Sparkles } from 'lucide-react';
import { EnquiryModal } from '../components/EnquiryModal';
import { SportBridgeAssistant } from '../components/SportBridgeAssistant';
import { useAuth } from '../context/AuthContext';
import {
  AHMEDABAD_AREAS,
  EXPERIENCE_LEVELS,
  SKILL_LEVELS,
  SPORTS,
  TIMING_SLOTS,
  type AIRecommendationResponse,
  type AppRoute,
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
  onNavigate: (route: AppRoute) => void;
}

export function AIRecommendationsPage({
  coaches,
  facilities,
  opportunities,
  onNavigate,
}: AIRecommendationsPageProps) {
  const { athleteProfile } = useAuth();

  const [sport, setSport] = useState<SportType>(athleteProfile?.preferredSport || 'Football');
  const [area, setArea] = useState<string>(athleteProfile?.area || 'Navrangpura');
  const [age, setAge] = useState<number>(athleteProfile?.age || 17);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    athleteProfile?.experienceLevel || 'Intermediate'
  );
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(
    athleteProfile?.skillLevel || 'Club Level'
  );
  const [monthlyBudget, setMonthlyBudget] = useState<number>(athleteProfile?.monthlyBudget || 2000);
  const [preferredTimings, setPreferredTimings] = useState<PreferredTiming>(
    athleteProfile?.preferredTimings || 'Evening (4:30–7:00 PM)'
  );
  const [trainingGoals, setTrainingGoals] = useState<string>(
    athleteProfile?.trainingGoals ||
      'Improve ball control, tactical awareness, and prepare for district selection trials.'
  );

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

  const runRecommendations = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const resp = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          athlete: {
            fullName: athleteProfile?.fullName || 'Ahmedabad Athlete',
            age,
            area,
            preferredSport: sport,
            experienceLevel,
            skillLevel,
            trainingGoals,
            monthlyBudget,
            preferredTimings,
          },
          catalog: {
            coachesAndAcademies: coaches.map((c) => ({
              id: c.id,
              listingType: c.listingType,
              name: c.name,
              sport: c.sport,
              area: c.area,
              experienceYears: c.experienceYears,
              skillLevelsServed: c.skillLevelsServed,
              qualifications: c.qualifications,
              programmes: c.programmes,
              monthlyFee: c.monthlyFee,
              timings: c.timings,
              verificationStatus: c.verificationStatus,
              isSampleDemo: c.isSampleDemo,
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
            })),
          },
        }),
      });

      const data = (await resp.json()) as AIRecommendationResponse & { error?: string };
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to compute AI recommendations.');
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate recommendations.');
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
              Gemini AI · Grounded in Platform Database
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
              AI Recommendation Engine & Sports Assistant
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              SportBridge AI analyses your preferred sport, Ahmedabad area, budget, skill level, and timings strictly against real platform records—never generating fictional academies or trials.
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
              }}
              className="px-4 py-2 border border-slate-300 bg-white text-xs font-semibold text-[#0B162C] rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              Sync From My Saved Profile
            </button>
          )}
        </div>

        {/* Recommendation Form + Results */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={runRecommendations}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#0B162C]">Athlete Parameters</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sport</label>
                <select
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
                <input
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ahmedabad Area
              </label>
              <select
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Experience
                </label>
                <select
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Skill Level
                </label>
                <select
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Monthly Budget (₹ INR)
              </label>
              <input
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred Training Timings
              </label>
              <select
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Training Goals
              </label>
              <textarea
                rows={3}
                value={trainingGoals}
                onChange={(e) => setTrainingGoals(e.target.value)}
                maxLength={500}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#00E676]" />
              <span>{loading ? 'Analysing Platform Database...' : 'Generate AI Recommendations'}</span>
            </button>

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {error}
              </div>
            )}
          </form>

          {/* AI Results */}
          <div className="lg:col-span-8 space-y-6">
            {!result ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8">
                <h2 className="text-xl font-bold text-[#0B162C]">
                  Personalized Ahmedabad Matchmaking
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Adjust your profile inputs on the left and click <strong>Generate AI Recommendations</strong>. Gemini AI will score and explain matches across coaches, academies, grounds/tracks, and trials directly from our live database.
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
                      No coaching listings met all your current criteria. Try increasing the monthly budget or broadening timings.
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
                                <span aria-hidden="true">·</span>
                                <span>{match.isSampleDemo ? 'Sample Demo Data' : match.verificationStatus}</span>
                              </div>
                              <h4 className="text-lg font-bold text-[#0B162C]">{match.name}</h4>
                              <p className="text-xs text-slate-600 flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                <span>{match.area}, Ahmedabad</span>
                              </p>
                              <ul className="text-xs text-slate-700 space-y-1 pt-1">
                                {rec.reasons.map((r, i) => (
                                  <li key={i}>• {r}</li>
                                ))}
                              </ul>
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
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {result.recommendedFacilities.map((rec) => {
                      const fac = facilities.find((f) => f.id === rec.id);
                      if (!fac) return null;
                      return (
                        <div key={rec.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                          <div className="text-xs text-slate-500 flex items-center gap-2">
                            <span className="font-mono-tabular font-bold text-[#047857]">
                              {rec.matchPercentage}% Match
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{fac.area}</span>
                          </div>
                          <h4 className="text-base font-bold text-[#0B162C]">{fac.name}</h4>
                          <p className="text-xs font-mono-tabular text-slate-700">{fac.pricingLabel}</p>
                          <ul className="text-xs text-slate-600 space-y-1">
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
                </section>

                {/* Recommended Opportunities */}
                <section className="space-y-3">
                  <h3 className="text-base font-bold text-[#0B162C]">
                    Recommended Trials & Competitions ({result.recommendedOpportunities.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {result.recommendedOpportunities.map((rec) => {
                      const opp = opportunities.find((o) => o.id === rec.id);
                      if (!opp) return null;
                      return (
                        <div key={rec.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                          <div className="text-xs text-slate-500 flex items-center gap-2">
                            <span className="font-mono-tabular font-bold text-[#047857]">
                              {rec.matchPercentage}% Match
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{opp.category}</span>
                          </div>
                          <h4 className="text-base font-bold text-[#0B162C]">{opp.eventName}</h4>
                          <p className="text-xs text-slate-600 tabular-nums">
                            {opp.area} · Event: {opp.eventDate} · {opp.fees}
                          </p>
                          <ul className="text-xs text-slate-600 space-y-1">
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
