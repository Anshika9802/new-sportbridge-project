import React, { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, ExternalLink, Lock, PlusCircle, UserCheck } from 'lucide-react';
import { VerificationBadge } from '../components/VerificationBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SUBSCRIPTION_PLANS } from '../data/demoCatalog';
import {
  createCoachOrAcademy,
  createFacility,
  createOpportunity,
  getSharedAthleteProfilesForIds,
  replyToEnquiry,
  saveSubscriptionIntent,
} from '../services/firestoreService';
import {
  AGE_GROUPS,
  AHMEDABAD_AREAS,
  COACHING_CATEGORIES,
  EXPERIENCE_LEVELS,
  FACILITY_TYPES,
  OPPORTUNITY_CATEGORIES,
  SKILL_LEVELS,
  SPORTS,
  TIMING_SLOTS,
  type CoachOrAcademy,
  type CoachingCategory,
  type Enquiry,
  type Facility,
  type FacilitySportType,
  type FacilityType,
  type OpportunityCategory,
  type SharedAthleteProfile,
  type SportType,
  type SubscriptionIntent,
} from '../types/sportbridge';

interface PartnerDashboardPageProps {
  myCoaches: CoachOrAcademy[];
  myFacilities: Facility[];
  incomingEnquiries: Enquiry[];
  mySubscriptions: SubscriptionIntent[];
}

function isValidOptionalUrl(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  return /^https?:\/\/.+/i.test(v);
}

