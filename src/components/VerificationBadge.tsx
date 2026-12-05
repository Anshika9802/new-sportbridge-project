import { Clock, FlaskConical, ShieldCheck, XCircle } from 'lucide-react';
import type { DataTypeTag, VerificationStatus } from '../types/sportbridge';

interface VerificationBadgeProps {
  status: VerificationStatus;
  isSampleDemo?: boolean;
  isDemo?: boolean;
  dataType?: DataTypeTag;
  compact?: boolean;
}

export function VerificationBadge({
  status,
  isSampleDemo = false,
  isDemo = false,
  dataType,
  compact = false,
}: VerificationBadgeProps) {
  if (isDemo || dataType === 'DEMO' || isSampleDemo || status === 'sample_demo') {
    return (
      <span
        title="DEMO test record for pre-launch testing; fictional entry and not a genuine verified business."
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300 bg-amber-100 text-amber-950 text-[11px] font-bold tracking-wide whitespace-nowrap"
      >
        <FlaskConical className="w-3 h-3 text-amber-800 shrink-0" />
        <span>{compact ? 'DEMO' : 'DEMO'}</span>
      </span>
    );
  }

  if (status === 'verified') {
    return (
      <span
        title="Verified directly by SportBridge AI Administrators."
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-200 bg-emerald-50 text-[#047857] text-[11px] font-semibold whitespace-nowrap"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-[#047857] shrink-0" />
        <span>Admin Verified</span>
      </span>
    );
  }

  if (status === 'rejected') {
    return (
      <span
        title="Listing did not pass administrator verification."
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-rose-200 bg-rose-50 text-rose-800 text-[11px] font-semibold whitespace-nowrap"
      >
        <XCircle className="w-3 h-3 text-rose-700 shrink-0" />
        <span>Not Approved</span>
      </span>
    );
  }

  return (
    <span
      title="Submitted listing awaiting administrator verification."
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-200 bg-amber-50 text-amber-800 text-[11px] font-medium whitespace-nowrap"
    >
      <Clock className="w-3 h-3 text-amber-700 shrink-0" />
      <span>{compact ? 'Pending Verification' : 'Pending Verification · Not Published'}</span>
    </span>
  );
}
