import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createListingReport } from '../services/firestoreService';

interface ReportModalProps {
  targetId: string;
  targetName: string;
  targetCollection: 'coachesAndAcademies' | 'facilities' | 'opportunities';
  onClose: () => void;
}

export function ReportModal({ targetId, targetName, targetCollection, onClose }: ReportModalProps) {
  const { firebaseUser, isEmailVerified, isSuspended } = useAuth();
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !isEmailVerified || isSuspended) return;
    if (reason.trim().length < 5) {
      setError('Please describe the issue in at least 5 characters.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await createListingReport({
        reporterId: firebaseUser.uid,
        targetId,
        targetCollection,
        targetName,
        reason: reason.trim(),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B162C]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Moderation Report</p>
            <h3 className="mt-1 text-lg font-bold text-[#0B162C]">{targetName}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!firebaseUser || !isEmailVerified ? (
          <p className="mt-4 text-sm text-slate-600">
            Please sign in with a verified account to submit a moderation report for administrator review.
          </p>
        ) : isSuspended ? (
          <p className="mt-4 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3">
            Your account has been suspended by an administrator and cannot submit moderation reports.
          </p>
        ) : done ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              Report submitted to SportBridge AI Administrators for review.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 bg-[#0B162C] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                What needs correction or review?
              </label>
              <textarea
                rows={4}
                required
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Incorrect fee, outdated timing, or unverified claim..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B162C]"
              />
            </div>
            {error && <p className="text-xs text-rose-700">{error}</p>}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold bg-rose-700 text-white rounded-lg hover:bg-rose-800 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
