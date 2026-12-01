import { useCallback, useEffect, useState } from 'react';
import { Check, Database, RefreshCw, ShieldCheck, Star, X } from 'lucide-react';
import {
  listAllAthleteProfilesAdmin,
  listAllCoachesAdmin,
  listAllFacilitiesAdmin,
  listAllOpportunitiesAdmin,
  listAllReportsAdmin,
  listAllUsersAdmin,
  moderateCoachOrAcademyAdmin,
  moderateFacilityAdmin,
  moderateOpportunityAdmin,
  seedDemoCatalogToFirestore,
  updateReportAdmin,
  updateUserStatusAdmin,
} from '../services/firestoreService';
import type {
  AthleteProfile,
  CoachOrAcademy,
  Facility,
  Opportunity,
  Report,
  UserAccount,
  UserRole,
} from '../types/sportbridge';

export function AdminDashboardPage() {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [athletes, setAthletes] = useState<AthleteProfile[]>([]);
  const [coaches, setCoaches] = useState<CoachOrAcademy[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [reports, setReports] = useState<Report[]>([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [u, a, c, f, o, r] = await Promise.all([
        listAllUsersAdmin(),
        listAllAthleteProfilesAdmin(),
        listAllCoachesAdmin(),
        listAllFacilitiesAdmin(),
        listAllOpportunitiesAdmin(),
        listAllReportsAdmin(),
      ]);
      setUsers(u);
      setAthletes(a);
      setCoaches(c);
      setFacilities(f);
      setOpportunities(o);
      setReports(r);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load admin records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleSeedDemo = async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await seedDemoCatalogToFirestore();
      setStatusMsg(
        `Seeded sample Ahmedabad catalog to Firestore: ${res.coachesSeeded} coaches/academies, ${res.facilitiesSeeded} facilities, ${res.opportunitiesSeeded} opportunities.`
      );
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to seed sample catalog.');
    } finally {
      setBusy(false);
    }
  };

  const pendingCoaches = coaches.filter((c) => c.verificationStatus === 'pending');
  const pendingFacilities = facilities.filter((f) => f.verificationStatus === 'pending');
  const pendingOpportunities = opportunities.filter((o) => o.verificationStatus === 'pending');
  const totalPending =
    pendingCoaches.length + pendingFacilities.length + pendingOpportunities.length;

  const registeredCoachesCount = users.filter((u) => u.role === 'coach').length;
  const registeredAcademiesCount = users.filter((u) => u.role === 'academy').length;
  const registeredAthletesCount = Math.max(
    athletes.length,
    users.filter((u) => u.role === 'athlete').length
  );
  const openReports = reports.filter((r) => r.status === 'open');

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
            Administrator Governance Console
          </p>
          <h2 className="text-2xl font-bold text-[#0B162C]">Platform Overview & Verification</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSeedDemo}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] disabled:opacity-50 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-[#00E676]" />
            <span>Seed Sample Ahmedabad Catalog</span>
          </button>
          <button
            type="button"
            onClick={loadAdminData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 bg-white text-xs font-semibold text-[#0B162C] rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
        {[
          { label: 'Athletes', value: registeredAthletesCount },
          { label: 'Coaches', value: registeredCoachesCount },
          { label: 'Academies', value: registeredAcademiesCount },
          { label: 'Facilities', value: facilities.length },
          { label: 'Opportunities', value: opportunities.length },
          { label: 'Pending Reviews', value: totalPending },
          { label: 'Open Reports', value: openReports.length },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="font-mono-tabular text-2xl font-bold text-[#0B162C] tabular-nums">
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Pending Verification Queue */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#0B162C] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#047857]" />
            <span>Pending Verification Requests ({totalPending})</span>
          </h3>
        </div>

        {totalPending === 0 ? (
          <p className="text-sm text-slate-500">
            All submitted coaches, academies, facilities, and opportunities have been reviewed.
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {pendingCoaches.map((c) => (
              <div key={c.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {c.listingType === 'academy' ? 'Academy' : 'Coach'} · {c.sport} · {c.area}
                  </p>
                  <p className="text-sm font-bold text-[#0B162C]">{c.name}</p>
                  <p className="text-xs text-slate-600">
                    {c.qualifications} · ₹{c.monthlyFee}/mo
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await moderateCoachOrAcademyAdmin(c.id, { verificationStatus: 'verified' });
                      await loadAdminData();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#047857] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await moderateCoachOrAcademyAdmin(c.id, { verificationStatus: 'rejected' });
                      await loadAdminData();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}

            {pendingFacilities.map((f) => (
              <div key={f.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Facility ({f.facilityType}) · {f.sport} · {f.area}
                  </p>
                  <p className="text-sm font-bold text-[#0B162C]">{f.name}</p>
                  <p className="text-xs text-slate-600">{f.address}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await moderateFacilityAdmin(f.id, 'verified');
                      await loadAdminData();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#047857] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await moderateFacilityAdmin(f.id, 'rejected');
                      await loadAdminData();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}

            {pendingOpportunities.map((o) => (
              <div key={o.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Opportunity ({o.category}) · {o.sport} · {o.area}
                  </p>
                  <p className="text-sm font-bold text-[#0B162C]">{o.eventName}</p>
                  <p className="text-xs text-slate-600">
                    {o.organiser} · {o.eventDate}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await moderateOpportunityAdmin(o.id, 'verified');
                      await loadAdminData();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#047857] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await moderateOpportunityAdmin(o.id, 'rejected');
                      await loadAdminData();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Featured & Verified Coaches Management */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-bold text-[#0B162C]">
          Directory Listings Moderation ({coaches.length})
        </h3>
        {coaches.length === 0 ? (
          <p className="text-sm text-slate-500">No Firestore coaching records yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Name</th>
                  <th className="py-2 pr-4 font-semibold">Sport / Area</th>
                  <th className="py-2 pr-4 font-semibold text-right">Fee</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coaches.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-semibold text-[#0B162C]">{c.name}</td>
                    <td className="py-2.5 pr-4 text-slate-600">
                      {c.sport} · {c.area}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono-tabular tabular-nums">
                      ₹{c.monthlyFee}
                    </td>
                    <td className="py-2.5 pr-4 capitalize">{c.verificationStatus}</td>
                    <td className="py-2.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await moderateCoachOrAcademyAdmin(c.id, { isFeatured: !c.isFeatured });
                          await loadAdminData();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded-md cursor-pointer"
                      >
                        <Star className={`w-3 h-3 ${c.isFeatured ? 'text-amber-500 fill-amber-500' : 'text-slate-400'}`} />
                        <span>{c.isFeatured ? 'Featured' : 'Feature'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Reported Listings */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-bold text-[#0B162C]">Reported Listings ({reports.length})</h3>
        {reports.length === 0 ? (
          <p className="text-sm text-slate-500">No user reports submitted.</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {reports.map((rep) => (
              <div key={rep.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#0B162C]">
                    {rep.targetName} · <span className="capitalize text-xs font-semibold text-rose-700">{rep.status}</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{rep.reason}</p>
                </div>
                {rep.status === 'open' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await updateReportAdmin(rep.id, 'resolved', 'Reviewed by administrator');
                        await loadAdminData();
                      }}
                      className="px-3 py-1.5 bg-[#047857] text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await updateReportAdmin(rep.id, 'dismissed', 'No issue found');
                        await loadAdminData();
                      }}
                      className="px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* User Management & Platform Activity */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-bold text-[#0B162C]">User Management ({users.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-semibold">Name</th>
                <th className="py-2 pr-4 font-semibold">Email</th>
                <th className="py-2 pr-4 font-semibold">Role</th>
                <th className="py-2 pr-4 font-semibold">Status</th>
                <th className="py-2 font-semibold text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.uid} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-semibold text-[#0B162C]">{u.displayName}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{u.email}</td>
                  <td className="py-2.5 pr-4 capitalize">
                    <select
                      value={u.role}
                      onChange={async (e) => {
                        await updateUserStatusAdmin(u.uid, u.accountStatus, e.target.value as UserRole);
                        await loadAdminData();
                      }}
                      className="px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                    >
                      <option value="athlete">athlete</option>
                      <option value="coach">coach</option>
                      <option value="academy">academy</option>
                      <option value="facility_owner">facility_owner</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-2.5 pr-4 capitalize">{u.accountStatus}</td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        const next = u.accountStatus === 'active' ? 'suspended' : 'active';
                        await updateUserStatusAdmin(u.uid, next);
                        await loadAdminData();
                      }}
                      className="px-2.5 py-1 border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                    >
                      {u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
