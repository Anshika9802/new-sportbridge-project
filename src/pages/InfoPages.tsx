import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  FileText,
  HelpCircle,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import type { AppRoute } from '../types/sportbridge';

interface InfoPagesProps {
  page: 'faq' | 'contact' | 'privacy' | 'terms';
  onNavigate: (route: AppRoute) => void;
}

const FAQ_ITEMS = [
  {
    q: 'Is SportBridge AI really free for athletes?',
    a: 'Yes. Creating an athlete profile, browsing Football and Athletics coaches, discovering Ahmedabad grounds and tracks, tracking competitions and trials, and running AI-matched recommendations are 100% free for athletes.',
  },
  {
    q: 'Why does SportBridge AI currently cover only Football and Athletics in Ahmedabad?',
    a: 'Starting with deep local coverage across two flagship sports in one city—Ahmedabad, Gujarat—ensures every coach, turf, 400m track, and selection trial listed on the platform has accurate fees, batch timings, and locality details before expanding to other cities and sports.',
  },
  {
    q: 'What does the "Admin Verified" badge mean versus "Unverified · Pending Review"?',
    a: 'Only SportBridge AI Administrators can approve a listing as Admin Verified after reviewing coaching credentials, academy details, venue addresses, or event organisers. Newly submitted listings appear clearly tagged as Unverified · Pending Review until verification is completed.',
  },
  {
    q: 'Does SportBridge AI invent coaches, academies, or trials in the AI Matcher?',
    a: 'No. Our Gemini AI recommendation engine and sports assistant strictly evaluate actual records in the platform database. If no records match or the database has no listings yet, the system clearly reports the gap rather than fabricating providers or events.',
  },
  {
    q: 'How are athletes under 18 protected on SportBridge AI?',
    a: 'Athletes under 18 must provide parental or guardian consent along with guardian contact information during profile setup. Contact details remain restricted to private workflows and verified enquiries—never exposed on public pages.',
  },
  {
    q: 'How can a Football or Athletics coach, academy, or ground owner join?',
    a: 'Click "Login / Sign Up", choose the Coach, Academy, or Facility Owner role, verify your email, and submit your listing from the Partner Dashboard. An Administrator will review your details for verification.',
  },
];

