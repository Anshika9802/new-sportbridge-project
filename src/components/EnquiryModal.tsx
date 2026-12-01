import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createEnquiry } from '../services/firestoreService';
import { AHMEDABAD_AREAS, TIMING_SLOTS, type AppRoute, type SportType } from '../types/sportbridge';

interface EnquiryModalProps {
  target: {
    id: string;
    ownerId: string;
    name: string;
    sport: SportType;
    type: 'coach_academy' | 'facility';
    isSampleDemo: boolean;
  };
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function EnquiryModal({ target, onClose, onNavigate }: EnquiryModalProps) {
  const { firebaseUser, userAccount, athleteProfile, isEmailVerified, isSuspended } = useAuth();
  const [area, setArea] = useState(athleteProfile?.area || AHMEDABAD_AREAS[0]);
  const [preferredTiming, setPreferredTiming] = useState<string>(
    athleteProfile?.preferredTimings || TIMING_SLOTS[2]
  );
  const [message, setMessage] = useState(
    `Hi ${target.name}, I am training in ${target.sport} in Ahmedabad and would like to enquire about upcoming batch openings and trial sessions.`
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !isEmailVerified || isSuspended) return;
    if (message.trim().length < 5) {
      setError('Please enter at least 5 characters in your message.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await createEnquiry({
        athleteId: firebaseUser.uid,
        athleteName:
          athleteProfile?.fullName || userAccount?.displayName || firebaseUser.displayName || 'Athlete',
        athleteArea: area,
        athleteSport: target.sport,
        targetId: target.id,
        targetOwnerId: target.ownerId,
        targetName: target.name,
        targetType: target.type,
        message: message.trim(),
        preferredTiming,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B162C]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {target.type === 'coach_academy' ? 'Coaching Enquiry' : 'Facility Enquiry'} · {target.sport}
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#0B162C]">{target.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enquiry modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {target.isSampleDemo && (
          <p className="mt-3 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-3 py-2">
            Note: This is a clearly labelled <strong>DEMO</strong> test listing (not a live verified business). Your enquiry is saved to your SportBridge dashboard so you can test the workflow.
          </p>
        )}

        {!firebaseUser ? (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-slate-600">
              Sign in as an Athlete to send a direct training enquiry and track responses in your dashboard.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('auth');
              }}
              className="w-full py-2.5 px-4 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] cursor-pointer"
            >
              Go to Login / Sign Up
            </button>
          </div>
        ) : !isEmailVerified ? (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
              Please verify your email address in your account panel before submitting enquiries.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('auth');
              }}
              className="w-full py-2.5 px-4 bg-[#0B162C] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Check Verification Status
            </button>
          </div>
        ) : isSuspended ? (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3">
              Your account has been suspended by an administrator and cannot submit training enquiries.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 px-4 bg-[#0B162C] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : submitted ? (
          <div className="mt-5 space-y-4">
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
              Enquiry sent to <strong>{target.name}</strong>. You can monitor replies from your Athlete Dashboard.
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('dashboard');
                }}
                className="px-4 py-2 text-sm font-semibold bg-[#0B162C] text-white rounded-lg hover:bg-[#132240] cursor-pointer"
              >
                View in Dashboard
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Area in Ahmedabad
                </label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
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
                  Preferred Batch Timing
                </label>
                <select
                  value={preferredTiming}
                  onChange={(e) => setPreferredTiming(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
                >
                  {TIMING_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Message for Coach / Organiser
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={600}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
              />
            </div>

            {error && <p className="text-xs text-rose-700">{error}</p>}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-sm font-semibold bg-[#0B162C] text-white rounded-lg hover:bg-[#132240] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Sending...' : 'Send Enquiry'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
