import React, { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { computeGroundedAssistantReply } from '../utils/aiMatcher';
import type { CoachOrAcademy, Facility, Opportunity } from '../types/sportbridge';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface SportBridgeAssistantProps {
  coaches: CoachOrAcademy[];
  facilities: Facility[];
  opportunities: Opportunity[];
  embedded?: boolean;
}

const SUGGESTED_PROMPTS = [
  'Find football academies in Ahmedabad under ₹2,500.',
  'Where can I train in athletics?',
  'Find football trials in Ahmedabad.',
  'Which facilities offer affordable football training?',
  'Find beginner-level athletics coaching.',
];

export function SportBridgeAssistant({
  coaches,
  facilities,
  opportunities,
  embedded = false,
}: SportBridgeAssistantProps) {
  const { athleteProfile } = useAuth();
  const [open, setOpen] = useState(embedded);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Hello! I am SportBridge Assistant. Ask me about Football or Athletics coaching, facilities, or trials in Ahmedabad. I only answer from verified and sample listings currently in the SportBridge AI database.',
    },
  ]);

  const sendMessage = async (textToSend?: string) => {
    const queryText = (textToSend ?? input).trim();
    if (!queryText || loading) return;

    const nextHistory = [...messages, { role: 'user' as const, text: queryText }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError('');

    try {
      const resp = await fetch('./api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          history: messages.slice(-6),
          athlete: athleteProfile,
          catalog: {
            coachesAndAcademies: coaches.map((c) => ({
              id: c.id,
              listingType: c.listingType,
              name: c.name,
              sport: c.sport,
              area: c.area,
              experienceYears: c.experienceYears,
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
        const fallbackReply = computeGroundedAssistantReply(queryText, {
          coaches,
          facilities,
          opportunities,
        });
        setMessages((prev) => [...prev, { role: 'assistant', text: fallbackReply }]);
        return;
      }

      const data = (await resp.json()) as { reply?: string; error?: string };
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            data.reply ||
            computeGroundedAssistantReply(queryText, { coaches, facilities, opportunities }),
        },
      ]);
    } catch {
      const fallbackReply = computeGroundedAssistantReply(queryText, {
        coaches,
        facilities,
        opportunities,
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: fallbackReply }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const panelContent = (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 bg-[#0B162C] text-white flex items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold tracking-tight">SportBridge Assistant</h3>
          <p className="text-xs text-slate-300">
            Ahmedabad Football & Athletics · Grounded in live platform records
          </p>
        </div>
        {!embedded && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close assistant"
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC] min-h-[280px] max-h-[420px]">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-[#0B162C] text-white'
                  : 'bg-white border border-slate-200 text-slate-800'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-500">
              Searching Ahmedabad coaching, facilities & opportunities...
            </div>
          </div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {error}
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
        {SUGGESTED_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            disabled={loading}
            className="text-xs px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer text-left"
          >
            {q}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about Ahmedabad football or athletics..."
          maxLength={600}
          className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="px-4 py-2 bg-[#0B162C] text-white rounded-lg hover:bg-[#132240] disabled:opacity-50 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer"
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
        <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[420px] shadow-2xl rounded-xl">
          {panelContent}
        </div>
      )}
    </>
  );
}