export function InfoPages({ page, onNavigate }: InfoPagesProps) {
  const { showToast } = useToast();
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Contact form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Athlete Support');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (name.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setFormError('Please enter at least 10 characters describing your enquiry.');
      return;
    }
    setSubmitted(true);
    showToast('success', 'Your message has been received by the SportBridge AI Ahmedabad desk.');
  };

  if (page === 'faq') {
    return (
      <main className="bg-[#F8FAFC] min-h-screen">
        <section className="bg-[#0B162C] text-white py-14">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-semibold text-[#00E676] uppercase tracking-wider flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4" />
              <span>Frequently Asked Questions</span>
            </p>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-white">
              Answers for Athletes, Parents & Coaching Partners
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-2xl">
              Learn how verification, free athlete access, Football & Athletics discovery, and grounded AI matching work across Ahmedabad.
            </p>
          </div>
        </section>

        <section className="py-12 max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={item.q}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 transition-colors"
                >
                  <span className="text-sm sm:text-base font-bold text-[#0B162C]">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-6">
            <div>
              <h2 className="text-base font-bold text-[#0B162C]">Still have a question?</h2>
              <p className="mt-1 text-xs text-slate-600">
                Reach our Ahmedabad onboarding and support team directly.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-5 py-2.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
            >
              Contact Support
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (page === 'contact') {
    return (
      <main className="bg-[#F8FAFC] min-h-screen">
        <section className="bg-[#0B162C] text-white py-14">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-semibold text-[#00E676] uppercase tracking-wider">
              Ahmedabad Launch Hub
            </p>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-white">
              Contact SportBridge AI
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-2xl">
              Questions about Football & Athletics trials, academy verification, or facility partnerships in Ahmedabad? Send us a message below.
            </p>
          </div>
        </section>

        <section className="py-12 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0B162C]">Ahmedabad Operations Desk</h2>
              <div className="space-y-3 text-sm text-slate-600">
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#047857] shrink-0 mt-1" />
                  <span>Navrangpura Sports Corridor, Ahmedabad, Gujarat 380009</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#047857] shrink-0" />
                  <span>hello@sportbridge.in</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#047857] shrink-0" />
                  <span>+91 79 4000 2200 (Mon–Sat, 9:00 AM – 6:30 PM IST)</span>
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <h3 className="text-sm font-bold text-[#0B162C] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#047857]" />
                <span>Looking to Verify a Listing?</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Coaches, academies, and facility managers can submit listings directly from the Partner Workspace. Administrators review credentials before granting the Admin Verified badge.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="mt-2 inline-flex px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
              >
                Partner Sign Up / Login
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            {submitted ? (
              <div className="space-y-4 py-4">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#047857] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base font-bold">Message Received</h2>
                    <p className="mt-1 text-sm">
                      Thank you, {name}. We have logged your enquiry regarding <strong>{topic}</strong> and will reply to <strong>{email}</strong> shortly.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setEmail('');
                    setMessage('');
                  }}
                  className="px-4 py-2 border border-slate-300 text-xs font-semibold text-[#0B162C] rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Send Another Enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} noValidate className="space-y-4">
                <h2 className="text-xl font-bold text-[#0B162C]">Send Us a Message</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-topic" className="block text-xs font-semibold text-slate-700 mb-1">
                    Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Athlete Support">Athlete Support</option>
                    <option value="Coach or Academy Verification">Coach or Academy Verification</option>
                    <option value="Facility Listing Partnership">Facility Listing Partnership</option>
                    <option value="Scholarship / Trial Listing">Scholarship or Trial Listing</option>
                    <option value="Report a Listing Issue">Report a Listing Issue</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 mb-1">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your Football or Athletics question or Ahmedabad locality details..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
                  />
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-rose-700">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
                >
                  Submit Message
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    );
  }

  if (page === 'privacy') {
    return (
      <main className="bg-[#F8FAFC] min-h-screen py-12">
        <div className="max-w-[880px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="bg-[#0B162C] text-white rounded-2xl p-8">
            <p className="text-xs font-semibold text-[#00E676] uppercase tracking-wider flex items-center gap-1.5">
              <Lock className="w-4 h-4" />
              <span>Privacy & Safeguarding Policy</span>
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold">
              Athlete Data Protection & Privacy Policy
            </h1>
            <p className="mt-2 text-xs text-slate-300">
              Effective for SportBridge AI — Ahmedabad Launch (Football & Athletics)
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 text-sm text-slate-700 leading-relaxed">
            <section>
              <h2 className="text-base font-bold text-[#0B162C]">1. Information We Collect</h2>
              <p className="mt-2">
                We collect only information needed to match athletes with coaching, training venues, and competitions: account credentials via Firebase Authentication, athlete profile parameters (age, Ahmedabad locality, preferred sport, experience, skill level, monthly budget, preferred timings, and training goals), and voluntary enquiries or trial applications.
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold text-[#0B162C]">2. Under-18 Minor Safeguarding</h2>
              <p className="mt-2">
                Athletes under 18 years of age are required to submit parental/guardian consent and guardian contact details. Guardian details and private athlete profiles are strictly access-controlled via Firestore security rules and are never publicly browsable.
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold text-[#0B162C]">3. Grounded AI Processing</h2>
              <p className="mt-2">
                When you run the AI Recommendation Engine, your non-sensitive athletic parameters (sport, area, experience, skill level, budget, goals, and timing preferences) are evaluated server-side alongside catalog listings to generate grounded matches and explanations. We do not sell athlete data to third-party advertisers.
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold text-[#0B162C]">4. Your Controls</h2>
              <p className="mt-2">
                You can toggle profile visibility (`Share only when enquiring` or `Strictly Private`), withdraw applications, or update your profile at any time from your Athlete Dashboard. For data inquiries, write to <strong>hello@sportbridge.in</strong>.
              </p>
            </section>
          </div>
        </div>
      </main>
    );
  }

  // Terms page
  return (
    <main className="bg-[#F8FAFC] min-h-screen py-12">
      <div className="max-w-[880px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-[#0B162C] text-white rounded-2xl p-8">
          <p className="text-xs font-semibold text-[#00E676] uppercase tracking-wider flex items-center gap-1.5">
            <FileText className="w-4 h-4" />
            <span>Platform Terms</span>
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold">
            Terms of Use & Verification Standards
          </h1>
          <p className="mt-2 text-xs text-slate-300">
            Governing use of SportBridge AI across Football & Athletics in Ahmedabad, Gujarat.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 text-sm text-slate-700 leading-relaxed">
          <section>
            <h2 className="text-base font-bold text-[#0B162C]">1. Platform Scope</h2>
            <p className="mt-2">
              SportBridge AI connects aspiring Football and Athletics athletes in Ahmedabad with coaches, academies, training infrastructure, and trials/competitions. Basic athlete discovery and AI matching tools are free.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-[#0B162C]">2. Listing Accuracy & Admin Verification</h2>
            <p className="mt-2">
              Coaches, academies, and facility owners must submit truthful fee schedules, qualifications, timings, and venue information. Only SportBridge AI Administrators may assign the <strong>Admin Verified</strong> status. Newly created listings display as <strong>Unverified · Pending Review</strong> until reviewed, and any optional demonstration records are clearly tagged <strong>Sample Demo</strong>.
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold text-[#0B162C]">3. Conduct & Reporting</h2>
            <p className="mt-2">
              Athletes and parents can report inaccurate fees, safety concerns, or misleading claims directly from any listing card. Administrators reserve the right to reject listings or suspend accounts that violate safeguarding or accuracy rules.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