export function PartnerDashboardPage({
  myCoaches,
  myFacilities,
  incomingEnquiries,
  mySubscriptions,
}: PartnerDashboardPageProps) {
  const { firebaseUser, userAccount } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'coaching' | 'facility' | 'opportunity' | 'enquiries' | 'plans'>(
    userAccount?.role === 'facility_owner' ? 'facility' : 'coaching'
  );

  // Coach / Academy creation state
  const [listingType, setListingType] = useState<'coach' | 'academy'>(
    userAccount?.role === 'academy' ? 'academy' : 'coach'
  );
  const [coachName, setCoachName] = useState('');
  const [coachSport, setCoachSport] = useState<SportType>('Football');
  const [coachingCategory, setCoachingCategory] = useState<CoachingCategory>('Technical & Tactical');
  const [coachArea, setCoachArea] = useState<string>('Navrangpura');
  const [coachAddress, setCoachAddress] = useState('');
  const [experienceYears, setExperienceYears] = useState(5);
  const [selectedExpLevels, setSelectedExpLevels] = useState<string[]>(['Beginner', 'Intermediate']);
  const [selectedAgeGroups, setSelectedAgeGroups] = useState<string[]>(['U-14', 'U-16', 'U-18']);
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['Developing', 'Club Level']);
  const [qualifications, setQualifications] = useState('');
  const [programmesText, setProgrammesText] = useState('Foundation Ball Mastery, Evening Tactical Batch');
  const [monthlyFee, setMonthlyFee] = useState(1800);
  const [selectedTimings, setSelectedTimings] = useState<string[]>(['Evening (4:30–7:00 PM)']);
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState(firebaseUser?.email || '');
  const [photoUrl, setPhotoUrl] = useState('');
  const [description, setDescription] = useState('');

  // Facility creation state
  const [facName, setFacName] = useState('');
  const [facSport, setFacSport] = useState<FacilitySportType>('Football');
  const [facType, setFacType] = useState<FacilityType>('Football Turf');
  const [facArea, setFacArea] = useState<string>('SG Highway');
  const [facAddress, setFacAddress] = useState('');
  const [facAmenities, setFacAmenities] = useState('Floodlights, Drinking Water, Changing Room');
  const [facPricingLabel, setFacPricingLabel] = useState('₹1,000 / month pass');
  const [facPriceAmount, setFacPriceAmount] = useState(1000);
  const [facTimings, setFacTimings] = useState('6:00 AM – 9:30 PM');
  const [facContact, setFacContact] = useState('');
  const [facPhoto, setFacPhoto] = useState('');
  const [facDesc, setFacDesc] = useState('');

  // Opportunity creation state
  const [oppName, setOppName] = useState('');
  const [oppSport, setOppSport] = useState<SportType>('Football');
  const [oppCat, setOppCat] = useState<OpportunityCategory>('Trial');
  const [oppOrganiser, setOppOrganiser] = useState('');
  const [oppArea, setOppArea] = useState<string>('Navrangpura');
  const [oppVenue, setOppVenue] = useState('');
  const [oppDate, setOppDate] = useState('2027-01-25');
  const [oppDeadline, setOppDeadline] = useState('2027-01-18');
  const [oppEligibility, setOppEligibility] = useState('');
  const [oppFees, setOppFees] = useState('Free Entry');
  const [oppFeeAmount, setOppFeeAmount] = useState(0);
  const [oppInstructions, setOppInstructions] = useState('');

  // Reply & shared athlete card state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [sharedAthletes, setSharedAthletes] = useState<Record<string, SharedAthleteProfile | null>>({});

  useEffect(() => {
    let active = true;
    if (incomingEnquiries.length === 0) {
      setSharedAthletes({});
      return;
    }
    getSharedAthleteProfilesForIds(incomingEnquiries.map((e) => e.athleteId)).then((profiles) => {
      if (active) setSharedAthletes(profiles);
    });
    return () => {
      active = false;
    };
  }, [incomingEnquiries]);

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const toggleItem = (list: string[], val: string, setter: (v: string[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleCreateCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setMsg('');
    setErr('');

    if (coachName.trim().length < 3) {
      setErr('Coach or academy name must be at least 3 characters.');
      return;
    }
    if (contactPhone.trim().length < 7) {
      setErr('Please enter a valid contact phone number.');
      return;
    }
    if (!isValidOptionalUrl(photoUrl)) {
      setErr('Photo URL must begin with http:// or https://.');
      return;
    }

    setBusy(true);
    try {
      await createCoachOrAcademy(firebaseUser.uid, {
        listingType,
        name: coachName,
        sport: coachSport,
        coachingCategory,
        area: coachArea,
        address: coachAddress,
        experienceYears,
        experienceLevelsServed: selectedExpLevels.length ? selectedExpLevels : ['Beginner'],
        ageGroups: selectedAgeGroups.length ? selectedAgeGroups : ['U-16'],
        skillLevelsServed: selectedSkills.length ? selectedSkills : ['Developing'],
        qualifications,
        programmes: programmesText.split(',').map((s) => s.trim()).filter(Boolean),
        monthlyFee,
        timings: selectedTimings.length ? selectedTimings : ['Evening (4:30–7:00 PM)'],
        contactPhone,
        contactEmail,
        photoUrl,
        description,
      });
      setCoachName('');
      setQualifications('');
      setDescription('');
      const successText = 'Coaching / Academy listing submitted. Status: Unverified · Pending Admin Review.';
      setMsg(successText);
      showToast('success', successText);
    } catch (error) {
      const errText = error instanceof Error ? error.message : 'Unable to save listing.';
      setErr(errText);
      showToast('error', errText);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setMsg('');
    setErr('');

    if (!isValidOptionalUrl(facPhoto)) {
      setErr('Facility photo URL must begin with http:// or https://.');
      return;
    }

    setBusy(true);
    try {
      await createFacility(firebaseUser.uid, {
        name: facName,
        sport: facSport,
        facilityType: facType,
        area: facArea,
        address: facAddress,
        amenities: facAmenities.split(',').map((s) => s.trim()).filter(Boolean),
        pricingLabel: facPricingLabel,
        priceAmount: facPriceAmount,
        timings: facTimings,
        contactInfo: facContact,
        photoUrl: facPhoto,
        description: facDesc,
      });
      setFacName('');
      setFacAddress('');
      setFacDesc('');
      const successText = 'Sports facility submitted. Status: Unverified · Pending Admin Review.';
      setMsg(successText);
      showToast('success', successText);
    } catch (error) {
      const errText = error instanceof Error ? error.message : 'Unable to submit facility.';
      setErr(errText);
      showToast('error', errText);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setMsg('');
    setErr('');

    if (oppDeadline > oppDate) {
      setErr('Registration deadline should be on or before the event date.');
      return;
    }

    setBusy(true);
    try {
      await createOpportunity(firebaseUser.uid, {
        eventName: oppName,
        sport: oppSport,
        category: oppCat,
        organiser: oppOrganiser,
        area: oppArea,
        venue: oppVenue,
        eventDate: oppDate,
        registrationDeadline: oppDeadline,
        eligibility: oppEligibility,
        fees: oppFees,
        feeAmount: oppFeeAmount,
        applicationInstructions: oppInstructions,
      });
      setOppName('');
      setOppEligibility('');
      setOppInstructions('');
      const successText = 'Opportunity submitted. Status: Unverified · Pending Admin Review.';
      setMsg(successText);
      showToast('success', successText);
    } catch (error) {
      const errText = error instanceof Error ? error.message : 'Unable to submit opportunity.';
      setErr(errText);
      showToast('error', errText);
    } finally {
      setBusy(false);
    }
  };

  const handleSendReply = async (enquiryId: string) => {
    const reply = (replyDrafts[enquiryId] || '').trim();
    if (reply.length < 3) {
      setErr('Please enter a meaningful reply before sending.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      await replyToEnquiry(enquiryId, reply);
      setMsg('Reply sent to athlete.');
      showToast('success', 'Reply delivered to athlete.');
    } catch (error) {
      const errText = error instanceof Error ? error.message : 'Unable to send reply.';
      setErr(errText);
      showToast('error', errText);
    } finally {
      setBusy(false);
    }
  };

  const handleSelectPlan = async (planId: SubscriptionIntent['planId'], priceInr: number) => {
    if (!firebaseUser) return;
    const targetListingId = myCoaches[0]?.id || myFacilities[0]?.id || 'account_level_intent';
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      await saveSubscriptionIntent({
        ownerId: firebaseUser.uid,
        listingId: targetListingId,
        planId,
        monthlyPriceInr: priceInr,
      });
      const successText = `Saved "${planId}" tier preference. Payment collection remains inactive until payment gateway integration is enabled.`;
      setMsg(successText);
      showToast('success', 'Subscription preference saved.');
    } catch (error) {
      const errText = error instanceof Error ? error.message : 'Could not save subscription preference.';
      setErr(errText);
      showToast('error', errText);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {[
          { id: 'coaching', label: `Coach / Academy (${myCoaches.length})` },
          { id: 'facility', label: `Facilities (${myFacilities.length})` },
          { id: 'opportunity', label: 'Post Opportunity' },
          { id: 'enquiries', label: `Enquiries (${incomingEnquiries.length})` },
          { id: 'plans', label: 'Subscription Tiers' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === tab.id ? 'bg-white text-[#0B162C] shadow-xs' : 'text-slate-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {msg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div role="alert" className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {err}
        </div>
      )}

      {activeTab === 'coaching' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleCreateCoach}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#0B162C] flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-[#047857]" />
              <span>Register Coach or Academy Profile</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                <select
                  value={listingType}
                  onChange={(e) => setListingType(e.target.value as 'coach' | 'academy')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="coach">Independent Coach</option>
                  <option value="academy">Sports Academy</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sport</label>
                <select
                  value={coachSport}
                  onChange={(e) => setCoachSport(e.target.value as SportType)}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Locality</label>
                <select
                  value={coachArea}
                  onChange={(e) => setCoachArea(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {AHMEDABAD_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Coaching Category
              </label>
              <select
                value={coachingCategory}
                onChange={(e) => setCoachingCategory(e.target.value as CoachingCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {COACHING_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Coach / Academy Name
                </label>
                <input
                  type="text"
                  required
                  value={coachName}
                  onChange={(e) => setCoachName(e.target.value)}
                  placeholder="e.g., Ahmedabad Striker Academy"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Street Address
                </label>
                <input
                  type="text"
                  value={coachAddress}
                  onChange={(e) => setCoachAddress(e.target.value)}
                  placeholder="Ground name, landmark, Ahmedabad"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Monthly Fee (₹ INR)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={monthlyFee}
                  onChange={(e) => setMonthlyFee(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Experience (Years)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  max={60}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Qualifications & Certifications
              </label>
              <input
                type="text"
                required
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                placeholder="e.g., AIFF D-License / NIS Diploma in Athletics"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Training Programmes (comma separated)
              </label>
              <input
                type="text"
                required
                value={programmesText}
                onChange={(e) => setProgrammesText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Age Groups Trained
              </label>
              <div className="flex flex-wrap gap-2">
                {AGE_GROUPS.map((ag) => (
                  <button
                    key={ag}
                    type="button"
                    onClick={() => toggleItem(selectedAgeGroups, ag, setSelectedAgeGroups)}
                    className={`px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                      selectedAgeGroups.includes(ag)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {ag}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Athlete Experience Levels Accepted
              </label>
              <div className="flex flex-wrap gap-2">
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => toggleItem(selectedExpLevels, lvl, setSelectedExpLevels)}
                    className={`px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                      selectedExpLevels.includes(lvl)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Skill Levels Served
              </label>
              <div className="flex flex-wrap gap-2">
                {SKILL_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => toggleItem(selectedSkills, lvl, setSelectedSkills)}
                    className={`px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                      selectedSkills.includes(lvl)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Available Batch Timings
              </label>
              <div className="flex flex-wrap gap-2">
                {TIMING_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleItem(selectedTimings, slot, setSelectedTimings)}
                    className={`px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                      selectedTimings.includes(slot)
                        ? 'bg-[#0B162C] text-white border-[#0B162C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="Contact Phone"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="Contact Email"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="Photo URL (optional)"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Training Philosophy & Overview
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Submitting...' : 'Submit Listing for Verification'}
            </button>
          </form>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0B162C]">My Coaching Listings</h3>
            {myCoaches.length === 0 ? (
              <p className="text-xs text-slate-500">No coaching or academy listings submitted yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myCoaches.map((c) => (
                  <div key={c.id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#0B162C]">{c.name}</p>
                      <VerificationBadge status={c.verificationStatus} isSampleDemo={c.isSampleDemo} isDemo={c.isDemo} dataType={c.dataType} compact />
                    </div>
                    <p className="text-xs text-slate-600">
                      {c.sport} · {c.area} · ₹{c.monthlyFee}/mo
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'facility' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleCreateFacility}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#0B162C]">List Ahmedabad Sports Facility</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={facName}
                onChange={(e) => setFacName(e.target.value)}
                placeholder="Facility Name"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={facType}
                onChange={(e) => setFacType(e.target.value as FacilityType)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {FACILITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={facSport}
                onChange={(e) => setFacSport(e.target.value as FacilitySportType)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Football">Football</option>
                <option value="Athletics">Athletics</option>
                <option value="Both">Both</option>
              </select>
              <select
                value={facArea}
                onChange={(e) => setFacArea(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {AHMEDABAD_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                value={facPriceAmount}
                onChange={(e) => setFacPriceAmount(Number(e.target.value))}
                placeholder="Price ₹"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <input
              type="text"
              required
              value={facAddress}
              onChange={(e) => setFacAddress(e.target.value)}
              placeholder="Full Address in Ahmedabad"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={facPricingLabel}
                onChange={(e) => setFacPricingLabel(e.target.value)}
                placeholder="Pricing display (e.g., ₹500 / month pass)"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                value={facTimings}
                onChange={(e) => setFacTimings(e.target.value)}
                placeholder="Operating timings"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <input
              type="text"
              required
              value={facAmenities}
              onChange={(e) => setFacAmenities(e.target.value)}
              placeholder="Amenities (comma separated)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={facContact}
                onChange={(e) => setFacContact(e.target.value)}
                placeholder="Contact Phone or Email"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="url"
                value={facPhoto}
                onChange={(e) => setFacPhoto(e.target.value)}
                placeholder="Facility Photo URL (optional)"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <textarea
              rows={3}
              required
              minLength={10}
              value={facDesc}
              onChange={(e) => setFacDesc(e.target.value)}
              placeholder="Surface quality, track lanes, turf dimensions..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Submitting...' : 'Submit Facility for Verification'}
            </button>
          </form>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0B162C]">My Facilities</h3>
            {myFacilities.length === 0 ? (
              <p className="text-xs text-slate-500">No facilities listed yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myFacilities.map((f) => (
                  <div key={f.id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#0B162C]">{f.name}</p>
                      <VerificationBadge status={f.verificationStatus} isSampleDemo={f.isSampleDemo} isDemo={f.isDemo} dataType={f.dataType} compact />
                    </div>
                    <p className="text-xs text-slate-600">
                      {f.facilityType} · {f.area} · {f.pricingLabel}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'opportunity' && (
        <form
          onSubmit={handleCreateOpportunity}
          className="max-w-3xl bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-[#0B162C]">
            Submit Tournament, Trial, Camp, or Scholarship
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={oppName}
              onChange={(e) => setOppName(e.target.value)}
              placeholder="Event Name"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              value={oppOrganiser}
              onChange={(e) => setOppOrganiser(e.target.value)}
              placeholder="Organiser Name"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={oppSport}
              onChange={(e) => setOppSport(e.target.value as SportType)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {SPORTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={oppCat}
              onChange={(e) => setOppCat(e.target.value as OpportunityCategory)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {OPPORTUNITY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={oppArea}
              onChange={(e) => setOppArea(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {AHMEDABAD_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            value={oppVenue}
            onChange={(e) => setOppVenue(e.target.value)}
            placeholder="Venue in Ahmedabad"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Event Date</label>
              <input
                type="date"
                required
                value={oppDate}
                onChange={(e) => setOppDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Deadline</label>
              <input
                type="date"
                required
                value={oppDeadline}
                onChange={(e) => setOppDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Fee Label</label>
              <input
                type="text"
                required
                value={oppFees}
                onChange={(e) => setOppFees(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Fee ₹</label>
              <input
                type="number"
                min={0}
                value={oppFeeAmount}
                onChange={(e) => setOppFeeAmount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>
          <input
            type="text"
            required
            value={oppEligibility}
            onChange={(e) => setOppEligibility(e.target.value)}
            placeholder="Eligibility (e.g., U-17 Ahmedabad players, age proof required)"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <textarea
            rows={3}
            required
            value={oppInstructions}
            onChange={(e) => setOppInstructions(e.target.value)}
            placeholder="Application instructions and reporting details"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-6 py-2.5 bg-[#0B162C] text-white text-sm font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Submitting...' : 'Submit Opportunity for Verification'}
          </button>
        </form>
      )}

      {activeTab === 'enquiries' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#0B162C]">Incoming Athlete Enquiries</h2>
          {incomingEnquiries.length === 0 ? (
            <p className="text-sm text-slate-500">No athlete enquiries received yet.</p>
          ) : (
            <div className="divide-y divide-slate-200">
              {incomingEnquiries.map((enq) => {
                const sharedProfile = sharedAthletes[enq.athleteId];
                return (
                  <div key={enq.id} className="py-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#0B162C]">
                        {enq.athleteName} · {enq.athleteSport} · {enq.athleteArea}
                      </p>
                      <span className="text-xs font-semibold text-[#047857] capitalize">
                        {enq.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      For: {enq.targetName} · Timing: {enq.preferredTiming}
                    </p>
                    <p className="text-sm text-slate-700">{enq.message}</p>

                    {sharedProfile ? (
                      <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#0B162C]">
                            <UserCheck className="w-3.5 h-3.5 text-[#047857]" />
                            <span>Shared Athlete Development Card</span>
                          </span>
                          <span className="text-slate-500 tabular-nums">
                            Age {sharedProfile.age} · {sharedProfile.experienceLevel} · {sharedProfile.skillLevel}
                          </span>
                        </div>
                        <p className="text-slate-700">
                          <span className="font-semibold text-[#0B162C]">Goals:</span>{' '}
                          {sharedProfile.trainingGoals}
                        </p>
                        {sharedProfile.previousAchievements && (
                          <p className="text-slate-600">
                            <span className="font-semibold text-[#0B162C]">Achievements:</span>{' '}
                            {sharedProfile.previousAchievements}
                          </p>
                        )}
                        {sharedProfile.performanceVideoUrl && (
                          <p className="text-slate-600 flex items-center gap-1.5">
                            <span className="font-semibold text-[#0B162C]">Video:</span>
                            <a
                              href={sharedProfile.performanceVideoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#047857] font-semibold hover:underline"
                            >
                              <span>View Highlights</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                        <Lock className="w-3 h-3" />
                        <span>Athlete profile is set to Private — only enquiry message details are shared.</span>
                      </p>
                    )}

                    {enq.coachReply ? (
                      <p className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg p-2.5">
                        Your reply: {enq.coachReply}
                      </p>
                    ) : (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={replyDrafts[enq.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))
                          }
                          placeholder="Write trial timing or fee response..."
                          className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSendReply(enq.id)}
                          className="px-4 py-1.5 bg-[#0B162C] text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                        >
                          Send Reply
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'plans' && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 flex items-start gap-2.5">
            <CreditCard className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Monetisation Readiness (Payment Collection Inactive):</strong> Athlete accounts remain 100% free. Academy, coach, and partner subscription tiers below record your tier intent in Firestore without collecting payments until a payment gateway is integrated.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {SUBSCRIPTION_PLANS.map((plan) => {
              const activeIntent = mySubscriptions.find((s) => s.planId === plan.id);
              return (
                <div
                  key={plan.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#047857]">{plan.audience}</p>
                    <h3 className="mt-1 text-lg font-bold text-[#0B162C]">{plan.name}</h3>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#0B162C] tabular-nums">
                      ₹{plan.monthlyPriceInr.toLocaleString('en-IN')}
                      <span className="text-xs font-normal text-slate-500">/mo</span>
                    </p>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">{plan.summary}</p>
                    <p className="mt-3 text-xs text-slate-500 border-t border-slate-100 pt-2">
                      {plan.limits}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSelectPlan(plan.id, plan.monthlyPriceInr)}
                    className={`mt-5 w-full py-2 px-3 text-xs font-semibold rounded-lg cursor-pointer ${
                      activeIntent
                        ? 'bg-emerald-50 border border-emerald-300 text-emerald-900'
                        : 'bg-[#0B162C] text-white hover:bg-[#132240]'
                    }`}
                  >
                    {activeIntent ? `Selected (${activeIntent.billingStatus})` : 'Select Tier Preview'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
