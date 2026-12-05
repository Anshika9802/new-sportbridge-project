import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { createCoachOrAcademy } from '../services/firestoreService';
import {
  AGE_GROUPS,
  AHMEDABAD_AREAS,
  COACHING_CATEGORIES,
  EXPERIENCE_LEVELS,
  SKILL_LEVELS,
  SPORTS,
  TIMING_SLOTS,
  type CoachingCategory,
  type SportType,
} from '../types/sportbridge';
import {
  COACH_LANGUAGES,
  COACH_SESSION_FORMATS,
  parseCommaList,
  validateAcademyRegistration,
  validateCoachRegistration,
  type AcademyRegistrationInput,
  type CoachRegistrationInput,
} from '../utils/partnerRegistrationValidation';

interface CoachAcademyRegistrationFormsProps {
  defaultForm?: 'academy' | 'coach';
  onSubmitted?: (details: { id: string; name: string; listingType: 'academy' | 'coach' }) => void;
}

interface SubmissionReceipt {
  id: string;
  name: string;
  listingType: 'academy' | 'coach';
  sport: SportType;
  area: string;
}

export function CoachAcademyRegistrationForms({
  defaultForm = 'academy',
  onSubmitted,
}: CoachAcademyRegistrationFormsProps) {
  const { firebaseUser, userAccount } = useAuth();
  const { showToast } = useToast();

  const initialTab: 'academy' | 'coach' =
    userAccount?.role === 'coach' ? 'coach' : userAccount?.role === 'academy' ? 'academy' : defaultForm;
  const [formTab, setFormTab] = useState<'academy' | 'coach'>(initialTab);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);
  const [submitError, setSubmitError] = useState('');

  // Sports Academy form state
  const [academyForm, setAcademyForm] = useState<AcademyRegistrationInput>({
    academyName: '',
    headCoachName: '',
    coachCount: 4,
    sport: 'Football',
    coachingCategory: 'Grassroots Academy',
    area: 'Navrangpura',
    address: '',
    experienceYears: 5,
    monthlyFee: 2500,
    qualifications: '',
    programmesText: 'Grassroots Foundation, U-16 Development Squad',
    facilitiesText: 'FIFA-size Turf, Changing Rooms, First-Aid Kit',
    specialisationsText: 'Youth Development, Match Tactics',
    ageGroups: ['U-12', 'U-14', 'U-16'],
    experienceLevelsServed: ['Beginner', 'Intermediate'],
    skillLevelsServed: ['Developing', 'Club Level'],
    timings: ['Evening (4:30–7:00 PM)'],
    contactPhone: '',
    contactEmail: firebaseUser?.email || '',
    photoUrl: '',
    websiteUrl: '',
    description: '',
  });
  const [academyErrors, setAcademyErrors] = useState<Record<string, string>>({});

  // Individual Coach form state
  const [coachForm, setCoachForm] = useState<CoachRegistrationInput>({
    fullName: '',
    sport: 'Football',
    sessionFormat: COACH_SESSION_FORMATS[0],
    coachingCategory: 'Technical & Tactical',
    area: 'Navrangpura',
    address: '',
    experienceYears: 6,
    monthlyFee: 1800,
    qualifications: '',
    specialisationsText: 'First-Touch Mastery, Finishing & Agility',
    programmesText: '1-on-1 Skill Clinic, Position Conditioning',
    languagesSpoken: ['English', 'Hindi', 'Gujarati'],
    ageGroups: ['U-14', 'U-16', 'U-18'],
    experienceLevelsServed: ['Beginner', 'Intermediate'],
    skillLevelsServed: ['Developing', 'Club Level'],
    timings: ['Early Morning (5:30–8:00 AM)', 'Evening (4:30–7:00 PM)'],
    contactPhone: '',
    contactEmail: firebaseUser?.email || '',
    photoUrl: '',
    websiteUrl: '',
    description: '',
  });
  const [coachErrors, setCoachErrors] = useState<Record<string, string>>({});

  const toggleInArray = (list: string[], value: string): string[] =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const handleAcademySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSubmitError('');
    setReceipt(null);

    const validation = validateAcademyRegistration(academyForm);
    setAcademyErrors(validation.errors);
    if (!validation.valid) {
      setSubmitError(validation.firstError || 'Please correct the highlighted academy fields.');
      return;
    }

    setBusy(true);
    try {
      const id = await createCoachOrAcademy(firebaseUser.uid, {
        listingType: 'academy',
        name: academyForm.academyName.trim(),
        headCoachName: academyForm.headCoachName.trim(),
        coachCount: academyForm.coachCount,
        sport: academyForm.sport,
        coachingCategory: academyForm.coachingCategory,
        area: academyForm.area,
        address: academyForm.address.trim(),
        experienceYears: academyForm.experienceYears,
        monthlyFee: academyForm.monthlyFee,
        qualifications: academyForm.qualifications.trim(),
        programmes: parseCommaList(academyForm.programmesText, 10),
        facilitiesAvailable: parseCommaList(academyForm.facilitiesText, 10),
        specialisations: parseCommaList(academyForm.specialisationsText, 10),
        ageGroups: academyForm.ageGroups,
        experienceLevelsServed: academyForm.experienceLevelsServed,
        skillLevelsServed: academyForm.skillLevelsServed,
        timings: academyForm.timings,
        contactPhone: academyForm.contactPhone.trim(),
        contactEmail: academyForm.contactEmail.trim(),
        photoUrl: academyForm.photoUrl.trim(),
        websiteUrl: academyForm.websiteUrl.trim(),
        description: academyForm.description.trim(),
      });

      const createdReceipt: SubmissionReceipt = {
        id,
        name: academyForm.academyName.trim(),
        listingType: 'academy',
        sport: academyForm.sport,
        area: academyForm.area,
      };
      setReceipt(createdReceipt);
      setAcademyErrors({});
      setAcademyForm((prev) => ({
        ...prev,
        academyName: '',
        headCoachName: '',
        address: '',
        qualifications: '',
        description: '',
        photoUrl: '',
        websiteUrl: '',
      }));
      showToast(
        'success',
        'Sports Academy submitted! Marked as Pending Verification (not publicly listed until Admin approval).'
      );
      onSubmitted?.(createdReceipt);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to submit academy registration.';
      setSubmitError(msg);
      showToast('error', msg);
    } finally {
      setBusy(false);
    }
  };

  const handleCoachSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSubmitError('');
    setReceipt(null);

    const validation = validateCoachRegistration(coachForm);
    setCoachErrors(validation.errors);
    if (!validation.valid) {
      setSubmitError(validation.firstError || 'Please correct the highlighted coach fields.');
      return;
    }

    setBusy(true);
    try {
      const id = await createCoachOrAcademy(firebaseUser.uid, {
        listingType: 'coach',
        name: coachForm.fullName.trim(),
        sport: coachForm.sport,
        sessionFormat: coachForm.sessionFormat,
        coachingCategory: coachForm.coachingCategory,
        area: coachForm.area,
        address: coachForm.address.trim(),
        experienceYears: coachForm.experienceYears,
        monthlyFee: coachForm.monthlyFee,
        qualifications: coachForm.qualifications.trim(),
        specialisations: parseCommaList(coachForm.specialisationsText, 10),
        programmes: parseCommaList(coachForm.programmesText, 10),
        languagesSpoken: coachForm.languagesSpoken,
        ageGroups: coachForm.ageGroups,
        experienceLevelsServed: coachForm.experienceLevelsServed,
        skillLevelsServed: coachForm.skillLevelsServed,
        timings: coachForm.timings,
        contactPhone: coachForm.contactPhone.trim(),
        contactEmail: coachForm.contactEmail.trim(),
        photoUrl: coachForm.photoUrl.trim(),
        websiteUrl: coachForm.websiteUrl.trim(),
        description: coachForm.description.trim(),
      });

      const createdReceipt: SubmissionReceipt = {
        id,
        name: coachForm.fullName.trim(),
        listingType: 'coach',
        sport: coachForm.sport,
        area: coachForm.area,
      };
      setReceipt(createdReceipt);
      setCoachErrors({});
      setCoachForm((prev) => ({
        ...prev,
        fullName: '',
        address: '',
        qualifications: '',
        description: '',
        photoUrl: '',
        websiteUrl: '',
      }));
      showToast(
        'success',
        'Individual Coach registration submitted! Marked as Pending Verification (not publicly listed until Admin approval).'
      );
      onSubmitted?.(createdReceipt);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to submit coach registration.';
      setSubmitError(msg);
      showToast('error', msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Form Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setFormTab('academy');
            setSubmitError('');
          }}
          className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
            formTab === 'academy'
              ? 'bg-[#0B162C] text-white border-[#0B162C]'
              : 'bg-white text-[#0B162C] border-slate-200 hover:border-slate-300'
          }`}
        >
          <Building2
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              formTab === 'academy' ? 'text-[#00E676]' : 'text-[#047857]'
            }`}
          />
          <div>
            <p className="text-sm font-bold">1. Sports Academy Registration</p>
            <p
              className={`mt-1 text-xs leading-relaxed ${
                formTab === 'academy' ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              For registered Football or Athletics academies with multi-coach staff, grounds, and structured youth squads.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setFormTab('coach');
            setSubmitError('');
          }}
          className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
            formTab === 'coach'
              ? 'bg-[#0B162C] text-white border-[#0B162C]'
              : 'bg-white text-[#0B162C] border-slate-200 hover:border-slate-300'
          }`}
        >
          <UserCheck
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              formTab === 'coach' ? 'text-[#00E676]' : 'text-[#047857]'
            }`}
          />
          <div>
            <p className="text-sm font-bold">2. Individual Coach Registration</p>
            <p
              className={`mt-1 text-xs leading-relaxed ${
                formTab === 'coach' ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              For independent Football or Athletics coaches offering 1-on-1 training, small-group clinics, or specialist drills.
            </p>
          </div>
        </button>
      </div>

      {/* Security & Verification Notice */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700">
        <div className="flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-[#0B162C]">Admin Verification Gate &amp; Privacy:</strong> Every registration is stored as a separate live record marked{' '}
            <span className="font-semibold text-amber-800">Pending Verification</span>. Pending submissions and your contact information are{' '}
            <strong className="text-[#0B162C]">never auto-published</strong> or exposed publicly — only an authorised administrator can approve and publish listings. Demo records remain strictly isolated.
          </p>
        </div>
      </div>

      {/* Success Card */}
      {receipt && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-300 rounded-xl p-5 space-y-2.5 text-emerald-950"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#047857] shrink-0" />
              <h3 className="text-sm font-bold">
                Registration Submitted — Marked as Pending Verification
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border border-amber-300 bg-amber-100 text-amber-950 text-[11px] font-bold">
              <Clock className="w-3 h-3" />
              <span>Pending Verification · Not Published</span>
            </span>
          </div>
          <p className="text-xs leading-relaxed">
            <strong>{receipt.name}</strong> ({receipt.listingType === 'academy' ? 'Sports Academy' : 'Individual Coach'} · {receipt.sport} · {receipt.area}) has been securely saved to Cloud Firestore (<code className="bg-white/80 px-1 rounded">dataType: LIVE</code>). It will remain hidden from public directories until reviewed and approved by a SportBridge AI administrator.
          </p>
        </div>
      )}

      {/* Validation Error Banner */}
      {submitError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Please fix the form errors before submitting:</p>
            <p className="mt-0.5">{submitError}</p>
          </div>
        </div>
      )}

      {/* FORM 1: SPORTS ACADEMY REGISTRATION */}
      {formTab === 'academy' && (
        <form
          onSubmit={handleAcademySubmit}
          noValidate
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-[#0B162C] flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#047857]" />
                <span>Sports Academy Registration Form</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Register an Ahmedabad Football or Athletics training academy for administrator verification.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
              <ShieldCheck className="w-3.5 h-3.5 text-[#047857]" />
              <span>LIVE · Admin Review Required</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sports Academy Name *
              </label>
              <input
                type="text"
                value={academyForm.academyName}
                onChange={(e) => setAcademyForm({ ...academyForm, academyName: e.target.value })}
                placeholder="e.g., Navrangpura Youth Football Academy"
                className={`w-full px-3 py-2 text-sm border rounded-lg ${
                  academyErrors.academyName ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {academyErrors.academyName && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.academyName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Head Coach / Academy Director Name *
              </label>
              <input
                type="text"
                value={academyForm.headCoachName}
                onChange={(e) => setAcademyForm({ ...academyForm, headCoachName: e.target.value })}
                placeholder="e.g., Coach Rajesh Parmar"
                className={`w-full px-3 py-2 text-sm border rounded-lg ${
                  academyErrors.headCoachName ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {academyErrors.headCoachName && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.headCoachName}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Sport *</label>
              <select
                value={academyForm.sport}
                onChange={(e) => setAcademyForm({ ...academyForm, sport: e.target.value as SportType })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {SPORTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ahmedabad Locality *
              </label>
              <select
                value={academyForm.area}
                onChange={(e) => setAcademyForm({ ...academyForm, area: e.target.value })}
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
                Coaching Category *
              </label>
              <select
                value={academyForm.coachingCategory}
                onChange={(e) =>
                  setAcademyForm({ ...academyForm, coachingCategory: e.target.value as CoachingCategory })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {COACHING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Coaching Staff Size *
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={academyForm.coachCount}
                onChange={(e) =>
                  setAcademyForm({ ...academyForm, coachCount: Number(e.target.value) })
                }
                className={`w-full px-3 py-2 text-sm border rounded-lg tabular-nums ${
                  academyErrors.coachCount ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {academyErrors.coachCount && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.coachCount}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Monthly Fee (₹ INR) *
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                value={academyForm.monthlyFee}
                onChange={(e) =>
                  setAcademyForm({ ...academyForm, monthlyFee: Number(e.target.value) })
                }
                className={`w-full px-3 py-2 text-sm border rounded-lg tabular-nums ${
                  academyErrors.monthlyFee ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {academyErrors.monthlyFee && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.monthlyFee}</p>
              )}
            </div>

            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Years Established *
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={academyForm.experienceYears}
                onChange={(e) =>
                  setAcademyForm({ ...academyForm, experienceYears: Number(e.target.value) })
                }
                className={`w-full px-3 py-2 text-sm border rounded-lg tabular-nums ${
                  academyErrors.experienceYears ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {academyErrors.experienceYears && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.experienceYears}</p>
              )}
            </div>

            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Venue Street Address *
              </label>
              <input
                type="text"
                value={academyForm.address}
                onChange={(e) => setAcademyForm({ ...academyForm, address: e.target.value })}
                placeholder="Ground / complex address, Ahmedabad"
                className={`w-full px-3 py-2 text-sm border rounded-lg ${
                  academyErrors.address ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {academyErrors.address && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.address}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Academy Accreditations &amp; Coach Licenses *
              </label>
              <input
                type="text"
                value={academyForm.qualifications}
                onChange={(e) =>
                  setAcademyForm({ ...academyForm, qualifications: e.target.value })
                }
                placeholder="e.g., AIFF 2-Star Accredited, GSFA Affiliated, NIS Certified Panel"
                className={`w-full px-3 py-2 text-sm border rounded-lg ${
                  academyErrors.qualifications ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {academyErrors.qualifications && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.qualifications}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Training Ground &amp; Facilities Available (comma separated) *
              </label>
              <input
                type="text"
                value={academyForm.facilitiesText}
                onChange={(e) =>
                  setAcademyForm({ ...academyForm, facilitiesText: e.target.value })
                }
                placeholder="e.g., Floodlit 11v11 Turf, Strength Zone, Changing Rooms"
                className={`w-full px-3 py-2 text-sm border rounded-lg ${
                  academyErrors.facilitiesText ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {academyErrors.facilitiesText && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.facilitiesText}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Training Programmes (comma separated) *
              </label>
              <input
                type="text"
                value={academyForm.programmesText}
                onChange={(e) =>
                  setAcademyForm({ ...academyForm, programmesText: e.target.value })
                }
                placeholder="e.g., U-14 Youth League Squad, Weekend Grassroots Batch"
                className={`w-full px-3 py-2 text-sm border rounded-lg ${
                  academyErrors.programmesText ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {academyErrors.programmesText && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.programmesText}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Focus Specialisations (comma separated)
              </label>
              <input
                type="text"
                value={academyForm.specialisationsText}
                onChange={(e) =>
                  setAcademyForm({ ...academyForm, specialisationsText: e.target.value })
                }
                placeholder="e.g., Youth Tactical Play, Goalkeeper Clinic"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Multi-select Chips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Age Groups Served *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AGE_GROUPS.map((ag) => (
                  <button
                    key={ag}
                    type="button"
                    onClick={() =>
                      setAcademyForm({
                        ...academyForm,
                        ageGroups: toggleInArray(academyForm.ageGroups, ag),
                      })
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      academyForm.ageGroups.includes(ag)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {ag}
                  </button>
                ))}
              </div>
              {academyErrors.ageGroups && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.ageGroups}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Athlete Experience Levels *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() =>
                      setAcademyForm({
                        ...academyForm,
                        experienceLevelsServed: toggleInArray(
                          academyForm.experienceLevelsServed,
                          lvl
                        ),
                      })
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      academyForm.experienceLevelsServed.includes(lvl)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              {academyErrors.experienceLevelsServed && (
                <p className="mt-1 text-[11px] text-rose-700">
                  {academyErrors.experienceLevelsServed}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Skill Levels Served *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SKILL_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() =>
                      setAcademyForm({
                        ...academyForm,
                        skillLevelsServed: toggleInArray(academyForm.skillLevelsServed, lvl),
                      })
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      academyForm.skillLevelsServed.includes(lvl)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              {academyErrors.skillLevelsServed && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.skillLevelsServed}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Training Batch Timings *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TIMING_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() =>
                      setAcademyForm({
                        ...academyForm,
                        timings: toggleInArray(academyForm.timings, slot),
                      })
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      academyForm.timings.includes(slot)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
              {academyErrors.timings && (
                <p className="mt-1 text-[11px] text-rose-700">{academyErrors.timings}</p>
              )}
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-3">
            <p className="text-xs font-bold text-[#0B162C]">
              Official Academy Contact &amp; Verification Details (Private until Admin Approved)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Phone Number *
                </label>
                <input
                  type="tel"
                  value={academyForm.contactPhone}
                  onChange={(e) =>
                    setAcademyForm({ ...academyForm, contactPhone: e.target.value })
                  }
                  placeholder="+91 98XXX XXXXX"
                  className={`w-full px-3 py-2 text-sm border rounded-lg bg-white ${
                    academyErrors.contactPhone ? 'border-rose-400' : 'border-slate-300'
                  }`}
                />
                {academyErrors.contactPhone && (
                  <p className="mt-1 text-[11px] text-rose-700">{academyErrors.contactPhone}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Academy Email *
                </label>
                <input
                  type="email"
                  value={academyForm.contactEmail}
                  onChange={(e) =>
                    setAcademyForm({ ...academyForm, contactEmail: e.target.value })
                  }
                  placeholder="admissions@academy.in"
                  className={`w-full px-3 py-2 text-sm border rounded-lg bg-white ${
                    academyErrors.contactEmail ? 'border-rose-400' : 'border-slate-300'
                  }`}
                />
                {academyErrors.contactEmail && (
                  <p className="mt-1 text-[11px] text-rose-700">{academyErrors.contactEmail}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Academy Website URL (optional)
                </label>
                <input
                  type="url"
                  value={academyForm.websiteUrl}
                  onChange={(e) =>
                    setAcademyForm({ ...academyForm, websiteUrl: e.target.value })
                  }
                  placeholder="https://..."
                  className={`w-full px-3 py-2 text-sm border rounded-lg bg-white ${
                    academyErrors.websiteUrl ? 'border-rose-400' : 'border-slate-300'
                  }`}
                />
                {academyErrors.websiteUrl && (
                  <p className="mt-1 text-[11px] text-rose-700">{academyErrors.websiteUrl}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Facility / Academy Photo URL (optional)
                </label>
                <input
                  type="url"
                  value={academyForm.photoUrl}
                  onChange={(e) => setAcademyForm({ ...academyForm, photoUrl: e.target.value })}
                  placeholder="https://..."
                  className={`w-full px-3 py-2 text-sm border rounded-lg bg-white ${
                    academyErrors.photoUrl ? 'border-rose-400' : 'border-slate-300'
                  }`}
                />
                {academyErrors.photoUrl && (
                  <p className="mt-1 text-[11px] text-rose-700">{academyErrors.photoUrl}</p>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Academy Overview, Coaching Pathway &amp; Trial Policy *
            </label>
            <textarea
              rows={3}
              value={academyForm.description}
              onChange={(e) => setAcademyForm({ ...academyForm, description: e.target.value })}
              placeholder="Describe your curriculum, coaching panel, match exposure, scholarship policy, and trial timings..."
              className={`w-full px-3 py-2 text-sm border rounded-lg ${
                academyErrors.description ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
              }`}
            />
            {academyErrors.description && (
              <p className="mt-1 text-[11px] text-rose-700">{academyErrors.description}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-[#0B162C] text-white text-sm font-bold rounded-lg hover:bg-[#132240] disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Saving Academy Submission...' : 'Submit Sports Academy for Pending Verification'}
          </button>
        </form>
      )}

      {/* FORM 2: INDIVIDUAL COACH REGISTRATION */}
      {formTab === 'coach' && (
        <form
          onSubmit={handleCoachSubmit}
          noValidate
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-[#0B162C] flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#047857]" />
                <span>Individual Coach Registration Form</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Register an independent Football or Athletics coach profile for administrator verification.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
              <ShieldCheck className="w-3.5 h-3.5 text-[#047857]" />
              <span>LIVE · Admin Review Required</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Coach Full Name *
              </label>
              <input
                type="text"
                value={coachForm.fullName}
                onChange={(e) => setCoachForm({ ...coachForm, fullName: e.target.value })}
                placeholder="e.g., Coach Meera Solanki"
                className={`w-full px-3 py-2 text-sm border rounded-lg ${
                  coachErrors.fullName ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {coachErrors.fullName && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.fullName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary Coaching Delivery Format *
              </label>
              <select
                value={coachForm.sessionFormat}
                onChange={(e) => setCoachForm({ ...coachForm, sessionFormat: e.target.value })}
                className={`w-full px-3 py-2 text-sm border rounded-lg bg-white ${
                  coachErrors.sessionFormat ? 'border-rose-400' : 'border-slate-300'
                }`}
              >
                {COACH_SESSION_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>
              {coachErrors.sessionFormat && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.sessionFormat}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sport *</label>
              <select
                value={coachForm.sport}
                onChange={(e) => setCoachForm({ ...coachForm, sport: e.target.value as SportType })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {SPORTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary Ahmedabad Locality *
              </label>
              <select
                value={coachForm.area}
                onChange={(e) => setCoachForm({ ...coachForm, area: e.target.value })}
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
                Coaching Category *
              </label>
              <select
                value={coachForm.coachingCategory}
                onChange={(e) =>
                  setCoachForm({ ...coachForm, coachingCategory: e.target.value as CoachingCategory })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {COACHING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Monthly Coaching Fee (₹ INR) *
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                value={coachForm.monthlyFee}
                onChange={(e) =>
                  setCoachForm({ ...coachForm, monthlyFee: Number(e.target.value) })
                }
                className={`w-full px-3 py-2 text-sm border rounded-lg tabular-nums ${
                  coachErrors.monthlyFee ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {coachErrors.monthlyFee && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.monthlyFee}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Coaching Experience (Years) *
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={coachForm.experienceYears}
                onChange={(e) =>
                  setCoachForm({ ...coachForm, experienceYears: Number(e.target.value) })
                }
                className={`w-full px-3 py-2 text-sm border rounded-lg tabular-nums ${
                  coachErrors.experienceYears ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {coachErrors.experienceYears && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.experienceYears}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Training Ground / Area Landmark
              </label>
              <input
                type="text"
                value={coachForm.address}
                onChange={(e) => setCoachForm({ ...coachForm, address: e.target.value })}
                placeholder="e.g., University Track / Bopal Turf"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Licenses, Certifications &amp; Playing Background *
              </label>
              <input
                type="text"
                value={coachForm.qualifications}
                onChange={(e) => setCoachForm({ ...coachForm, qualifications: e.target.value })}
                placeholder="e.g., AIFF C-License / NIS Diploma in Sprint & Hurdles"
                className={`w-full px-3 py-2 text-sm border rounded-lg ${
                  coachErrors.qualifications ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {coachErrors.qualifications && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.qualifications}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Technical Specialisations (comma separated) *
              </label>
              <input
                type="text"
                value={coachForm.specialisationsText}
                onChange={(e) =>
                  setCoachForm({ ...coachForm, specialisationsText: e.target.value })
                }
                placeholder="e.g., Block Starts, Biomechanics, Wing Play"
                className={`w-full px-3 py-2 text-sm border rounded-lg ${
                  coachErrors.specialisationsText ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {coachErrors.specialisationsText && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.specialisationsText}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Coaching Programmes Offered (comma separated) *
              </label>
              <input
                type="text"
                value={coachForm.programmesText}
                onChange={(e) => setCoachForm({ ...coachForm, programmesText: e.target.value })}
                placeholder="e.g., 1-on-1 Sprint Mechanics, Match Preparation"
                className={`w-full px-3 py-2 text-sm border rounded-lg ${
                  coachErrors.programmesText ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {coachErrors.programmesText && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.programmesText}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Languages Spoken *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {COACH_LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() =>
                      setCoachForm({
                        ...coachForm,
                        languagesSpoken: toggleInArray(coachForm.languagesSpoken, lang),
                      })
                    }
                    className={`px-3 py-1.5 text-xs rounded-md border cursor-pointer ${
                      coachForm.languagesSpoken.includes(lang)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
              {coachErrors.languagesSpoken && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.languagesSpoken}</p>
              )}
            </div>
          </div>

          {/* Multi-select Chips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Age Groups Coached *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AGE_GROUPS.map((ag) => (
                  <button
                    key={ag}
                    type="button"
                    onClick={() =>
                      setCoachForm({
                        ...coachForm,
                        ageGroups: toggleInArray(coachForm.ageGroups, ag),
                      })
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      coachForm.ageGroups.includes(ag)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {ag}
                  </button>
                ))}
              </div>
              {coachErrors.ageGroups && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.ageGroups}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Athlete Experience Levels *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() =>
                      setCoachForm({
                        ...coachForm,
                        experienceLevelsServed: toggleInArray(coachForm.experienceLevelsServed, lvl),
                      })
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      coachForm.experienceLevelsServed.includes(lvl)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              {coachErrors.experienceLevelsServed && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.experienceLevelsServed}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Skill Levels Served *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SKILL_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() =>
                      setCoachForm({
                        ...coachForm,
                        skillLevelsServed: toggleInArray(coachForm.skillLevelsServed, lvl),
                      })
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      coachForm.skillLevelsServed.includes(lvl)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              {coachErrors.skillLevelsServed && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.skillLevelsServed}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Available Coaching Slots *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TIMING_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() =>
                      setCoachForm({
                        ...coachForm,
                        timings: toggleInArray(coachForm.timings, slot),
                      })
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      coachForm.timings.includes(slot)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
              {coachErrors.timings && (
                <p className="mt-1 text-[11px] text-rose-700">{coachErrors.timings}</p>
              )}
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-3">
            <p className="text-xs font-bold text-[#0B162C]">
              Coach Contact &amp; Verification Info (Private until Admin Approved)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone Number *
                </label>
                <input
                  type="tel"
                  value={coachForm.contactPhone}
                  onChange={(e) => setCoachForm({ ...coachForm, contactPhone: e.target.value })}
                  placeholder="+91 98XXX XXXXX"
                  className={`w-full px-3 py-2 text-sm border rounded-lg bg-white ${
                    coachErrors.contactPhone ? 'border-rose-400' : 'border-slate-300'
                  }`}
                />
                {coachErrors.contactPhone && (
                  <p className="mt-1 text-[11px] text-rose-700">{coachErrors.contactPhone}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Email *
                </label>
                <input
                  type="email"
                  value={coachForm.contactEmail}
                  onChange={(e) => setCoachForm({ ...coachForm, contactEmail: e.target.value })}
                  placeholder="coach@domain.in"
                  className={`w-full px-3 py-2 text-sm border rounded-lg bg-white ${
                    coachErrors.contactEmail ? 'border-rose-400' : 'border-slate-300'
                  }`}
                />
                {coachErrors.contactEmail && (
                  <p className="mt-1 text-[11px] text-rose-700">{coachErrors.contactEmail}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Coaching Portfolio / LinkedIn URL (optional)
                </label>
                <input
                  type="url"
                  value={coachForm.websiteUrl}
                  onChange={(e) => setCoachForm({ ...coachForm, websiteUrl: e.target.value })}
                  placeholder="https://..."
                  className={`w-full px-3 py-2 text-sm border rounded-lg bg-white ${
                    coachErrors.websiteUrl ? 'border-rose-400' : 'border-slate-300'
                  }`}
                />
                {coachErrors.websiteUrl && (
                  <p className="mt-1 text-[11px] text-rose-700">{coachErrors.websiteUrl}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Coach Profile Photo URL (optional)
                </label>
                <input
                  type="url"
                  value={coachForm.photoUrl}
                  onChange={(e) => setCoachForm({ ...coachForm, photoUrl: e.target.value })}
                  placeholder="https://..."
                  className={`w-full px-3 py-2 text-sm border rounded-lg bg-white ${
                    coachErrors.photoUrl ? 'border-rose-400' : 'border-slate-300'
                  }`}
                />
                {coachErrors.photoUrl && (
                  <p className="mt-1 text-[11px] text-rose-700">{coachErrors.photoUrl}</p>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Coaching Methodology, Athlete Outcomes &amp; Overview *
            </label>
            <textarea
              rows={3}
              value={coachForm.description}
              onChange={(e) => setCoachForm({ ...coachForm, description: e.target.value })}
              placeholder="Describe your coaching approach, weekly session structure, athlete progression, and trial availability..."
              className={`w-full px-3 py-2 text-sm border rounded-lg ${
                coachErrors.description ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
              }`}
            />
            {coachErrors.description && (
              <p className="mt-1 text-[11px] text-rose-700">{coachErrors.description}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-[#0B162C] text-white text-sm font-bold rounded-lg hover:bg-[#132240] disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Saving Coach Submission...' : 'Submit Individual Coach for Pending Verification'}
          </button>
        </form>
      )}
    </div>
  );
}
