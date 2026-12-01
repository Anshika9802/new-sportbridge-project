import { CheckCircle2, Compass, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { SUBSCRIPTION_PLANS } from '../data/demoCatalog';
import type { AppRoute } from '../types/sportbridge';

interface AboutPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <main className="bg-white min-h-screen">
      {/* Header */}
      <section className="bg-[#0B162C] text-white py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          <p className="text-xs font-semibold text-[#00E676] uppercase tracking-wider">
            About SportBridge AI
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-white text-balance">
            Connecting Aspiring Indian Athletes to Affordable Coaching & Verified Opportunities
          </h1>
          <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-2xl">
            Launching first in Ahmedabad, Gujarat with Football and Athletics, SportBridge AI bridges the visibility gap between talented grassroots athletes and qualified coaches, running tracks, football grounds, and selection trials.
          </p>
        </div>
      </section>

      {/* Strategic Principles */}
      <section className="py-16 border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="border border-slate-200 rounded-xl p-6">
            <Compass className="w-6 h-6 text-[#047857]" />
            <h2 className="mt-4 text-lg font-bold text-[#0B162C]">Hyper-Local Launch Discipline</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Rather than launching shallowly across dozens of cities and sports, we focus deeply on Football and Athletics across Ahmedabad neighbourhoods—Navrangpura, Bopal, SG Highway, Sabarmati, Maninagar, Chandkheda, and Satellite.
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl p-6">
            <ShieldCheck className="w-6 h-6 text-[#047857]" />
            <h2 className="mt-4 text-lg font-bold text-[#0B162C]">Verified & Transparent Listings</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Every academy, coach, facility, and trial submitted to SportBridge AI goes through administrator verification. Sample demonstration entries are explicitly labelled and never presented as verified entities.
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl p-6">
            <Sparkles className="w-6 h-6 text-[#047857]" />
            <h2 className="mt-4 text-lg font-bold text-[#0B162C]">Database-Grounded Gemini AI</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Our recommendation engine and SportBridge Assistant analyse athlete budgets, timings, and goals strictly against live Firestore records—never inventing academies or fabricated trials.
            </p>
          </div>
        </div>
      </section>

      {/* Sustainable Business Model */}
      <section className="py-16 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4" />
              <span>Startup Business Model</span>
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#0B162C]">
              Free for Athletes. Sustainable SaaS & Partnerships for Growth.
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Basic athlete profiles, discovery, AI matching, and trial applications remain permanently free so financial barriers never block grassroots talent. Revenue streams are structured around B2B value:
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {SUBSCRIPTION_PLANS.map((plan) => (
              <div key={plan.id} className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-semibold text-[#047857]">{plan.audience}</p>
                <h3 className="mt-1 text-lg font-bold text-[#0B162C]">{plan.name}</h3>
                <p className="mt-2 font-mono-tabular text-xl font-bold text-[#0B162C] tabular-nums">
                  {plan.monthlyPriceInr === 0 ? 'Free' : `₹${plan.monthlyPriceInr}/mo`}
                </p>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{plan.summary}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 p-4 bg-white border border-slate-200 rounded-xl text-xs text-slate-600 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
              <span>
                Note: Payment gateway collection is intentionally inactive during the Ahmedabad launch phase; partners can register subscription tier preferences from their dashboard.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="px-4 py-2 bg-[#0B162C] text-white font-semibold rounded-lg cursor-pointer whitespace-nowrap"
            >
              Join as Partner or Athlete
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
