import { ArrowRight, CheckCircle2, Compass, MapPin, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import {
  ATHLETICS_SPRINT_IMAGE,
  FOOTBALL_COACHING_IMAGE,
  HERO_IMAGE,
} from '../data/demoCatalog';
import { ListingMedia } from '../components/ListingMedia';
import type { AppRoute, CoachOrAcademy, Facility, Opportunity } from '../types/sportbridge';

interface HomePageProps {
  coaches: CoachOrAcademy[];
  facilities: Facility[];
  opportunities: Opportunity[];
  hasLiveDatabaseData: boolean;
  onNavigate: (route: AppRoute) => void;
  onSelectSportQuickFilter: (route: AppRoute, sport: 'Football' | 'Athletics') => void;
}

const HOW_IT_WORKS = [
  {
    step: '01.',
    title: 'Create Your Athlete Profile',
    description:
      'Set your Ahmedabad neighbourhood, sport (Football or Athletics), skill level, monthly budget, and preferred training timings.',
  },
  {
    step: '02.',
    title: 'Discover Suitable Opportunities',
    description:
      'Filter transparent coaching fees, running tracks, football turfs, and upcoming trials—or run Gemini AI matching against your profile.',
  },
  {
    step: '03.',
    title: 'Connect With Coaches & Academies',
    description:
      'Send structured training enquiries directly to verified coaches, academies, and facility managers without middlemen.',
  },
  {
    step: '04.',
    title: 'Develop Your Sporting Career',
    description:
      'Track tournament applications, save trial deadlines, and progress from local grassroots batches to district and state competitions.',
  },
];

export function HomePage({
  coaches,
  facilities,
  opportunities,
  hasLiveDatabaseData,
  onNavigate,
  onSelectSportQuickFilter,
}: HomePageProps) {
  const featuredCoaches = coaches.slice(0, 3);
  const nearbyFacilities = facilities.slice(0, 3);
  const upcomingOpportunities = opportunities.slice(0, 3);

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

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('opportunities')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#00E676] text-[#0B162C] text-sm font-bold hover:bg-[#1ef08a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Find Opportunities</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="inline-flex items-center justify-center px-6 py-3 rounded-lg border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Join SportBridge
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-white/10">
                <img
                  src={HERO_IMAGE}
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

          {/* Full-width summary strip below the hero split */}
          <div className="mt-10 pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-white tabular-nums">
                {coaches.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Coaches & Academies Indexed {!hasLiveDatabaseData && '(Sample)'}
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-white tabular-nums">
                {facilities.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Ahmedabad Grounds & Tracks
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-white tabular-nums">
                {opportunities.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Active Trials & Competitions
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
        </div>
      </section>

      {/* 3. How It Works */}
      <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
              Athlete Workflow
            </p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
              How SportBridge AI Works
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <p className="font-mono-tabular text-sm font-bold text-[#047857]">{item.step}</p>
                  <h3 className="mt-3 text-lg font-bold text-[#0B162C]">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Featured Coaches & Academies */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                Coaching Directory Preview
              </p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
                Featured Coaches & Academies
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
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                      <span>{coach.sport}</span>
                      <span aria-hidden="true">·</span>
                      <span>{coach.listingType === 'academy' ? 'Academy' : 'Coach'}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          coach.verificationStatus === 'verified'
                            ? 'text-[#047857] font-semibold'
                            : 'text-amber-700 font-medium'
                        }
                      >
                        {coach.verificationStatus === 'verified'
                          ? 'Verified'
                          : coach.isSampleDemo
                            ? 'Sample Demo Data'
                            : 'Pending Review'}
                      </span>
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
        </div>
      </section>

      {/* 5. Nearby Sports Facilities */}
      <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                Grounds & Synthetic Tracks
              </p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
                Sports Facilities in Ahmedabad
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
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                      <span>{fac.facilityType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{fac.area}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          fac.verificationStatus === 'verified'
                            ? 'text-[#047857] font-semibold'
                            : 'text-amber-700 font-medium'
                        }
                      >
                        {fac.verificationStatus === 'verified' ? 'Verified' : 'Sample Demo Data'}
                      </span>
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
        </div>
      </section>

      {/* 6. Upcoming Competitions & Trials */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                Trials, Competitions & Scholarships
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

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {upcomingOpportunities.map((opp) => (
              <div
                key={opp.id}
                className="border border-slate-200 rounded-xl p-6 bg-white flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                    <span>{opp.sport}</span>
                    <span aria-hidden="true">·</span>
                    <span>{opp.category}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        opp.verificationStatus === 'verified'
                          ? 'text-[#047857] font-semibold'
                          : 'text-amber-700 font-medium'
                      }
                    >
                      {opp.verificationStatus === 'verified' ? 'Verified' : 'Sample Demo Data'}
                    </span>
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
        </div>
      </section>

      {/* 7. Why SportBridge AI? */}
      <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
                Why SportBridge AI
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
                Built to Remove Information Barriers in Grassroots Sport
              </h2>
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                Thousands of talented Football and Athletics players in Ahmedabad miss trials or pay unaffordable fees simply because reliable local data is scattered across word-of-mouth groups.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('ai-match')}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#00E676]" />
                <span>Try AI Recommendation Engine</span>
              </button>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <Compass className="w-5 h-5 text-[#047857]" />
                <h3 className="mt-3 text-base font-bold text-[#0B162C]">Budget-First Discovery</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Transparent monthly coaching fees, municipal track passes, and scholarship camps with zero hidden costs.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <Sparkles className="w-5 h-5 text-[#047857]" />
                <h3 className="mt-3 text-base font-bold text-[#0B162C]">Database-Grounded Gemini AI</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Matches your age, budget, area, and timing strictly against real platform records—never invented academies.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <ShieldCheck className="w-5 h-5 text-[#047857]" />
                <h3 className="mt-3 text-base font-bold text-[#0B162C]">Verified & Minor-Safe</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Admin verification workflow for academies plus mandatory parental consent and privacy controls for athletes under 18.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <Trophy className="w-5 h-5 text-[#047857]" />
                <h3 className="mt-3 text-base font-bold text-[#0B162C]">End-to-End Trial Tracking</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Bookmark selection trials, submit applications, and track status from one athlete dashboard.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Call-to-Action Section */}
      <section className="py-16 bg-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#0B162C] rounded-2xl p-8 sm:p-12 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Ready to Train, Compete, or Coach in Ahmedabad?
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Athletes join free forever. Football coaches, athletics academies, and facility managers can register their programmes for verification today.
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
                  Gemini AI Matchmaking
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
                onClick={() => onNavigate('about')}
                className="px-6 py-3 border border-white/25 text-white text-sm font-semibold rounded-lg hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                Partner With Us
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
