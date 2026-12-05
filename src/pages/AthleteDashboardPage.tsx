import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  BookmarkCheck,
  Building2,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Edit3,
  Eye,
  EyeOff,
  FlaskConical,
  GraduationCap,
  Lock,
  LogIn,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { DEMO_ATHLETE_PROFILES } from '../data/demoCatalog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  calculateAthleteProfileCompletion,
  getAthleteCompletionBreakdown,
  isDemoRecord,
  saveAthleteProfile,
  upsertApplication,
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
  type AthleteProfile,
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
import {
  runRuleBasedOpportunityMatch,
  type FootballPosition,
} from '../utils/opportunityMatcher';
import { validateAthleteProfileInput } from '../utils/profileHelpers';

interface AthleteDashboardPageProps {
  coaches: CoachOrAcademy[];
  facilities: Facility[];
  opportunities: Opportunity[];
  applications: Application[];
  enquiries: Enquiry[];
  demoAthleteProfiles?: AthleteProfile[];
  initialDemoAthleteId?: string | null;
  standalone?: boolean;
  onNavigate: (route: AppRoute) => void;
}

function inferFootballPositionFromGoals(goals: string, sport: SportType): FootballPosition {
  if (sport !== 'Football') return 'Any Position';
  const g = goals.toLowerCase();
  if (g.includes('goalkeeper') || g.includes('keeper') || g.includes('shot-stopping')) return 'Goalkeeper';
  if (g.includes('striker') || g.includes('finishing') || g.includes('scorer')) return 'Striker / Forward';
  if (g.includes('wing') || g.includes('crossing')) return 'Winger / Wide Attacker';
  if (g.includes('midfield') || g.includes('first-touch') || g.includes('passing') || g.includes('scanning')) {
    return 'Midfielder';
  }
  if (g.includes('defend') || g.includes('fullback') || g.includes('centre-back') || g.includes('tackle')) {
    return 'Defender';
  }
  return 'Any Position';
}

