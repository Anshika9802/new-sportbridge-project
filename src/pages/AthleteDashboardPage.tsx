import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, ShieldAlert, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  saveAthleteProfile,
  withdrawApplication,
} from '../services/firestoreService';
import {
  AHMEDABAD_AREAS,
  EXPERIENCE_LEVELS,
  SKILL_LEVELS,
  SPORTS,
  TIMING_SLOTS,
  type Application,
  type AppRoute,
  type CoachOrAcademy,
  type Enquiry,
  type ExperienceLevel,
  type Facility,
  type Opportunity,
  type PreferredTiming,
  type SkillLevel,
  type SportType,
} from '../types/sportbridge';
import { formatFirebaseAuthError } from '../utils/authHelpers';
import { validateAthleteProfileInput } from '../utils/profileHelpers';

interface AthleteDashboardPageProps {
  coaches: CoachOrAcademy[];
  facilities: Facility[];
  opportunities: Opportunity[];
  applications: Application[];
  enquiries: Enquiry[];
  onNavigate: (route: AppRoute) => void;
}

export function AthleteDashboardPage({
  coaches,
  facilities,
  opportunities,
  applications,
  enquiries,
  onNavigate,
}: AthleteDashboardPageProps) {
  const { firebaseUser, userAccount, athleteProfile, refreshUserProfile } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(
    athleteProfile?.fullName || userAccount?.displayName || firebaseUser?.displayName || ''
  );
  const [age, setAge] = useState<number>(athleteProfile?.age || 17);
  const [area, setArea] = useState<string>(athleteProfile?.area || 'Navrangpura');
  const [preferredSport, setPreferredSport] = useState<SportType>(
    athleteProfile?.preferredSport || 'Football'
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    athleteProfile?.experienceLevel || 'Beginner'
  );
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(
    athleteProfile?.skillLevel || 'Developing'
  );
  const [trainingGoals, setTrainingGoals] = useState(
    athleteProfile?.trainingGoals || ''
  );
  const [monthlyBudget, setMonthlyBudget] = useState<number>(
    athleteProfile?.monthlyBudget ?? 2000
  );
  const [preferredTimings, setPreferredTimings] = useState<PreferredTiming>(
    athleteProfile?.preferredTimings || 'Evening (4:30–7:00 PM)'
  );
  const [previousAchievements, setPreviousAchievements] = useState(
    athleteProfile?.previousAchievements || ''
  );
  const [photoUrl, setPhotoUrl] = useState(athleteProfile?.photoUrl || '');
  const [performanceVideoUrl, setPerformanceVideoUrl] = useState(
    athleteProfile?.performanceVideoUrl || ''
  );
  const [parentalConsent, setParentalConsent] = useState<boolean>(
    athleteProfile?.parentalConsent ?? false
  );
  const [guardianName, setGuardianName] = useState(athleteProfile?.guardianName || '');
  const [guardianContact, setGuardianContact] = useState(athleteProfile?.guardianContact || '');
  const [privacyMode, setPrivacyMode] = useState<'coaches_academies' | 'private'>(
    athleteProfile?.privacyMode || 'coaches_academies'
  );

  const [saving, setSaving] = useState(false);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (athleteProfile) {
      setFullName(athleteProfile.fullName);
      setAge(athleteProfile.age);
      setArea(athleteProfile.area);
      setPreferredSport(athleteProfile.preferredSport);
      setExperienceLevel(athleteProfile.experienceLevel);
      setSkillLevel(athleteProfile.skillLevel);
      setTrainingGoals(athleteProfile.trainingGoals);
      setMonthlyBudget(athleteProfile.monthlyBudget);
      setPreferredTimings(athleteProfile.preferredTimings);
      setPreviousAchievements(athleteProfile.previousAchievements || '');
      setPhotoUrl(athleteProfile.photoUrl || '');
      setPerformanceVideoUrl(athleteProfile.performanceVideoUrl || '');
      setParentalConsent(athleteProfile.parentalConsent);
      setGuardianName(athleteProfile.guardianName || '');
      setGuardianContact(athleteProfile.guardianContact || '');
      setPrivacyMode(athleteProfile.privacyMode);
    }
  }, [athleteProfile]);

  const isUnder18 = age < 18;
  const completionPct = athleteProfile?.profileCompletion ?? 0;

  const matchedCoaches = useMemo(() => {
    const sport = athleteProfile?.preferredSport || preferredSport;
    const budget = athleteProfile?.monthlyBudget ?? monthlyBudget;
    return coaches
      .filter((c) => c.sport === sport && c.monthlyFee <= Math.max(budget, 2500))
      .slice(0, 3);
  }, [coaches, athleteProfile, preferredSport, monthlyBudget]);

  const nearbyFacilities = useMemo(() => {
    const sport = athleteProfile?.preferredSport || preferredSport;
    return facilities
      .filter((f) => f.sport === sport || f.sport === 'Both')
      .slice(0, 3);
  }, [facilities, athleteProfile, preferredSport]);

  const upcomingOpps = useMemo(() => {
    const sport = athleteProfile?.preferredSport || preferredSport;
    return opportunities.filter((o) => o.sport === sport).slice(0, 3);
  }, [opportunities, athleteProfile, preferredSport]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;

    const payload = {
      fullName: fullName.trim(),
      age: Number.isFinite(age) ? Math.round(age) : 0,
      city: 'Ahmedabad' as const,
      area,
      preferredSport,
      experienceLevel,
      skillLevel,
      trainingGoals: trainingGoals.trim() || 'Build fundamentals and prepare for local trials.',
      monthlyBudget: Number.isFinite(monthlyBudget) ? Math.round(monthlyBudget) : -1,
      preferredTimings,
      previousAchievements: previousAchievements.trim(),
      photoUrl: photoUrl.trim(),
      performanceVideoUrl: performanceVideoUrl.trim(),
      isUnder18,
      parentalConsent: isUnder18 ? parentalConsent : true,
      guardianName: isUnder18 ? guardianName.trim() : '',
      guardianContact: isUnder18 ? guardianContact.trim() : '',
      privacyMode,
    };

    const validationError = validateAthleteProfileInput(payload);
    if (validationError) {
      setSaveError(validationError);
      showToast('error', validationError);
      return;
    }

    setSaving(true);
    setSaveError('');
    setSaveMessage('');
    try {
      await saveAthleteProfile(firebaseUser.uid, payload);
      await refreshUserProfile();
      const visibilityLabel =
        privacyMode === 'coaches_academies'
          ? 'Profile saved and sports card shared with coaches/academies you enquire with.'
          : 'Profile saved and set to Strictly Private (hidden from coach discovery).';
      setSaveMessage(visibilityLabel);
      showToast('success', 'Athlete profile updated.');
    } catch (err) {
      const msg = formatFirebaseAuthError(err).message;
      setSaveError(msg);
      showToast('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleWithdraw = async (appId: string, title: string) => {
    setWithdrawingId(appId);
    try {
      await withdrawApplication(appId);
      showToast('info', `Withdrawn application for "${title}".`);
    } catch (err) {
      showToast('error', formatFirebaseAuthError(err).message);
    } finally {
      setWithdrawingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Completion & Quick Actions Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex-1 max-w-xl">
          <div className="flex items-center justify-between text-xs font-semibold text-[#0B162C]">
            <span>Athlete Profile Completion</span>
            <span className="font-mono-tabular text-[#047857] tabular-nums">{completionPct}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#00E676] transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Complete your Ahmedabad neighbourhood, training goals, and budget for accurate AI matching.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('ai-match')}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-4 h-4 text-[#00E676]" />
          <span>Run AI Matcher</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Athlete Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#0B162C]">Athlete Profile</h2>
            <span className="text-xs text-slate-500">City: Ahmedabad</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age (Years)</label>
              <input
                type="number"
                required
                min={6}
                max={75}
                value={age || ''}
                onChange={(e) => {
                  const parsed = Number.parseInt(e.target.value, 10);
                  setAge(Number.isNaN(parsed) ? 0 : parsed);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred Sport
              </label>
              <select
                value={preferredSport}
                onChange={(e) => setPreferredSport(e.target.value as SportType)}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Monthly Budget (₹)
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                value={monthlyBudget}
                onChange={(e) => {
                  const parsed = Number.parseInt(e.target.value, 10);
                  setMonthlyBudget(Number.isNaN(parsed) ? 0 : parsed);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Experience Level
              </label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {EXPERIENCE_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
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
                {SKILL_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred Timings
              </label>
              <select
                value={preferredTimings}
                onChange={(e) => setPreferredTimings(e.target.value as PreferredTiming)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {TIMING_SLOTS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Training Goals
            </label>
            <textarea
              rows={3}
              required
              minLength={3}
              maxLength={600}
              value={trainingGoals}
              onChange={(e) => setTrainingGoals(e.target.value)}
              placeholder="e.g., Improve 400m sprint pace or qualify for U-17 Ahmedabad district football trials"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Previous Achievements (Optional)
            </label>
            <textarea
              rows={2}
              maxLength={800}
              value={previousAchievements}
              onChange={(e) => setPreviousAchievements(e.target.value)}
              placeholder="School/college tournaments, Khel Mahakumbh participation, personal best times..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Profile Photo URL (Optional)
              </label>
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Performance Video Link (Optional)
              </label>
              <input
                type="url"
                value={performanceVideoUrl}
                onChange={(e) => setPerformanceVideoUrl(e.target.value)}
                placeholder="https://youtube.com/..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Privacy Controls & Under-18 Parental Consent */}
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs font-bold text-[#0B162C]">Privacy & Safeguarding</span>
              <select
                value={privacyMode}
                onChange={(e) =>
                  setPrivacyMode(e.target.value as 'coaches_academies' | 'private')
                }
                aria-label="Profile privacy visibility"
                className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="coaches_academies">Share only when enquiring with Coaches</option>
                <option value="private">Strictly Private (Only Me & Admins)</option>
              </select>
            </div>

            <div className="flex items-start gap-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2">
              {privacyMode === 'coaches_academies' ? (
                <>
                  <Eye className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                  <span>
                    Verified coaches and academies you enquire with can view your sport, locality, skill level, goals, achievements, and video link. Budget and guardian details stay private.
                  </span>
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <span>
                    Strictly private: coaches only see your enquiry message and never receive your full sports profile card.
                  </span>
                </>
              )}
            </div>

            {isUnder18 && (
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Under-18 Athlete Protection: Parental or legal guardian consent is mandatory (name min 2 chars, contact min 5 chars). Guardian details remain strictly private to you and verified administrators.
                  </span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required={isUnder18}
                    minLength={2}
                    maxLength={120}
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="Parent / Guardian Full Name"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    required={isUnder18}
                    minLength={5}
                    maxLength={80}
                    value={guardianContact}
                    onChange={(e) => setGuardianContact(e.target.value)}
                    placeholder="Guardian Phone (+91...) or Email"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={parentalConsent}
                    onChange={(e) => setParentalConsent(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I confirm parental/guardian consent has been granted for this athlete under 18 to create a SportBridge AI profile and apply to Ahmedabad sports opportunities.
                  </span>
                </label>
              </div>
            )}
          </div>

          {saveError && (
            <p role="alert" className="text-xs text-rose-700 font-medium">
              {saveError}
            </p>
          )}
          {saveMessage && (
            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveMessage}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving Profile...' : 'Save Athlete Profile'}
          </button>
        </form>

        {/* Right: Personalized Recommendations, Saved Opportunities & Enquiries */}
        <div className="lg:col-span-5 space-y-6">
          {/* Saved & Applied Opportunities */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B162C]">
                Saved & Applied Opportunities ({applications.length})
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="text-xs font-semibold text-[#047857] hover:underline cursor-pointer"
              >
                Browse More
              </button>
            </div>
            {applications.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No saved or submitted applications yet. Explore Ahmedabad trials and scholarships to apply.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {applications.map((app) => (
                  <div key={app.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#0B162C]">{app.opportunityTitle}</p>
                      <p className="text-xs text-slate-500">
                        {app.sport} · {app.organiser} ·{' '}
                        <span className="font-semibold text-[#047857] capitalize">{app.status}</span>
                      </p>
                    </div>
                    {app.status !== 'withdrawn' && (
                      <button
                        type="button"
                        disabled={withdrawingId === app.id}
                        onClick={() => handleWithdraw(app.id, app.opportunityTitle)}
                        className="text-xs text-rose-700 hover:underline shrink-0 disabled:opacity-50 cursor-pointer"
                      >
                        {withdrawingId === app.id ? 'Withdrawing...' : 'Withdraw'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Enquiries & Coach Replies */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-base font-bold text-[#0B162C]">
              Recent Coaching & Facility Enquiries ({enquiries.length})
            </h3>
            {enquiries.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No enquiries sent yet. Use "Enquire Now" on any coach, academy, or facility card.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {enquiries.map((enq) => (
                  <div key={enq.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#0B162C]">{enq.targetName}</p>
                      <span className="text-xs font-semibold text-[#047857] capitalize">
                        {enq.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{enq.message}</p>
                    {enq.coachReply && (
                      <p className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-md p-2 mt-1">
                        Reply: {enq.coachReply}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Matched Coaches, Facilities & Competitions */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-base font-bold text-[#0B162C]">
              Suggested for {preferredSport} in Ahmedabad
            </h3>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500">Coaches & Academies</p>
              {matchedCoaches.length === 0 ? (
                <p className="text-xs text-slate-500">No coaches indexed for {preferredSport} yet.</p>
              ) : (
                matchedCoaches.map((c) => (
                  <div key={c.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
                    <span className="font-medium text-[#0B162C] truncate pr-2">{c.name}</span>
                    <span className="font-mono-tabular font-semibold text-[#047857] shrink-0">
                      ₹{c.monthlyFee}/mo
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500">Nearby Facilities</p>
              {nearbyFacilities.length === 0 ? (
                <p className="text-xs text-slate-500">No facilities indexed for {preferredSport} yet.</p>
              ) : (
                nearbyFacilities.map((f) => (
                  <div key={f.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
                    <span className="font-medium text-[#0B162C] truncate pr-2">{f.name}</span>
                    <span className="text-slate-500 shrink-0">{f.area}</span>
                  </div>
                ))
              )}
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500">Upcoming Competitions</p>
              {upcomingOpps.length === 0 ? (
                <p className="text-xs text-slate-500">No upcoming events indexed for {preferredSport} yet.</p>
              ) : (
                upcomingOpps.map((o) => (
                  <div key={o.id} className="flex items-center justify-between text-xs py-1.5">
                    <span className="font-medium text-[#0B162C] truncate pr-2">{o.eventName}</span>
                    <span className="font-mono-tabular text-slate-500 shrink-0">{o.eventDate}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
