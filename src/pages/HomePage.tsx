import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  Building2,
  CheckCircle2,
  Compass,
  Database,
  FlaskConical,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { ListingMedia } from '../components/ListingMedia';
import { SportsOpportunityAnalyticsSection } from '../components/SportsOpportunityAnalyticsSection';
import { VerificationBadge } from '../components/VerificationBadge';
import {
  ATHLETICS_SPRINT_IMAGE,
  DEMO_ATHLETE_PROFILES,
  DEMO_COACHES_AND_ACADEMIES,
  DEMO_FACILITIES,
  DEMO_OPPORTUNITIES,
  FOOTBALL_COACHING_IMAGE,
  HERO_IMAGE,
} from '../data/demoCatalog';
import { matchesOpportunityGroup, type OpportunityGroupFilter } from './OpportunitiesPage';
import type {
  AppRoute,
  AthleteProfile,
  CoachOrAcademy,
  Facility,
  Opportunity,
} from '../types/sportbridge';
import { resolveAssetUrl } from '../utils/assetUrl';

export interface DirectoryPresetOptions {
  sport?: 'All' | 'Football' | 'Athletics';
  category?: string;
  oppGroup?: OpportunityGroupFilter;
}

interface HomePageProps {
  coaches: CoachOrAcademy[];
  facilities: Facility[];
  opportunities: Opportunity[];
  athleteProfiles: AthleteProfile[];
  demoCoaches?: CoachOrAcademy[];
  demoFacilities?: Facility[];
  demoOpportunities?: Opportunity[];
  demoAthleteProfiles?: AthleteProfile[];
  loadingCatalog: boolean;
  catalogError: string;
  samplePreviewMode: boolean;
  onEnableSamplePreview?: () => void;
  onRetryCatalog: () => void;
  onNavigate: (route: AppRoute) => void;
  onSelectSportQuickFilter: (route: AppRoute, sport: 'Football' | 'Athletics') => void;
  onOpenDirectoryPreset?: (route: AppRoute, options?: DirectoryPresetOptions) => void;
}

const HOW_IT_WORKS = [
  {
    step: '01.',
    title: 'Create Your Athlete Profile',
    description:
      'Set your Ahmedabad neighbourhood, sport (Football or Athletics), age, experience level, monthly budget, and training timings.',
    icon: UserPlus,
    actionLabel: 'Create Profile',
    route: 'auth' as AppRoute,
  },
  {
    step: '02.',
    title: 'Discover Coaching and Facilities',
    description:
      'Compare affordable coaches, academies, football grounds, turfs, running tracks, and training centres across Ahmedabad.',
    icon: Compass,
    actionLabel: 'Browse Coaching',
    route: 'coaching' as AppRoute,
  },
  {
    step: '03.',
    title: 'Find Competitions, Trials & Scholarships',
    description:
      'Explore upcoming tournaments, selection trials, training camps, and scholarships with verified dates and entry requirements.',
    icon: Trophy,
    actionLabel: 'Explore Opportunities',
    route: 'opportunities' as AppRoute,
  },
  {
    step: '04.',
    title: 'Get Personalised Recommendations',
    description:
      'Match your goals, budget, location, and timings against real platform database records with transparent AI reasoning.',
    icon: Sparkles,
    actionLabel: 'Open AI Matcher',
    route: 'ai-match' as AppRoute,
  },
];

function EmptyDatabaseCard({
  title,
  description,
  ctaLabel,
  onCta,
  samplePreviewMode,
  onEnableSamplePreview,
}: {
  title: string;
  description: string;
  ctaLabel: string;
  onCta: () => void;
  samplePreviewMode: boolean;
  onEnableSamplePreview?: () => void;
}) {
  return (
    <div className="mt-8 bg-white border border-slate-200 rounded-xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div className="space-y-2 max-w-2xl">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#047857] uppercase tracking-wider">
          <Database className="w-4 h-4" />
          <span>Live Database Connected · Awaiting Real Listings</span>
        </div>
        <h3 className="text-lg font-bold text-[#0B162C]">{title}</h3>
        <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onCta}
          className="px-4 py-2.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
        >
          {ctaLabel}
        </button>
        {!samplePreviewMode && onEnableSamplePreview && (
          <button
            type="button"
            onClick={onEnableSamplePreview}
            className="px-4 py-2.5 border border-slate-300 bg-white text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Open Demo Data Management
          </button>
        )}
      </div>
    </div>
  );
}

