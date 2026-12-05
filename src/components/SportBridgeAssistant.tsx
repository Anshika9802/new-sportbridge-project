import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Building2,
  FlaskConical,
  Loader2,
  MapPin,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { computeGroundedAssistantReply } from '../utils/aiMatcher';
import type {
  AppRoute,
  AthleteProfile,
  CoachOrAcademy,
  Facility,
  Opportunity,
} from '../types/sportbridge';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  matchedCoachIds?: string[];
  matchedFacilityIds?: string[];
  matchedOpportunityIds?: string[];
  matchedAthleteIds?: string[];
  offlineFallback?: boolean;
}

interface SportBridgeAssistantProps {
  coaches: CoachOrAcademy[];
  facilities: Facility[];
  opportunities: Opportunity[];
  athleteProfiles?: AthleteProfile[];
  embedded?: boolean;
  onNavigate?: (route: AppRoute) => void;
}

const SUGGESTED_PROMPTS = [
  'Recommend Football academies under ₹2,500/mo in Ahmedabad.',
  'Suggest Athletics coaches and 400m tracks near Sabarmati.',
  'What Football or Athletics competitions and trials are upcoming?',
  'Explain scholarship opportunities and free training camps.',
  'Show sample U-17 Football and sprint athlete profiles.',
];

const INITIAL_MESSAGE: ChatMessage = {
  role: 'assistant',
  text: 'Hello! I am SportBridge Assistant powered by Gemini AI. Ask me naturally about Ahmedabad Football or Athletics academies, coaches, training facilities, competitions, scholarships, or sample athlete profiles. I answer strictly from the active dataset and clearly separate fictional [DEMO DATA] records from [VERIFIED] listings.',
};

function isDemoEntry(item: {
  isDemo?: boolean;
  dataType?: string;
  isSampleDemo?: boolean;
  verificationStatus?: string;
}): boolean {
  return Boolean(
    item.isDemo ||
      item.dataType === 'DEMO' ||
      item.isSampleDemo ||
      item.verificationStatus === 'sample_demo'
  );
}