function DataOriginBadge({ isDemo }: { isDemo: boolean }) {
  if (isDemo) {
    return (
      <span
        title="Fictional sample record created for demonstration purposes (read-only)."
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300 bg-amber-100 text-amber-950 text-[11px] font-bold tracking-wide whitespace-nowrap shrink-0"
      >
        <FlaskConical className="w-3 h-3 text-amber-800 shrink-0" />
        <span>DEMO DATA</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-300 bg-emerald-100 text-emerald-950 text-[11px] font-bold tracking-wide whitespace-nowrap shrink-0">
      <ShieldCheck className="w-3 h-3 text-emerald-800 shrink-0" />
      <span>LIVE ACCOUNT</span>
    </span>
  );
}

export function AthleteDashboardPage({
  coaches,
  facilities,
  opportunities,
  applications,
  enquiries,
  demoAthleteProfiles = DEMO_ATHLETE_PROFILES,
  initialDemoAthleteId = null,
  standalone = false,
  onNavigate,
}: AthleteDashboardPageProps) {
  const { firebaseUser, userAccount, athleteProfile, isEmailVerified, isSuspended, refreshUserProfile } = useAuth();
  const { showToast } = useToast();

  const isAuthenticatedAthlete = Boolean(
    firebaseUser &&
      isEmailVerified &&
      !isSuspended &&
      (!userAccount || userAccount.role === 'athlete')
  );

  // Strict separation: authenticated athlete defaults to 'live'; guests/non-athletes view read-only 'demo' profiles
  const [viewMode, setViewMode] = useState<'live' | 'demo'>(() =>
    isAuthenticatedAthlete && !initialDemoAthleteId ? 'live' : 'demo'
  );

  const safeDemoProfiles = useMemo(
    () => (demoAthleteProfiles.length > 0 ? demoAthleteProfiles : DEMO_ATHLETE_PROFILES),
    [demoAthleteProfiles]
  );

  const [selectedDemoId, setSelectedDemoId] = useState<string>(() => {
    if (
      initialDemoAthleteId &&
      safeDemoProfiles.some((a) => (a.id || a.userId) === initialDemoAthleteId)
    ) {
      return initialDemoAthleteId;
    }
    return safeDemoProfiles[0]?.id || safeDemoProfiles[0]?.userId || 'demo_athlete_01';
  });

  useEffect(() => {
    if (
      initialDemoAthleteId &&
      safeDemoProfiles.some((a) => (a.id || a.userId) === initialDemoAthleteId)
    ) {
      setSelectedDemoId(initialDemoAthleteId);
      setViewMode('demo');
    } else if (!standalone && isAuthenticatedAthlete) {
      setViewMode('live');
    } else if (isAuthenticatedAthlete && !initialDemoAthleteId) {
      setViewMode('live');
    }
  }, [initialDemoAthleteId, isAuthenticatedAthlete, safeDemoProfiles, standalone]);

  const effectiveMode: 'live' | 'demo' =
    viewMode === 'live' && isAuthenticatedAthlete ? 'live' : 'demo';

  // Live athlete editable state (strictly isolated from demo data)
  const [editingLiveProfile, setEditingLiveProfile] = useState<boolean>(
    () => effectiveMode === 'live' && !athleteProfile
  );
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
  const [trainingGoals, setTrainingGoals] = useState(athleteProfile?.trainingGoals || '');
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
  const [applyingOppId, setApplyingOppId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [recTab, setRecTab] = useState<'all' | 'coaching' | 'facilities'>('all');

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

  const activeDemoAthlete = useMemo(() => {
    return (
      safeDemoProfiles.find((a) => (a.id || a.userId) === selectedDemoId) ||
      safeDemoProfiles[0]
    );
  }, [safeDemoProfiles, selectedDemoId]);

  // Active profile displayed by the dashboard (live real user OR read-only demo sample)
  const activeProfile: Partial<AthleteProfile> = useMemo(() => {
    if (effectiveMode === 'live') {
      if (athleteProfile) return athleteProfile;
      return {
        userId: firebaseUser?.uid || 'live_unsaved',
        fullName: fullName || userAccount?.displayName || firebaseUser?.displayName || 'Your Athlete Profile',
        age,
        city: 'Ahmedabad',
        area,
        preferredSport,
        experienceLevel,
        skillLevel,
        trainingGoals: trainingGoals || 'Add your training goals to unlock custom matches.',
        monthlyBudget,
        preferredTimings,
        previousAchievements,
        photoUrl,
        performanceVideoUrl,
        isUnder18: age < 18,
        parentalConsent,
        privacyMode,
        profileCompletion: 0,
        isDemo: false,
        dataType: 'LIVE',
      };
    }
    return activeDemoAthlete;
  }, [
    effectiveMode,
    athleteProfile,
    firebaseUser,
    userAccount,
    fullName,
    age,
    area,
    preferredSport,
    experienceLevel,
    skillLevel,
    trainingGoals,
    monthlyBudget,
    preferredTimings,
    previousAchievements,
    photoUrl,
    performanceVideoUrl,
    parentalConsent,
    privacyMode,
    activeDemoAthlete,
  ]);

  const activeSport: SportType = activeProfile.preferredSport || 'Football';
  const activeAge: number = activeProfile.age || 17;
  const activeArea: string = activeProfile.area || 'Navrangpura';
  const activeBudget: number = activeProfile.monthlyBudget ?? 2000;
  const activeExperience: ExperienceLevel = activeProfile.experienceLevel || 'Intermediate';
  const activePosition = inferFootballPositionFromGoals(
    activeProfile.trainingGoals || '',
    activeSport
  );

  // Strict dataset separation for matching:
  // In Live Mode, include verified live listings alongside public demo records if available (never inventing records)
  // In Demo Mode, analyze existing catalog strictly (no live user mutations)
  const matchResults = useMemo(() => {
    return runRuleBasedOpportunityMatch(
      {
        age: activeAge,
        sport: activeSport,
        footballPosition: activePosition,
        location: activeArea,
        monthlyBudget: activeBudget,
        experienceLevel: activeExperience,
        strictNearbyOnly: false,
      },
      {
        coaches,
        facilities,
        opportunities,
      }
    );
  }, [activeAge, activeSport, activePosition, activeArea, activeBudget, activeExperience, coaches, facilities, opportunities]);

  // Sort upcoming competitions chronologically by eventDate
  const upcomingCompetitions = useMemo(() => {
    const matched = [...matchResults.competitionsAndTrials];
    matched.sort((a, b) => a.record.eventDate.localeCompare(b.record.eventDate));
    return matched;
  }, [matchResults.competitionsAndTrials]);

  const scholarshipRecommendations = useMemo(() => {
    return matchResults.scholarshipsAndCamps;
  }, [matchResults.scholarshipsAndCamps]);

  // Saved Academies & Coaches (strictly separate storage namespace per live UID vs demo athlete ID)
  const savedStorageKey =
    effectiveMode === 'live'
      ? `sportbridge_saved_coaches_live_${firebaseUser?.uid || 'anon'}`
      : `sportbridge_saved_coaches_demo_${activeDemoAthlete?.id || activeDemoAthlete?.userId || 'default'}`;

  const defaultDemoSavedIds = useMemo(() => {
    if (effectiveMode !== 'demo') return [] as string[];
    const topIds = [
      ...matchResults.academies.slice(0, 1).map((m) => m.record.id),
      ...matchResults.coaches.slice(0, 2).map((m) => m.record.id),
    ];
    return Array.from(new Set(topIds));
  }, [effectiveMode, matchResults.academies, matchResults.coaches]);

  const [savedCoachIds, setSavedCoachIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(savedStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedCoachIds(parsed.filter((id): id is string => typeof id === 'string'));
          return;
        }
      }
    } catch {
      // Ignore storage read errors
    }
    setSavedCoachIds(defaultDemoSavedIds);
  }, [savedStorageKey, defaultDemoSavedIds]);

  const toggleSaveCoach = (coachId: string, name: string) => {
    setSavedCoachIds((prev) => {
      const exists = prev.includes(coachId);
      const next = exists ? prev.filter((id) => id !== coachId) : [...prev, coachId];
      try {
        window.localStorage.setItem(savedStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      showToast(
        exists ? 'info' : 'success',
        exists
          ? `Removed "${name}" from ${effectiveMode === 'demo' ? 'demo bookmarks' : 'saved list'}.`
          : `Saved "${name}" (${effectiveMode === 'demo' ? 'demo preview bookmark' : 'saved to your list'}).`
      );
      return next;
    });
  };

  const savedCoachesAndAcademies = useMemo(() => {
    return savedCoachIds
      .map((id) => coaches.find((c) => c.id === id))
      .filter((c): c is CoachOrAcademy => Boolean(c));
  }, [savedCoachIds, coaches]);

  // Profile Completion Breakdown & Score
  const completionBreakdown = useMemo(() => {
    // Public demo preview omits private guardianName/guardianContact check visibly and treats sample consent consistently
    return getAthleteCompletionBreakdown(
      activeProfile,
      effectiveMode === 'live'
    );
  }, [activeProfile, effectiveMode]);

  const completionPct = useMemo(() => {
    if (effectiveMode === 'live') {
      return athleteProfile?.profileCompletion ?? calculateAthleteProfileCompletion(activeProfile);
    }
    return (
      activeDemoAthlete.profileCompletion ??
      calculateAthleteProfileCompletion(activeDemoAthlete)
    );
  }, [effectiveMode, athleteProfile, activeProfile, activeDemoAthlete]);

  const isUnder18Form = age < 18;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || effectiveMode !== 'live') return;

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
      isUnder18: isUnder18Form,
      parentalConsent: isUnder18Form ? parentalConsent : true,
      guardianName: isUnder18Form ? guardianName.trim() : '',
      guardianContact: isUnder18Form ? guardianContact.trim() : '',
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
      setSaveMessage(
        privacyMode === 'coaches_academies'
          ? 'Profile saved to Firestore and shared only when enquiring with coaches/academies.'
          : 'Profile saved to Firestore with Strictly Private visibility.'
      );
      showToast('success', 'Athlete profile updated.');
      setEditingLiveProfile(false);
    } catch (err) {
      const msg = formatFirebaseAuthError(err).message;
      setSaveError(msg);
      showToast('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleApplyOpportunity = async (opp: Opportunity, status: 'saved' | 'applied') => {
    if (!firebaseUser || !isAuthenticatedAthlete) {
      showToast('info', 'Please sign in with an athlete account to submit live applications.');
      onNavigate('auth');
      return;
    }
    const existingApp = applications.find((a) => a.opportunityId === opp.id);
    setApplyingOppId(opp.id);
    try {
      await upsertApplication({
        athleteId: firebaseUser.uid,
        athleteName: athleteProfile?.fullName || userAccount?.displayName || firebaseUser.displayName || 'Athlete',
        opportunity: opp,
        status,
        existingApp,
      });
      showToast(
        'success',
        status === 'applied'
          ? `Applied for "${opp.eventName}".`
          : `Saved "${opp.eventName}" to your live applications.`
      );
    } catch (err) {
      showToast('error', formatFirebaseAuthError(err).message);
    } finally {
      setApplyingOppId(null);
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

  const completedChecklistCount = completionBreakdown.filter((i) => i.completed).length;

  const dashboardBody = (
    <div className="space-y-8">
      {/* Mode & Athlete Selector Banner (Strict separation between Real Auth Account vs Fictional Demo Samples) */}
      <section
        aria-label="Dashboard Data Mode and Profile Switcher"
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <DataOriginBadge isDemo={effectiveMode === 'demo'} />
              <span className="text-xs font-semibold text-slate-500">
                {effectiveMode === 'live'
                  ? 'Authenticated Firebase Athlete Account (Private Real User Data)'
                  : 'Fictional Sample Athlete Preview (Read-Only Demo Dataset · No Fake User Accounts)'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {effectiveMode === 'live'
                ? `Signed in as ${firebaseUser?.email}. Your real profile, saved applications, and enquiries stay completely separate from the 15 fictional demo athletes.`
                : 'Exploring how the SportBridge AI Athlete Dashboard works using the 15 fictional Ahmedabad sample athlete profiles. Recommendations analyze the existing 61-record dataset without registering fake users.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isAuthenticatedAthlete ? (
              <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewMode('live')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    effectiveMode === 'live'
                      ? 'bg-[#0B162C] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0B162C]'
                  }`}
                >
                  My Live Account
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('demo')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    effectiveMode === 'demo'
                      ? 'bg-amber-200 text-amber-950 shadow-xs'
                      : 'text-slate-600 hover:text-[#0B162C]'
                  }`}
                >
                  Demo Samples ({safeDemoProfiles.length})
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-[#00E676]" />
                <span>Sign In / Create Athlete Account</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('find-for-me')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00E676] text-[#0B162C] text-xs font-bold rounded-lg hover:bg-[#1ef08a] cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Find Opportunities For Me</span>
            </button>
          </div>
        </div>

        {/* Sample Athlete Selector when in Demo Mode */}
        {effectiveMode === 'demo' && (
          <div className="pt-4 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#0B162C] inline-flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[#047857]" />
                <span>Preview Sample Athlete:</span>
              </span>
              <select
                value={activeDemoAthlete.id || activeDemoAthlete.userId}
                onChange={(e) => setSelectedDemoId(e.target.value)}
                aria-label="Select fictional sample athlete profile"
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-[#F8FAFC] text-[#0B162C] focus:outline-none focus:border-[#0B162C]"
              >
                {safeDemoProfiles.map((ath) => {
                  const id = ath.id || ath.userId;
                  return (
                    <option key={id} value={id}>
                      [DEMO] {ath.fullName} — {ath.preferredSport} · Age {ath.age} · {ath.area} (₹{ath.monthlyBudget.toLocaleString('en-IN')}/mo)
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {safeDemoProfiles.slice(0, 4).map((ath) => {
                const id = ath.id || ath.userId;
                const isSelected = id === (activeDemoAthlete.id || activeDemoAthlete.userId);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedDemoId(id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0B162C] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {ath.fullName.split(' ')[0]} ({ath.preferredSport === 'Football' ? 'FB' : 'ATH'})
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Row 1: Module 1 (Athlete Profile Summary) + Module 6 (Profile Completion Indicator) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 1. Athlete Profile Summary */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#0B162C] text-[#00E676] font-display text-xl font-bold flex items-center justify-center shrink-0">
                  {(activeProfile.fullName || 'A')
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl font-bold text-[#0B162C]">
                      {activeProfile.fullName || 'Athlete Profile'}
                    </h2>
                    <DataOriginBadge isDemo={effectiveMode === 'demo'} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                      {activeSport} · Age {activeAge}
                      {activeAge < 18 ? ' (Youth U-18)' : ''}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {activeArea}, Ahmedabad
                    </span>
                  </p>
                </div>
              </div>

              {effectiveMode === 'live' ? (
                <button
                  type="button"
                  onClick={() => setEditingLiveProfile((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{editingLiveProfile ? 'Close Editor' : 'Edit Profile'}</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-medium">
                  <Lock className="w-3 h-3" />
                  Read-only demo sample
                </span>
              )}
            </div>

            {/* Key Profile Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
                <p className="text-[11px] text-slate-500">Experience</p>
                <p className="mt-0.5 text-sm font-bold text-[#0B162C]">{activeExperience}</p>
              </div>
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
                <p className="text-[11px] text-slate-500">Skill Tier</p>
                <p className="mt-0.5 text-sm font-bold text-[#0B162C]">
                  {activeProfile.skillLevel || 'Developing'}
                </p>
              </div>
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
                <p className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                  <Wallet className="w-3 h-3 text-[#047857]" /> Monthly Budget
                </p>
                <p className="mt-0.5 font-mono-tabular text-sm font-bold text-[#047857] tabular-nums">
                  ₹{activeBudget.toLocaleString('en-IN')}/mo
                </p>
              </div>
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
                <p className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" /> Preferred Batch
                </p>
                <p className="mt-0.5 text-xs font-bold text-[#0B162C] truncate" title={activeProfile.preferredTimings}>
                  {activeProfile.preferredTimings || 'Evening'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Training Goals
                  {activePosition !== 'Any Position' && ` · Inferred Position: ${activePosition}`}
                </p>
                <p className="mt-1 text-slate-800 leading-relaxed">
                  {activeProfile.trainingGoals || 'No training goals entered yet.'}
                </p>
              </div>

              {activeProfile.previousAchievements && (
                <div className="flex items-start gap-2 text-xs text-slate-700 px-1">
                  <Award className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#0B162C]">Highlights:</strong>{' '}
                    {activeProfile.previousAchievements}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span>
              {activeAge < 18
                ? 'U-18 Youth Safeguarding Active (Guardian details kept strictly private).'
                : 'Adult / Senior Category Athlete Profile.'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('ai-match')}
              className="inline-flex items-center gap-1.5 font-semibold text-[#047857] hover:underline cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Run Gemini AI Match</span>
            </button>
          </div>
        </section>

        {/* 6. Profile Completion Indicator */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                  Readiness Status
                </p>
                <h2 className="mt-0.5 font-display text-xl font-bold text-[#0B162C]">
                  Profile Completion Indicator
                </h2>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-[#0B162C] text-white text-center shrink-0">
                <p className="font-mono-tabular text-xl font-bold text-[#00E676] leading-none tabular-nums">
                  {completionPct}%
                </p>
                <p className="text-[10px] text-slate-300 mt-0.5 tabular-nums">
                  {completedChecklistCount}/{completionBreakdown.length} items
                </p>
              </div>
            </div>

            <div>
              <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                <div
                  className="h-full bg-[#00E676] transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-600">
                {completionPct >= 90
                  ? 'Strong athlete profile ready for trial shortlisting and scholarship verification.'
                  : 'Complete your training goals, timings, and achievements to unlock higher-accuracy matches.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {completionBreakdown.map((item) => (
                <div
                  key={item.key}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs border ${
                    item.completed
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  {item.completed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                  )}
                  <span className="truncate font-medium">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          {effectiveMode === 'live' ? (
            <button
              type="button"
              onClick={() => setEditingLiveProfile(true)}
              className="w-full py-2.5 px-4 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
            >
              {athleteProfile ? 'Update My Profile Fields' : 'Complete Your Live Athlete Profile'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => (isAuthenticatedAthlete ? setViewMode('live') : onNavigate('auth'))}
              className="w-full py-2.5 px-4 border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              {isAuthenticatedAthlete
                ? 'Switch to My Live Account Tab'
                : 'Sign In to Save Your Own Real Profile'}
            </button>
          )}
        </section>
      </div>

      {/* Live Athlete Profile Editor (Authenticated Real Users Only - Strictly Separated from Demo Data) */}
      {effectiveMode === 'live' && editingLiveProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border-2 border-[#0B162C] rounded-2xl p-6 space-y-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <span className="text-xs font-bold text-[#047857] uppercase tracking-wider">
                Live Firestore Profile Editor
              </span>
              <h3 className="text-xl font-bold text-[#0B162C]">
                Edit Your Real Athlete Profile
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setEditingLiveProfile(false)}
              className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ahmedabad Neighbourhood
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Skill Level</label>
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Training Goals
              </label>
              <textarea
                rows={2}
                required
                minLength={3}
                maxLength={600}
                value={trainingGoals}
                onChange={(e) => setTrainingGoals(e.target.value)}
                placeholder="e.g., Improve 400m sprint pace or qualify for U-17 district football trials"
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
                placeholder="School/college tournaments, Khel Mahakumbh participation, personal best timings..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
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

            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0B162C]">Privacy Control</span>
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
              <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
                {privacyMode === 'coaches_academies' ? (
                  <Eye className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                )}
                <span>
                  {privacyMode === 'coaches_academies'
                    ? 'Verified coaches you enquire with can view your sport card (budget & guardian info stay private).'
                    : 'Strictly private: coaches never see your sports card.'}
                </span>
              </p>
            </div>
          </div>

          {isUnder18Form && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
              <p className="text-xs text-amber-900 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Under-18 Safeguarding: Guardian name, contact, and parental consent are required and kept strictly private.
                </span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required={isUnder18Form}
                  minLength={2}
                  maxLength={120}
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="Parent / Guardian Full Name"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  required={isUnder18Form}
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
                  I confirm parental/guardian consent has been granted for this under-18 athlete.
                </span>
              </label>
            </div>
          )}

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

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving to Firestore...' : 'Save Live Profile'}
            </button>
          </div>
        </form>
      )}

      {/* Row 2: Module 2 (Recommended Opportunities) + Module 3 (Saved Academies & Coaches) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 2. Recommended Opportunities (Coaching, Academies & Venues matched to active profile) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                Personalised Catalog Matches
              </p>
              <h2 className="font-display text-2xl font-bold text-[#0B162C]">
                Recommended Opportunities ({matchResults.totalMatches})
              </h2>
            </div>

            <div className="inline-flex p-1 rounded-lg bg-slate-100 text-xs font-semibold">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'coaching', label: 'Academies & Coaches' },
                  { id: 'facilities', label: 'Facilities' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRecTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                    recTab === tab.id ? 'bg-white text-[#0B162C] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-600 bg-[#F8FAFC] border border-slate-200 rounded-xl p-3 leading-relaxed">
            {matchResults.summary}
          </p>

          {(recTab === 'all' || recTab === 'coaching') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0B162C] inline-flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#047857]" />
                  <span>
                    Matched Academies &amp; Coaches (
                    {matchResults.academies.length + matchResults.coaches.length})
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('coaching')}
                  className="text-xs font-semibold text-[#047857] hover:underline cursor-pointer"
                >
                  Open Directory
                </button>
              </div>

              {matchResults.academies.length + matchResults.coaches.length === 0 ? (
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-4">
                  {matchResults.emptyNotes.academies || matchResults.emptyNotes.coaches}
                </p>
              ) : (
                <div className="space-y-3">
                  {[...matchResults.academies, ...matchResults.coaches]
                    .sort((a, b) => b.matchPercentage - a.matchPercentage)
                    .slice(0, recTab === 'all' ? 4 : 8)
                    .map(({ record, matchPercentage, reasons }) => {
                      const isSaved = savedCoachIds.includes(record.id);
                      const isDemo = isDemoRecord(record);
                      return (
                        <div
                          key={record.id}
                          className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono-tabular text-xs font-bold text-[#047857] bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md">
                                  {matchPercentage}% Match
                                </span>
                                <DataOriginBadge isDemo={isDemo} />
                                <span className="text-[11px] font-medium text-slate-500 capitalize">
                                  {record.listingType} · {record.area}
                                </span>
                              </div>
                              <h4 className="mt-1.5 text-sm font-bold text-[#0B162C]">
                                {record.name}
                              </h4>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="font-mono-tabular text-xs font-bold text-[#0B162C] tabular-nums">
                                ₹{record.monthlyFee.toLocaleString('en-IN')}/mo
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleSaveCoach(record.id, record.name)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                  isSaved
                                    ? 'bg-[#0B162C] text-white border-[#0B162C]'
                                    : 'bg-white text-[#0B162C] border-slate-300 hover:bg-slate-100'
                                }`}
                              >
                                {isSaved ? (
                                  <>
                                    <BookmarkCheck className="w-3.5 h-3.5 text-[#00E676]" />
                                    <span>Saved</span>
                                  </>
                                ) : (
                                  <>
                                    <Bookmark className="w-3.5 h-3.5" />
                                    <span>Save</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          <ul className="text-xs text-slate-600 space-y-1">
                            {reasons.slice(0, 2).map((reason, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5" />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {(recTab === 'all' || recTab === 'facilities') && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0B162C] inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#047857]" />
                  <span>Matched Sports Facilities ({matchResults.facilities.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('facilities')}
                  className="text-xs font-semibold text-[#047857] hover:underline cursor-pointer"
                >
                  All Venues
                </button>
              </div>

              {matchResults.facilities.length === 0 ? (
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-4">
                  {matchResults.emptyNotes.facilities}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {matchResults.facilities
                    .slice(0, recTab === 'all' ? 2 : 6)
                    .map(({ record, matchPercentage, reasons }) => (
                      <div
                        key={record.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular text-[11px] font-bold text-[#047857]">
                            {matchPercentage}% Match
                          </span>
                          <DataOriginBadge isDemo={isDemoRecord(record)} />
                        </div>
                        <h4 className="text-sm font-bold text-[#0B162C] leading-snug">
                          {record.name}
                        </h4>
                        <p className="text-xs text-slate-600">
                          {record.facilityType} · {record.area}
                        </p>
                        <p className="font-mono-tabular text-xs font-bold text-[#0B162C]">
                          {record.pricingLabel}
                        </p>
                        <p className="text-[11px] text-slate-600 leading-snug">{reasons[2] || reasons[0]}</p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* 3. Saved Academies and Coaches */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                Shortlist &amp; Bookmarks
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B162C]">
                Saved Academies &amp; Coaches ({savedCoachesAndAcademies.length})
              </h2>
            </div>
            <BookmarkCheck className="w-5 h-5 text-[#047857] shrink-0" />
          </div>

          <p className="text-xs text-slate-500">
            {effectiveMode === 'demo'
              ? 'Demo preview bookmarks stored locally in your browser for this sample profile (read-only demonstration data).'
              : 'Your private bookmarked academies & coaches in Ahmedabad.'}
          </p>

          {savedCoachesAndAcademies.length === 0 ? (
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
              <p className="text-xs font-medium text-slate-700">
                No academies or coaches saved yet.
              </p>
              <p className="text-[11px] text-slate-500">
                Click &ldquo;Save&rdquo; on any recommended coach or academy card to shortlist them here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {savedCoachesAndAcademies.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <DataOriginBadge isDemo={isDemoRecord(item)} />
                      <span className="text-[11px] font-medium text-slate-500 capitalize">
                        {item.sport} {item.listingType}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#0B162C] truncate">{item.name}</p>
                    <p className="text-xs text-slate-600">
                      {item.area} ·{' '}
                      <span className="font-mono-tabular font-semibold text-[#047857]">
                        ₹{item.monthlyFee.toLocaleString('en-IN')}/mo
                      </span>{' '}
                      · {item.timings[0] || ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSaveCoach(item.id, item.name)}
                    aria-label={`Remove ${item.name} from saved list`}
                    className="px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 rounded-md border border-rose-200 shrink-0 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => onNavigate('coaching')}
              className="font-semibold text-[#047857] hover:underline cursor-pointer"
            >
              Explore All 23 Coaches &amp; Academies →
            </button>
          </div>
        </section>
      </div>

      {/* Row 3: Module 4 (Upcoming Competitions) + Module 5 (Scholarship Recommendations) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 4. Upcoming Competitions & Selection Trials */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                Calendar &amp; Selection Trials
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B162C]">
                Upcoming Competitions ({upcomingCompetitions.length})
              </h2>
            </div>
            <Trophy className="w-5 h-5 text-[#047857] shrink-0" />
          </div>

          {upcomingCompetitions.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
              <p>{matchResults.emptyNotes.competitionsAndTrials}</p>
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="font-semibold text-[#047857] hover:underline cursor-pointer"
              >
                Browse All Competitions &amp; Trials →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingCompetitions.map(({ record, matchPercentage, reasons }) => {
                const existingApp =
                  effectiveMode === 'live'
                    ? applications.find((a) => a.opportunityId === record.id)
                    : undefined;
                return (
                  <div
                    key={record.id}
                    className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular text-[11px] font-bold text-[#047857] bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md">
                          {matchPercentage}% Fit
                        </span>
                        <DataOriginBadge isDemo={isDemoRecord(record)} />
                        <span className="text-[11px] font-semibold text-slate-600">
                          {record.category}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-xs font-bold text-[#047857]">
                        {record.fees}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#0B162C]">{record.eventName}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600">
                      <p className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                        <span>Event: {record.eventDate}</span>
                      </p>
                      <p className="tabular-nums">
                        Deadline: <strong>{record.registrationDeadline}</strong>
                      </p>
                      <p className="sm:col-span-2 truncate">
                        Venue: {record.venue} ({record.area})
                      </p>
                    </div>

                    <p className="text-[11px] text-slate-600">
                      <CheckCircle2 className="w-3 h-3 text-[#047857] inline mr-1" />
                      {reasons[0]} · {reasons[1]}
                    </p>

                    <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      {effectiveMode === 'live' ? (
                        existingApp ? (
                          <span className="text-xs font-bold text-[#047857] capitalize">
                            Status: {existingApp.status}
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={applyingOppId === record.id}
                              onClick={() => handleApplyOpportunity(record, 'applied')}
                              className="px-3 py-1.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer disabled:opacity-50"
                            >
                              {applyingOppId === record.id ? 'Submitting...' : 'Apply Now'}
                            </button>
                            <button
                              type="button"
                              disabled={applyingOppId === record.id}
                              onClick={() => handleApplyOpportunity(record, 'saved')}
                              className="px-3 py-1.5 border border-slate-300 bg-white text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-100 cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => onNavigate('opportunities')}
                          className="text-xs font-semibold text-[#0B162C] hover:text-[#047857] cursor-pointer"
                        >
                          Inspect in Opportunities Directory →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 5. Scholarship & Training Camp Recommendations */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                Fee Waivers &amp; Merit Aid
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B162C]">
                Scholarship Recommendations ({scholarshipRecommendations.length})
              </h2>
            </div>
            <GraduationCap className="w-5 h-5 text-[#047857] shrink-0" />
          </div>

          {scholarshipRecommendations.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
              <p>{matchResults.emptyNotes.scholarshipsAndCamps}</p>
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="font-semibold text-[#047857] hover:underline cursor-pointer"
              >
                Explore All 5 Scholarships &amp; Training Camps →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {scholarshipRecommendations.map(({ record, matchPercentage, reasons }) => {
                const existingApp =
                  effectiveMode === 'live'
                    ? applications.find((a) => a.opportunityId === record.id)
                    : undefined;
                return (
                  <div
                    key={record.id}
                    className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular text-[11px] font-bold text-[#047857] bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md">
                          {matchPercentage}% Match
                        </span>
                        <DataOriginBadge isDemo={isDemoRecord(record)} />
                        <span className="text-[11px] font-semibold text-slate-600">
                          {record.category}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-xs font-bold text-[#047857]">
                        {record.fees}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#0B162C]">{record.eventName}</h3>
                    <p className="text-xs text-slate-600">
                      Organiser: <strong className="text-[#0B162C]">{record.organiser}</strong> ·{' '}
                      {record.area}
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      <span className="font-semibold text-[#0B162C]">Eligibility:</span>{' '}
                      {record.eligibility}
                    </p>
                    <ul className="text-[11px] text-slate-600 space-y-1">
                      {reasons.slice(0, 2).map((reason, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] shrink-0 mt-0.5" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 tabular-nums">
                        Deadline: <strong className="text-[#0B162C]">{record.registrationDeadline}</strong>
                      </span>
                      {effectiveMode === 'live' ? (
                        existingApp ? (
                          <span className="font-bold text-[#047857] capitalize">
                            Status: {existingApp.status}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={applyingOppId === record.id}
                            onClick={() => handleApplyOpportunity(record, 'applied')}
                            className="px-3 py-1.5 bg-[#047857] text-white text-xs font-semibold rounded-lg hover:bg-[#065f46] cursor-pointer disabled:opacity-50"
                          >
                            {applyingOppId === record.id ? 'Applying...' : 'Apply for Aid'}
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => onNavigate('opportunities')}
                          className="font-semibold text-[#047857] hover:underline cursor-pointer"
                        >
                          View Application Rules →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Live Account Only Section: Real Firestore Applications & Enquiries */}
      {effectiveMode === 'live' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B162C]">
                My Live Opportunity Applications ({applications.length})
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
              <p className="text-xs text-slate-500">
                No real applications submitted yet. Apply to verified opportunities above or from the Opportunities page.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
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

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h3 className="text-base font-bold text-[#0B162C]">
              My Live Coaching &amp; Facility Enquiries ({enquiries.length})
            </h3>
            {enquiries.length === 0 ? (
              <p className="text-xs text-slate-500">
                No enquiries sent yet. Use &ldquo;Enquire Now&rdquo; on any coach, academy, or facility card.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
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
        </section>
      )}
    </div>
  );

  if (!standalone) {
    return dashboardBody;
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-8 sm:py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="bg-[#0B162C] text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold text-[#00E676] uppercase tracking-wider">
                SportBridge AI · Athlete Development Hub
              </p>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-semibold text-slate-200">
                {effectiveMode === 'live' ? 'Live Firebase Workspace' : '15 Fictional Sample Profiles'}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              Athlete Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Track your athlete profile completion, review tailored coaching and venue matches, manage saved academies, and stay ready for Ahmedabad competitions and scholarships.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('demo-data')}
              className="px-4 py-2.5 border border-white/25 text-white text-xs font-semibold rounded-lg hover:bg-white/10 cursor-pointer whitespace-nowrap"
            >
              Explore All 61 Demo Records
            </button>
            <button
              type="button"
              onClick={() => onNavigate('athletes')}
              className="px-4 py-2.5 bg-white text-[#0B162C] text-xs font-bold rounded-lg hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              Sample Athlete Directory
            </button>
          </div>
        </div>

        {dashboardBody}
      </div>
    </main>
  );
}