export function HomePage({
  coaches,
  facilities,
  opportunities,
  athleteProfiles,
  demoCoaches = DEMO_COACHES_AND_ACADEMIES,
  demoFacilities = DEMO_FACILITIES,
  demoOpportunities = DEMO_OPPORTUNITIES,
  demoAthleteProfiles = DEMO_ATHLETE_PROFILES,
  loadingCatalog,
  catalogError,
  samplePreviewMode,
  onEnableSamplePreview,
  onRetryCatalog,
  onNavigate,
  onSelectSportQuickFilter,
  onOpenDirectoryPreset,
}: HomePageProps) {
  const featuredCoaches = coaches.slice(0, 3);
  const nearbyFacilities = facilities.slice(0, 3);
  const upcomingOpportunities = opportunities.slice(0, 3);
  const featuredAthletes = athleteProfiles.slice(0, 3);

  const footballAcademiesCount = coaches.filter(
    (c) => c.sport === 'Football' && c.listingType === 'academy'
  ).length;
  const footballCoachesCount = coaches.filter(
    (c) => c.sport === 'Football' && c.listingType === 'coach'
  ).length;
  const footballFacilitiesCount = facilities.filter((f) => f.sport === 'Football').length;
  const athleticsCoachesCount = coaches.filter(
    (c) => c.sport === 'Athletics' && c.listingType === 'coach'
  ).length;
  const athleticsFacilitiesCount = facilities.filter((f) => f.sport === 'Athletics').length;
  const competitionsTrialsCount = opportunities.filter((o) =>
    matchesOpportunityGroup(o, 'competitions_trials')
  ).length;
  const scholarshipsCampsCount = opportunities.filter((o) =>
    matchesOpportunityGroup(o, 'scholarships_camps')
  ).length;
  const athleteProfilesCount = athleteProfiles.length;
  const totalDisplayedRecords = coaches.length + facilities.length + opportunities.length + athleteProfilesCount;
  const totalDemoStatCount =
    demoCoaches.length +
    demoFacilities.length +
    demoOpportunities.length +
    demoAthleteProfiles.length;
  const demoAthleteStatCount = demoAthleteProfiles.length;

  const eightCategoryCards = [
    {
      title: 'Football Academies',
      count: footballAcademiesCount,
      subtitle: 'Grassroots & AIFF-pathway academy centres',
      icon: Building2,
      onClick: () =>
        onOpenDirectoryPreset
          ? onOpenDirectoryPreset('coaching', { sport: 'Football', category: 'type:academy' })
          : onSelectSportQuickFilter('coaching', 'Football'),
    },
    {
      title: 'Football Coaches',
      count: footballCoachesCount,
      subtitle: 'Independent technical, tactical & GK specialists',
      icon: Users,
      onClick: () =>
        onOpenDirectoryPreset
          ? onOpenDirectoryPreset('coaching', { sport: 'Football', category: 'type:coach' })
          : onSelectSportQuickFilter('coaching', 'Football'),
    },
    {
      title: 'Football Facilities',
      count: footballFacilitiesCount,
      subtitle: 'FIFA-turf grounds & floodlit 11v11 arenas',
      icon: MapPin,
      onClick: () =>
        onOpenDirectoryPreset
          ? onOpenDirectoryPreset('facilities', { sport: 'Football' })
          : onNavigate('facilities'),
    },
    {
      title: 'Athletics Coaches',
      count: athleticsCoachesCount,
      subtitle: 'Sprint mechanics, distance & field coaches',
      icon: Users,
      onClick: () =>
        onOpenDirectoryPreset
          ? onOpenDirectoryPreset('coaching', { sport: 'Athletics', category: 'type:coach' })
          : onSelectSportQuickFilter('coaching', 'Athletics'),
    },
    {
      title: 'Athletics Facilities',
      count: athleticsFacilitiesCount,
      subtitle: '400m synthetic tracks & municipal stadiums',
      icon: MapPin,
      onClick: () =>
        onOpenDirectoryPreset
          ? onOpenDirectoryPreset('facilities', { sport: 'Athletics' })
          : onNavigate('facilities'),
    },
    {
      title: 'Competitions & Trials',
      count: competitionsTrialsCount,
      subtitle: 'District trials, open meets & league tournaments',
      icon: Trophy,
      onClick: () =>
        onOpenDirectoryPreset
          ? onOpenDirectoryPreset('opportunities', { sport: 'All', oppGroup: 'competitions_trials' })
          : onNavigate('opportunities'),
    },
    {
      title: 'Scholarships & Training Camps',
      count: scholarshipsCampsCount,
      subtitle: 'Fee waivers, high-performance camps & talent ID',
      icon: Award,
      onClick: () =>
        onOpenDirectoryPreset
          ? onOpenDirectoryPreset('opportunities', { sport: 'All', oppGroup: 'scholarships_camps' })
          : onNavigate('opportunities'),
    },
    {
      title: 'Athlete Profiles',
      count: athleteProfilesCount,
      subtitle: 'Fictional Ahmedabad athlete talent profiles',
      icon: UserCheck,
      onClick: () => onNavigate('athletes'),
    },
  ];

  return (
    <main>
      {/* 1. Hero Section */}
      <section className="bg-[#0B162C] text-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wider text-[#00E676] uppercase">
                Ahmedabad Launch · Football & Athletics
              </p>
              <h1 className="mt-3 font-display text-4xl sm:text-5xl lg:text-[56px] font-bold leading-[1.05] text-balance text-white">
                Your Sports Journey Deserves an Opportunity.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Discover affordable coaching, training facilities and sports opportunities in
                Ahmedabad. Take the next step in your athletic journey with SportBridge AI.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('find-for-me')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#00E676] text-[#0B162C] text-sm font-bold hover:bg-[#1ef08a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Find Opportunities For Me</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('opportunities')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/10 border border-white/20 text-white text-sm font-semibold hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Browse Opportunities</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="inline-flex items-center justify-center px-5 py-3 rounded-lg border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Join SportBridge
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-white/10">
                <img
                  src={resolveAssetUrl(HERO_IMAGE)}
                  alt="Football players and track sprinters training at an Ahmedabad stadium"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B162C]/80 via-[#0B162C]/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-4 text-xs text-slate-200">
                  <span>Ahmedabad Grassroots Sports Network</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('ai-match')}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#00E676] hover:underline cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Launch AI Matcher</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Summary Metrics Strip */}
          <div className="mt-10 pt-8 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-white tabular-nums">
                {loadingCatalog ? '—' : coaches.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Coaches &amp; Academies {samplePreviewMode ? '(Demo Mode)' : 'in Database'}
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-white tabular-nums">
                {loadingCatalog ? '—' : facilities.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Ahmedabad Grounds &amp; Tracks
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-white tabular-nums">
                {loadingCatalog ? '—' : opportunities.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Trials, Camps &amp; Scholarships
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-white tabular-nums">
                {loadingCatalog ? '—' : athleteProfilesCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Sample Athlete Profiles
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-[#00E676] tabular-nums">
                ₹0
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Athlete Access Fee (Always Free)
              </p>
            </div>
          </div>
        </div>
      </section>

      {catalogError && (
        <div className="bg-rose-50 border-b border-rose-200">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-900">
            <span className="inline-flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
              <span>{catalogError}</span>
            </span>
            <button
              type="button"
              onClick={onRetryCatalog}
              className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-rose-300 rounded-md font-semibold hover:bg-rose-100 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      )}

      {/* 1A. HOW IT WORKS */}
      <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                How It Works
              </p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
                Three Simple Steps from Discovery to Growth
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md">
              Designed to help Football and Athletics talent in Ahmedabad navigate coaching, grounds, and trials clearly.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01.',
                title: 'Discover Opportunities',
                description:
                  'Explore Ahmedabad football academies, individual athletics and football coaches, synthetic tracks, floodlit grounds, selection trials, training camps, and scholarships in one place.',
                actionLabel: 'Browse Opportunities',
                route: 'opportunities' as AppRoute,
                icon: Compass,
              },
              {
                step: '02.',
                title: 'Find Your Match',
                description:
                  'Enter your age, sport, preferred locality, experience level, and monthly budget to receive rule-based opportunity matches and AI-assisted guidance grounded in platform records.',
                actionLabel: 'Find Opportunities For Me',
                route: 'find-for-me' as AppRoute,
                icon: Sparkles,
              },
              {
                step: '03.',
                title: 'Connect and Grow',
                description:
                  'Save target academies and coaches, track upcoming competitions in your Athlete Dashboard, or register your coaching programme for administrator verification.',
                actionLabel: 'Open Athlete Dashboard',
                route: 'athlete-dashboard' as AppRoute,
                icon: Trophy,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#0B162C] text-[#00E676]">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="font-mono-tabular text-xs font-bold text-slate-400">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-xl font-bold text-[#0B162C]">{item.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#0B162C] cursor-pointer w-fit"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 1B. PLATFORM STATISTICS (Demo Statistics) */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#047857] uppercase tracking-wider">
                <span>Platform Statistics</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-amber-800">Demo Statistics Only</span>
              </div>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
                Sample Demonstration Dataset Snapshot
              </h2>
              <p className="mt-2 text-sm text-slate-600 max-w-2xl">
                Demo Statistics notice: the figures below summarise SportBridge AI&apos;s fictional demonstration dataset for pre-launch exploration and are not claimed as live registered user counts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('demo-data')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer whitespace-nowrap"
              >
                <FlaskConical className="w-3.5 h-3.5 text-[#00E676]" />
                <span>Explore Demo Data ({totalDemoStatCount})</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-slate-300 bg-white text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <BarChart3 className="w-3.5 h-3.5 text-[#047857]" />
                <span>View Analytics</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                value: totalDemoStatCount,
                label: 'Demo Records',
                meta: 'Demo Statistics · Complete fictional Ahmedabad catalogue',
                route: 'demo-data' as AppRoute,
                icon: Database,
              },
              {
                value: 2,
                label: 'Sports Categories',
                meta: 'Demo Statistics · Football & Athletics disciplines',
                route: 'coaching' as AppRoute,
                icon: Trophy,
              },
              {
                value: 8,
                label: 'Opportunity Categories',
                meta: 'Demo Statistics · Academies, coaches, grounds, trials, camps & more',
                route: 'demo-data' as AppRoute,
                icon: Building2,
              },
              {
                value: demoAthleteStatCount,
                label: 'Athlete Profiles',
                meta: 'Demo Statistics · Fictional Football & Athletics sample athletes',
                route: 'athletes' as AppRoute,
                icon: Users,
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => onNavigate(stat.route)}
                  className="text-left bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#0B162C] rounded-xl p-6 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-3 w-full">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0B162C] text-[#00E676]">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-semibold text-amber-800 uppercase tracking-wide">
                      Demo Metric
                    </span>
                  </div>
                  <div>
                    <p className="font-mono-tabular text-4xl font-bold text-[#0B162C] tabular-nums">
                      {stat.value}
                    </p>
                    <h3 className="mt-1.5 text-base font-bold text-[#0B162C]">{stat.label}</h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{stat.meta}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 1C. ABOUT SPORTBRIDGE AI */}
      <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                About SportBridge AI
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B162C] text-balance">
                Closing the Information Gap in Grassroots Sports
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Across Ahmedabad, promising youth Football and Athletics players frequently miss selection trials, scholarship deadlines, or affordable local training simply because credible information is fragmented across word-of-mouth groups and disconnected noticeboards.
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                SportBridge AI brings structured coaching, facility, competition, and scholarship discovery into one transparent platform that stays free for athletes and strictly separates sample demonstration records from administrator-verified listings.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('find-for-me')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
                >
                  <span>Try Smart Matching</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="px-4 py-2.5 border border-slate-300 bg-white text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Read Our Full Story
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#0B162C] text-[#00E676]">
                  <MapPin className="w-5 h-5" />
                </span>
                <h3 className="text-base font-bold text-[#0B162C]">
                  The Accessibility Problem
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Local athletes lack reliable comparisons of monthly coaching fees, track availability, age eligibility, and safe nearby venues across neighbourhoods.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#0B162C] text-[#00E676]">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <h3 className="text-base font-bold text-[#0B162C]">
                  Platform Purpose
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Give Football and Athletics players one free, structured gateway to academies, coaches, grounds, trials, camps, and scholarships with verified moderation.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#0B162C] text-[#00E676]">
                  <Sparkles className="w-5 h-5" />
                </span>
                <h3 className="text-base font-bold text-[#0B162C]">
                  AI-Assisted Discovery
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Transparent matching rules and the Gemini-powered SportBridge Assistant search actual platform records by age, sport, budget, and locality—never inventing fees or contacts.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Sports Categories (Exclusively Football & Athletics) */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                Initial Launch Disciplines
              </p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
                Focused on Football & Athletics in Ahmedabad
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md">
              Deep local coverage across two core Olympic and grassroots sports before expanding to additional disciplines across Gujarat.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="group border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col">
              <ListingMedia
                src={FOOTBALL_COACHING_IMAGE}
                alt="Football coaching session in Ahmedabad"
                sport="Football"
                title="Football in Ahmedabad"
                className="h-60 w-full"
              />
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-bold text-[#0B162C]">Football</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Grassroots academies, AIFF-licensed coaches, evening floodlit turfs, 11-a-side grounds, and district youth selection trials across Navrangpura, Bopal, SG Highway, and Satellite.
                  </p>
                </div>
                <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold">
                  <button
                    type="button"
                    onClick={() => onSelectSportQuickFilter('coaching', 'Football')}
                    className="text-[#0B162C] hover:text-[#047857] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Browse Football Coaching</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSportQuickFilter('opportunities', 'Football')}
                    className="text-slate-600 hover:text-[#0B162C] cursor-pointer"
                  >
                    View Football Trials
                  </button>
                </div>
              </div>
            </div>

            <div className="group border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col">
              <ListingMedia
                src={ATHLETICS_SPRINT_IMAGE}
                alt="Athletics sprint training on synthetic track"
                sport="Athletics"
                title="Athletics in Ahmedabad"
                className="h-60 w-full"
              />
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-bold text-[#0B162C]">Athletics</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Sprint mechanics, middle-distance endurance, long jump coaching, 400m synthetic tracks, and open track & field competitions across Sabarmati, Chandkheda, Maninagar, and Navrangpura.
                  </p>
                </div>
                <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold">
                  <button
                    type="button"
                    onClick={() => onSelectSportQuickFilter('coaching', 'Athletics')}
                    className="text-[#0B162C] hover:text-[#047857] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Browse Athletics Coaching</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSportQuickFilter('opportunities', 'Athletics')}
                    className="text-slate-600 hover:text-[#0B162C] cursor-pointer"
                  >
                    View Track Meets
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 8-Category Demo Explorer */}
          <div className="mt-12 pt-10 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                    Explore All 8 Categories
                  </p>
                  {samplePreviewMode && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300 bg-amber-100 text-amber-950 text-[11px] font-bold">
                      <FlaskConical className="w-3 h-3 text-amber-800" />
                      <span>DEMO · {totalDisplayedRecords} RECORDS</span>
                    </span>
                  )}
                </div>
                <h3 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0B162C]">
                  Browse Every Football &amp; Athletics Category
                </h3>
              </div>
              <p className="text-xs text-slate-500 max-w-md">
                Click any category card below to inspect all sample records in read-only Public Demo Mode alongside any verified listings.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {eightCategoryCards.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.title}
                    type="button"
                    onClick={cat.onClick}
                    className="text-left bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#0B162C] rounded-xl p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0B162C] text-[#00E676]">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="flex items-center gap-1.5">
                          {samplePreviewMode && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-amber-300 bg-amber-100 text-amber-950 text-[10px] font-bold">
                              DEMO
                            </span>
                          )}
                          <span className="font-mono-tabular text-xl font-bold text-[#0B162C] tabular-nums">
                            {cat.count}
                          </span>
                        </div>
                      </div>
                      <h4 className="mt-3 text-base font-bold text-[#0B162C]">{cat.title}</h4>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">{cat.subtitle}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                      <span>Explore Category</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* A. Athlete Workflow in 4 Steps */}
      <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
              Athlete Workflow
            </p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
              Your End-to-End Platform Journey
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Four structured steps designed to take Ahmedabad Football and Athletics talent from discovery to competition.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#0B162C] text-[#00E676]">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="font-mono-tabular text-xs font-bold text-slate-400">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-[#0B162C]">{item.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:text-[#0B162C] cursor-pointer"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* B. Featured Coaching */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                Coaches & Academies
              </p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
                Featured Coaching
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('coaching')}
              className="text-sm font-semibold text-[#0B162C] hover:text-[#047857] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>Explore All Coaches</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loadingCatalog ? (
            <div className="mt-8 flex items-center gap-2 text-sm text-slate-600 py-8">
              <Loader2 className="w-4 h-4 animate-spin text-[#047857]" />
              <span>Loading coaches and academies from database...</span>
            </div>
          ) : featuredCoaches.length === 0 ? (
            <EmptyDatabaseCard
              title="No coaches or academies have been published yet"
              description="SportBridge AI never displays fabricated coaching profiles. Coaches and academies in Ahmedabad can register now—an Administrator reviews and verifies listings before awarding the Admin Verified badge."
              ctaLabel="Register Coach / Academy"
              onCta={() => onNavigate('register-partner')}
              samplePreviewMode={samplePreviewMode}
              onEnableSamplePreview={onEnableSamplePreview}
            />
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredCoaches.map((coach) => (
                <div
                  key={coach.id}
                  className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col"
                >
                  <ListingMedia
                    src={coach.photoUrl}
                    alt={coach.name}
                    sport={coach.sport}
                    title={coach.name}
                    className="h-44 w-full"
                  />
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">
                          {coach.sport} · {coach.listingType === 'academy' ? 'Academy' : 'Coach'}
                        </span>
                        <VerificationBadge
                          status={coach.verificationStatus}
                          isSampleDemo={coach.isSampleDemo}
                          isDemo={coach.isDemo}
                          dataType={coach.dataType}
                          compact
                        />
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-[#0B162C]">{coach.name}</h3>
                      <p className="mt-1 text-xs text-slate-600 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{coach.area}, Ahmedabad</span>
                      </p>
                      <p className="mt-2 text-sm text-slate-600 line-clamp-2">{coach.description}</p>
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
                      <span className="font-mono-tabular font-bold text-[#0B162C] tabular-nums">
                        ₹{coach.monthlyFee.toLocaleString('en-IN')}/mo
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('coaching')}
                        className="text-xs font-semibold text-[#0B162C] hover:text-[#047857] cursor-pointer"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* C. Featured Facilities */}
      <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                Football Grounds, Training Centres & Running Tracks
              </p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
                Featured Facilities
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('facilities')}
              className="text-sm font-semibold text-[#0B162C] hover:text-[#047857] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>View All Facilities</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loadingCatalog ? (
            <div className="mt-8 flex items-center gap-2 text-sm text-slate-600 py-8">
              <Loader2 className="w-4 h-4 animate-spin text-[#047857]" />
              <span>Loading sports facilities from database...</span>
            </div>
          ) : nearbyFacilities.length === 0 ? (
            <EmptyDatabaseCard
              title="No Ahmedabad grounds or tracks listed in the database yet"
              description="Once facility owners register football grounds, floodlit turfs, running tracks, or athletics training centres, they appear here with clear Admin Verification status."
              ctaLabel="List a Sports Facility"
              onCta={() => onNavigate('auth')}
              samplePreviewMode={samplePreviewMode}
              onEnableSamplePreview={onEnableSamplePreview}
            />
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {nearbyFacilities.map((fac) => (
                <div
                  key={fac.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <ListingMedia
                    src={fac.photoUrl}
                    alt={fac.name}
                    sport={fac.sport}
                    title={fac.name}
                    className="h-44 w-full"
                  />
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500">
                          {fac.facilityType} · {fac.area}
                        </span>
                        <VerificationBadge
                          status={fac.verificationStatus}
                          isSampleDemo={fac.isSampleDemo}
                          isDemo={fac.isDemo}
                          dataType={fac.dataType}
                          compact
                        />
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-[#0B162C]">{fac.name}</h3>
                      <p className="mt-2 text-xs text-slate-600">{fac.timings}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {fac.amenities.slice(0, 3).join(' · ')}
                      </p>
                    </div>
                    <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
                      <span className="font-mono-tabular font-semibold text-[#0B162C] text-xs">
                        {fac.pricingLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('facilities')}
                        className="text-xs font-semibold text-[#0B162C] hover:text-[#047857] cursor-pointer"
                      >
                        Inspect Venue
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* D. Upcoming Opportunities */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                Competitions, Trials, Camps & Scholarships
              </p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
                Upcoming Opportunities
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="text-sm font-semibold text-[#0B162C] hover:text-[#047857] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>All Opportunities</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loadingCatalog ? (
            <div className="mt-8 flex items-center gap-2 text-sm text-slate-600 py-8">
              <Loader2 className="w-4 h-4 animate-spin text-[#047857]" />
              <span>Loading upcoming trials and scholarships from database...</span>
            </div>
          ) : upcomingOpportunities.length === 0 ? (
            <EmptyDatabaseCard
              title="No upcoming trials, camps, or scholarships currently indexed"
              description="We never generate fictional tournaments or scholarships. Verified organisers and clubs in Ahmedabad can submit real events from their partner workspace."
              ctaLabel="Post an Opportunity"
              onCta={() => onNavigate('auth')}
              samplePreviewMode={samplePreviewMode}
              onEnableSamplePreview={onEnableSamplePreview}
            />
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {upcomingOpportunities.map((opp) => (
                <div
                  key={opp.id}
                  className="border border-slate-200 rounded-xl p-6 bg-white flex flex-col justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {opp.sport} · {opp.category}
                      </span>
                      <VerificationBadge
                        status={opp.verificationStatus}
                        isSampleDemo={opp.isSampleDemo}
                        isDemo={opp.isDemo}
                        dataType={opp.dataType}
                        compact
                      />
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#0B162C]">{opp.eventName}</h3>
                    <p className="mt-1 text-xs text-slate-600">{opp.organiser}</p>
                    <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                      <p>
                        <span className="font-semibold text-[#0B162C]">Venue:</span> {opp.venue}
                      </p>
                      <p className="tabular-nums">
                        <span className="font-semibold text-[#0B162C]">Event Date:</span> {opp.eventDate}
                      </p>
                      <p className="tabular-nums">
                        <span className="font-semibold text-[#0B162C]">Deadline:</span> {opp.registrationDeadline}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="font-mono-tabular text-xs font-bold text-[#047857]">
                      {opp.fees}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('opportunities')}
                      className="px-3.5 py-1.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
                    >
                      View & Apply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* D2. Sample Athlete Profiles Showcase */}
      <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                  Ahmedabad Grassroots Talent Showcase
                </p>
                {samplePreviewMode && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300 bg-amber-100 text-amber-950 text-[11px] font-bold">
                    <FlaskConical className="w-3 h-3 text-amber-800" />
                    <span>DEMO · READ-ONLY</span>
                  </span>
                )}
              </div>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
                Sample Athlete Profiles ({athleteProfiles.length})
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('athlete-dashboard')}
                className="px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer whitespace-nowrap"
              >
                Open Athlete Dashboard
              </button>
              <button
                type="button"
                onClick={() => onNavigate('athletes')}
                className="text-sm font-semibold text-[#0B162C] hover:text-[#047857] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>View All {athleteProfiles.length} Athlete Profiles</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {featuredAthletes.length === 0 ? (
            <EmptyDatabaseCard
              title="Public Demo Athlete Profiles are hidden"
              description="Live athlete profiles remain private to their owners. Turn Public Demo Mode ON in the top banner to inspect all 15 fictional Ahmedabad Football and Athletics athlete profiles."
              ctaLabel="Browse Athlete Profiles"
              onCta={() => onNavigate('athletes')}
              samplePreviewMode={samplePreviewMode}
              onEnableSamplePreview={onEnableSamplePreview}
            />
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredAthletes.map((athlete) => (
                <div
                  key={athlete.id || athlete.userId}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {athlete.preferredSport} · Age {athlete.age}
                      </span>
                      <VerificationBadge
                        status="sample_demo"
                        isDemo={Boolean(athlete.isDemo ?? true)}
                        dataType={athlete.dataType || 'DEMO'}
                        compact
                      />
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#0B162C]">{athlete.fullName}</h3>
                    <p className="mt-1 text-xs text-slate-600 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{athlete.area}, Ahmedabad</span>
                    </p>
                    <p className="mt-3 text-xs text-slate-700 leading-relaxed line-clamp-2">
                      <span className="font-semibold text-[#0B162C]">Goals: </span>
                      {athlete.trainingGoals}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-mono-tabular font-bold text-[#0B162C] tabular-nums">
                      ₹{athlete.monthlyBudget.toLocaleString('en-IN')}/mo budget
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('athletes')}
                      className="font-semibold text-[#047857] hover:text-[#0B162C] cursor-pointer"
                    >
                      Inspect Profile
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* D3. Sports Opportunity Analytics & Power BI Container */}
      <SportsOpportunityAnalyticsSection
        demoCoaches={demoCoaches}
        demoFacilities={demoFacilities}
        demoOpportunities={demoOpportunities}
        demoAthleteProfiles={demoAthleteProfiles}
        onNavigate={onNavigate}
      />

      {/* E. Why SportBridge AI? */}
      <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                Why SportBridge AI?
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
                Built to Make Grassroots Sports Pathways Transparent & Accessible
              </h2>
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                Aspiring Football and Athletics talent in Ahmedabad shouldn’t miss selection trials or overpay for coaching because local information is fragmented. SportBridge AI unifies discovery, verification, and personalised recommendations in one platform.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('ai-match')}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#00E676]" />
                <span>Try AI Matcher</span>
              </button>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <Wallet className="w-5 h-5 text-[#047857]" />
                <h3 className="mt-3 text-base font-bold text-[#0B162C]">Affordability</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Filter by exact monthly budget, compare transparent coaching fees, find municipal track passes, and unlock free scholarship trials.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <MapPin className="w-5 h-5 text-[#047857]" />
                <h3 className="mt-3 text-base font-bold text-[#0B162C]">Accessibility</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Search Football grounds and Athletics tracks across Navrangpura, Bopal, SG Highway, Sabarmati, Maninagar, and Chandkheda by distance and timings.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <ShieldCheck className="w-5 h-5 text-[#047857]" />
                <h3 className="mt-3 text-base font-bold text-[#0B162C]">Athlete Discovery & Trust</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Centralises trials, camps, and tournaments with clear Admin Verified vs Unverified badges and strict safeguarding for under-18 athletes.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <Sparkles className="w-5 h-5 text-[#047857]" />
                <h3 className="mt-3 text-base font-bold text-[#0B162C]">Personalised Recommendations</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Matches your sport, age, location, experience, skill level, goals, budget, and preferred timings strictly against real database records.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call-to-Action Section */}
      <section className="py-16 bg-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#0B162C] rounded-2xl p-8 sm:p-12 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Ready to Train, Compete, or Coach in Ahmedabad?
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Athletes join free forever. Football coaches, athletics academies, and facility managers can register their programmes for administrator verification today.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00E676]" />
                  Free Athlete Accounts
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00E676]" />
                  Admin-Verified Listings
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00E676]" />
                  Database-Grounded AI Matching
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="px-6 py-3 bg-[#00E676] text-[#0B162C] text-sm font-bold rounded-lg hover:bg-[#1ef08a] transition-colors cursor-pointer whitespace-nowrap"
              >
                Create Free Account
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register-partner')}
                className="px-6 py-3 border border-white/25 text-white text-sm font-semibold rounded-lg hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                Register Coach / Academy
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