export function SportBridgeAssistant({
  coaches,
  facilities,
  opportunities,
  athleteProfiles = [],
  embedded = false,
  onNavigate,
}: SportBridgeAssistantProps) {
  const { athleteProfile } = useAuth();
  const [open, setOpen] = useState(embedded);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open || embedded) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, open, embedded]);

  const totalSearchableRecords =
    coaches.length + facilities.length + opportunities.length + athleteProfiles.length;

  const resetChat = () => {
    setMessages([INITIAL_MESSAGE]);
    setError('');
    setInput('');
  };

  const sendMessage = async (textToSend?: string) => {
    const queryText = (textToSend ?? input).trim();
    if (!queryText || loading) return;

    const historySnapshot = messages.slice(-6).map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, { role: 'user', text: queryText }]);
    setInput('');
    setLoading(true);
    setError('');

    const sanitizedSignedInAthlete = athleteProfile
      ? {
          age: athleteProfile.age,
          area: athleteProfile.area,
          preferredSport: athleteProfile.preferredSport,
          experienceLevel: athleteProfile.experienceLevel,
          skillLevel: athleteProfile.skillLevel,
          trainingGoals: athleteProfile.trainingGoals,
          monthlyBudget: athleteProfile.monthlyBudget,
          preferredTimings: athleteProfile.preferredTimings,
        }
      : null;

    const safePayload = {
      message: queryText,
      history: historySnapshot,
      athlete: sanitizedSignedInAthlete,
      catalog: {
        coachesAndAcademies: coaches.map((c) => ({
          id: c.id,
          listingType: c.listingType,
          name: c.name,
          sport: c.sport,
          area: c.area,
          experienceYears: c.experienceYears,
          coachingCategory: c.coachingCategory,
          specialisations: c.specialisations,
          ageGroups: c.ageGroups,
          experienceLevelsServed: c.experienceLevelsServed,
          skillLevelsServed: c.skillLevelsServed,
          qualifications: c.qualifications,
          programmes: c.programmes,
          monthlyFee: c.monthlyFee,
          timings: c.timings,
          contactEmail: c.contactEmail,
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
          contactInfo: f.contactInfo,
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
          venue: o.venue,
          area: o.area,
          eventDate: o.eventDate,
          registrationDeadline: o.registrationDeadline,
          eligibility: o.eligibility,
          fees: o.fees,
          feeAmount: o.feeAmount,
          applicationInstructions: o.applicationInstructions,
          verificationStatus: o.verificationStatus,
          isSampleDemo: o.isSampleDemo,
          isDemo: Boolean(o.isDemo || o.dataType === 'DEMO' || o.isSampleDemo),
          dataType: o.dataType || (o.isSampleDemo ? 'DEMO' : 'LIVE'),
        })),
        // Public non-PII demo fields only (guardianName & guardianContact never sent)
        athleteProfiles: athleteProfiles.map((a) => ({
          id: a.id || a.userId,
          fullName: a.fullName,
          age: a.age,
          area: a.area,
          preferredSport: a.preferredSport,
          experienceLevel: a.experienceLevel,
          skillLevel: a.skillLevel,
          trainingGoals: a.trainingGoals,
          monthlyBudget: a.monthlyBudget,
          preferredTimings: a.preferredTimings,
          previousAchievements: a.previousAchievements,
          isDemo: Boolean(a.isDemo || a.dataType === 'DEMO'),
          dataType: a.dataType || 'DEMO',
        })),
      },
    };

    try {
      const resp = await fetch('./api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(safePayload),
      });

      const contentType = resp.headers.get('content-type') || '';

      // If backend server responded with JSON error (e.g., 503 missing key / 429 quota / 400 validation), surface the server error honestly
      if (contentType.includes('application/json')) {
        const data = (await resp.json()) as {
          reply?: string;
          error?: string;
          matchedCoachIds?: string[];
          matchedFacilityIds?: string[];
          matchedOpportunityIds?: string[];
          matchedAthleteIds?: string[];
        };

        if (!resp.ok) {
          setError(data.error || 'SportBridge Assistant could not complete that request.');
          return;
        }

        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: data.reply || 'I could not generate a response right now.',
            matchedCoachIds: data.matchedCoachIds || [],
            matchedFacilityIds: data.matchedFacilityIds || [],
            matchedOpportunityIds: data.matchedOpportunityIds || [],
            matchedAthleteIds: data.matchedAthleteIds || [],
          },
        ]);
        return;
      }

      // Static hosting without Node API backend (e.g., GitHub Pages returning HTML)
      const offline = computeGroundedAssistantReply(queryText, {
        coaches,
        facilities,
        opportunities,
        athleteProfiles,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: offline.reply,
          matchedCoachIds: offline.matchedCoachIds,
          matchedFacilityIds: offline.matchedFacilityIds,
          matchedOpportunityIds: offline.matchedOpportunityIds,
          matchedAthleteIds: offline.matchedAthleteIds,
          offlineFallback: true,
        },
      ]);
    } catch {
      // Network unreachable to backend -> deterministic static catalog search
      const offline = computeGroundedAssistantReply(queryText, {
        coaches,
        facilities,
        opportunities,
        athleteProfiles,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: offline.reply,
          matchedCoachIds: offline.matchedCoachIds,
          matchedFacilityIds: offline.matchedFacilityIds,
          matchedOpportunityIds: offline.matchedOpportunityIds,
          matchedAthleteIds: offline.matchedAthleteIds,
          offlineFallback: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const renderMatchedCards = (msg: ChatMessage) => {
    const matchedCoaches = (msg.matchedCoachIds || [])
      .map((id) => coaches.find((c) => c.id === id))
      .filter((c): c is CoachOrAcademy => Boolean(c));
    const matchedFacilities = (msg.matchedFacilityIds || [])
      .map((id) => facilities.find((f) => f.id === id))
      .filter((f): f is Facility => Boolean(f));
    const matchedOpps = (msg.matchedOpportunityIds || [])
      .map((id) => opportunities.find((o) => o.id === id))
      .filter((o): o is Opportunity => Boolean(o));
    const matchedAthletes = (msg.matchedAthleteIds || [])
      .map((id) => athleteProfiles.find((a) => (a.id || a.userId) === id))
      .filter((a): a is AthleteProfile => Boolean(a));

    const totalCards =
      matchedCoaches.length +
      matchedFacilities.length +
      matchedOpps.length +
      matchedAthletes.length;

    if (totalCards === 0) return null;

    return (
      <div className="mt-2.5 pt-2.5 border-t border-slate-100 space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Referenced Dataset Records ({totalCards})
        </p>
        <div className="space-y-1.5">
          {matchedCoaches.map((c) => {
            const demo = isDemoEntry(c);
            return (
              <div
                key={c.id}
                className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-bold text-[#0B162C]">
                    <Building2 className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                    <span className="truncate">{c.name}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {c.sport} {c.listingType === 'academy' ? 'Academy' : 'Coach'} · {c.area} ·{' '}
                    <span className="font-mono-tabular font-semibold text-[#047857]">
                      ₹{c.monthlyFee.toLocaleString('en-IN')}/mo
                    </span>
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 border ${
                    demo
                      ? 'bg-amber-100 border-amber-300 text-amber-950'
                      : 'bg-emerald-100 border-emerald-300 text-emerald-950'
                  }`}
                >
                  {demo ? <FlaskConical className="w-2.5 h-2.5" /> : <ShieldCheck className="w-2.5 h-2.5" />}
                  {demo ? 'DEMO DATA' : 'VERIFIED'}
                </span>
              </div>
            );
          })}

          {matchedFacilities.map((f) => {
            const demo = isDemoEntry(f);
            return (
              <div
                key={f.id}
                className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-bold text-[#0B162C]">
                    <MapPin className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {f.sport} Venue · {f.area} ·{' '}
                    <span className="font-mono-tabular font-semibold text-[#047857]">
                      {f.pricingLabel}
                    </span>
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 border ${
                    demo
                      ? 'bg-amber-100 border-amber-300 text-amber-950'
                      : 'bg-emerald-100 border-emerald-300 text-emerald-950'
                  }`}
                >
                  {demo ? <FlaskConical className="w-2.5 h-2.5" /> : <ShieldCheck className="w-2.5 h-2.5" />}
                  {demo ? 'DEMO DATA' : 'VERIFIED'}
                </span>
              </div>
            );
          })}

          {matchedOpps.map((o) => {
            const demo = isDemoEntry(o);
            return (
              <div
                key={o.id}
                className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-bold text-[#0B162C]">
                    <Award className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                    <span className="truncate">{o.eventName}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                    {o.sport} · {o.category} · {o.eventDate} ·{' '}
                    <span className="font-mono-tabular font-semibold text-[#047857]">
                      {o.fees}
                    </span>
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 border ${
                    demo
                      ? 'bg-amber-100 border-amber-300 text-amber-950'
                      : 'bg-emerald-100 border-emerald-300 text-emerald-950'
                  }`}
                >
                  {demo ? <FlaskConical className="w-2.5 h-2.5" /> : <ShieldCheck className="w-2.5 h-2.5" />}
                  {demo ? 'DEMO DATA' : 'VERIFIED'}
                </span>
              </div>
            );
          })}

          {matchedAthletes.map((a) => (
            <div
              key={a.id || a.userId}
              className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-bold text-[#0B162C]">
                  <UserCheck className="w-3.5 h-3.5 text-[#047857] shrink-0" />
                  <span className="truncate">{a.fullName}</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Age {a.age} · {a.preferredSport} · {a.area} · {a.experienceLevel}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 border bg-amber-100 border-amber-300 text-amber-950">
                <FlaskConical className="w-2.5 h-2.5" />
                DEMO DATA
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const panelContent = (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 bg-[#0B162C] text-white flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#00E676] shrink-0" />
            <h3 className="text-sm sm:text-base font-bold tracking-tight truncate">
              SportBridge AI Assistant
            </h3>
          </div>
          <p className="text-[11px] text-slate-300 mt-0.5 truncate">
            Connected to {totalSearchableRecords} records ({coaches.length} coaching ·{' '}
            {facilities.length} venues · {opportunities.length} events · {athleteProfiles.length}{' '}
            athletes)
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 1 && (
            <button
              type="button"
              onClick={resetChat}
              title="Reset conversation"
              aria-label="Reset conversation"
              className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          {!embedded && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Honest distinction strip */}
      <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-950 flex items-center justify-between gap-2">
        <span className="leading-snug">
          Answers distinguish <strong>[DEMO DATA]</strong> fictional samples from{' '}
          <strong>[VERIFIED]</strong> real-world listings.
        </span>
        {onNavigate && (
          <button
            type="button"
            onClick={() => {
              if (!embedded) setOpen(false);
              onNavigate('demo-data');
            }}
            className="text-[11px] font-bold text-[#047857] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse 61
          </button>
        )}
      </div>

      <div
        className={`flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC] ${
          embedded ? 'min-h-[300px] max-h-[440px]' : 'min-h-[260px] max-h-[360px]'
        }`}
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[90%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#0B162C] text-white'
                  : 'bg-white border border-slate-200 text-slate-800 shadow-xs'
              }`}
            >
              <p className="whitespace-pre-line">{msg.text}</p>
              {msg.role === 'assistant' && renderMatchedCards(msg)}
              {msg.offlineFallback && (
                <p className="mt-2 text-[10px] font-medium text-slate-500">
                  Returned using static catalog search (server AI endpoint unreachable on this host).
                </p>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-600 inline-flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#047857]" />
              <span>Searching Ahmedabad academies, coaches, venues, trials & profiles...</span>
            </div>
          </div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900">
            {error}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="px-4 py-2.5 bg-white border-t border-slate-100">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
          Try Asking
        </p>
        <div className="flex flex-wrap gap-1.5 max-h-[72px] overflow-y-auto">
          {SUGGESTED_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              disabled={loading}
              className="text-xs px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer text-left disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about academies, coaches, venues, trials, scholarships, athletes..."
          maxLength={600}
          className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="px-4 py-2 bg-[#0B162C] text-white rounded-lg hover:bg-[#132240] disabled:opacity-50 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Ask</span>
        </button>
      </form>
    </div>
  );

  if (embedded) {
    return panelContent;
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#0B162C] text-white text-sm font-semibold shadow-lg hover:bg-[#132240] border border-white/15 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#00E676]" />
          <span className="whitespace-nowrap">SportBridge Assistant</span>
        </button>
      )}
      {open && (
        <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[460px] max-h-[85vh] flex flex-col shadow-2xl rounded-xl">
          {panelContent}
        </div>
      )}
    </>
  );
}
