import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Download,
  FileText,
  HeartHandshake,
  LogOut,
  ShieldCheck,
  Upload,
  UserCheck,
  Users,
} from "lucide-react";
import Header from "../components/ui/Header";
import { LoadingSpinner, PageLoader } from "../components/ui/LoadingSpinner";
import { useAuthUser } from "../hooks/useAuthUser";
import { clearAuthUser, persistAuthUser } from "../services/authService";
import { apiRequest } from "../services/apiClient";
import { useToast } from "../context/ToastContext";
import { downloadDemoDonationConfirmationPdf } from "../admin/services/pdfReceipt";
import type { DonationRecord } from "../admin/types";

interface HelperProfileData {
  helper_type?: "individual" | "organization";
  organization_name?: string | null;
  bio?: string | null;
}

interface VolunteerProfileData {
  id?: number;
  status?: string;
  date_of_birth?: string | null;
  gender?: string | null;
  address?: string | null;
  blood_type?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  availability?: string | null;
  has_experience?: boolean;
  experience_description?: string | null;
  has_transportation?: boolean;
  certificates?: Array<{
    id: number;
    original_name: string;
    mime_type: string;
    uploaded_at?: string;
  }>;
}

interface ApiDonationRow {
  id: number;
  reference: string;
  donor_name: string;
  donor_email: string;
  amount: string | number;
  currency: string;
  method: string;
  status: string;
  submitted_at: string;
  campaign?: { title?: string } | null;
}

interface ApiParticipationRow {
  id: number;
  status: string;
  attendance_status: string;
  applied_at: string;
  motivation?: string | null;
  session?: {
    title?: string;
    location?: string;
    starts_at?: string;
    campaign?: { title?: string } | null;
  } | null;
}

interface ApiNotification {
  id: string;
  data?: { title?: string; message?: string };
  read_at?: string | null;
  created_at: string;
}

export default function HelperDashboardPage({
  initialTab = "overview",
}: {
  initialTab?: "overview" | "donations" | "volunteer" | "participations" | "profile";
}) {
  const user = useAuthUser();
  const navigate = useNavigate();
  const toast = useToast();

  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [helperProfile, setHelperProfile] = useState<HelperProfileData>({});
  const [volunteerProfile, setVolunteerProfile] = useState<VolunteerProfileData | null>(null);
  const [donations, setDonations] = useState<ApiDonationRow[]>([]);
  const [participations, setParticipations] = useState<ApiParticipationRow[]>([]);
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);

  // Common & Helper form
  const [name, setName] = useState(user?.full_name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [helperType, setHelperType] = useState<"individual" | "organization">("individual");
  const [orgName, setOrgName] = useState("");
  const [bio, setBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Volunteer onboarding form
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("female");
  const [volAddress, setVolAddress] = useState("");
  const [bloodType, setBloodType] = useState("O+");
  const [emergName, setEmergName] = useState("");
  const [emergPhone, setEmergPhone] = useState("");
  const [availability, setAvailability] = useState("both");
  const [hasExp, setHasExp] = useState(true);
  const [expDesc, setExpDesc] = useState("");
  const [hasTransport, setHasTransport] = useState(false);
  const [savingVol, setSavingVol] = useState(false);

  // Certificate upload
  const [certFile, setCertFile] = useState<File | null>(null);
  const [certNotes, setCertNotes] = useState("");
  const [uploadingCert, setUploadingCert] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadDashboard = useCallback(async () => {
    if (!user || user.role !== "helper") {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [profileRes, donRes, partRes, notifRes] = await Promise.all([
        apiRequest<{
          user?: { name?: string; phone?: string };
          helper_profile?: HelperProfileData | null;
          volunteer_profile?: VolunteerProfileData | null;
        }>("/api/profile"),
        apiRequest<ApiDonationRow[]>("/api/helper/donations").catch(() => []),
        apiRequest<ApiParticipationRow[]>("/api/helper/participations").catch(() => []),
        apiRequest<{ notifications?: ApiNotification[] }>("/api/notifications").catch(() => ({
          notifications: [],
        })),
      ]);

      if (profileRes.user?.name) setName(profileRes.user.name);
      if (profileRes.user?.phone) setPhone(profileRes.user.phone);
      if (profileRes.helper_profile) {
        setHelperProfile(profileRes.helper_profile);
        setHelperType(profileRes.helper_profile.helper_type ?? "individual");
        setOrgName(profileRes.helper_profile.organization_name ?? "");
        setBio(profileRes.helper_profile.bio ?? "");
      }
      if (profileRes.volunteer_profile) {
        const vp = profileRes.volunteer_profile;
        setVolunteerProfile(vp);
        setDob(vp.date_of_birth ? vp.date_of_birth.slice(0, 10) : "");
        setGender(vp.gender ?? "female");
        setVolAddress(vp.address ?? "");
        setBloodType(vp.blood_type ?? "O+");
        setEmergName(vp.emergency_contact_name ?? "");
        setEmergPhone(vp.emergency_contact_phone ?? "");
        setAvailability(vp.availability ?? "both");
        setHasExp(Boolean(vp.has_experience));
        setExpDesc(vp.experience_description ?? "");
        setHasTransport(Boolean(vp.has_transportation));
      }
      setDonations(Array.isArray(donRes) ? donRes : []);
      setParticipations(Array.isArray(partRes) ? partRes : []);
      setNotifications(Array.isArray(notifRes?.notifications) ? notifRes.notifications : []);
    } catch (err) {
      toast.error(
        "Could not load Helper workspace",
        err instanceof Error ? err.message : "Ensure you are signed in.",
      );
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (!user || user.role !== "helper") {
    return (
      <div className="min-h-screen bg-[#f7f7fc] text-[#12102B]">
        <Header />
        <main className="mx-auto max-w-2xl px-[5vw] pt-36 pb-24 text-center">
          <div className="rounded-[28px] border border-[#12102B]/10 bg-white p-10 shadow-sm">
            <ShieldCheck size={36} className="mx-auto text-[#5B4BDB]" />
            <h1 className="mt-4 text-3xl font-medium tracking-[-0.03em]">
              Helper Account Required
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#5d5780]">
              Sign in with a Helper account (for example{" "}
              <code>helper.preview@athar.test</code> / password <code>preview</code>) to track
              donations, receipts, volunteer onboarding, and field sessions.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/login"
                state={{ from: "/helper" }}
                className="rounded-full bg-[#FF6B4A] px-6 py-3 text-xs font-semibold text-[#1a0a05]"
              >
                Sign in as Helper →
              </Link>
              <Link
                to="/campaigns"
                className="rounded-full border border-[#12102B]/15 px-6 py-3 text-xs font-semibold text-[#12102B]"
              >
                Browse Campaigns
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const totalDonated = donations.reduce((s, d) => s + Number(d.amount || 0), 0);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest("/api/profile", {
        method: "PATCH",
        body: { name: name.trim(), phone: phone.trim() },
      });
      await apiRequest("/api/profile/helper", {
        method: "PUT",
        body: {
          helper_type: helperType,
          organization_name: helperType === "organization" ? orgName.trim() : null,
          bio: bio.trim() || null,
        },
      });
      persistAuthUser({ ...user, full_name: name.trim(), phone: phone.trim() }, true);
      toast.success("Profile updated", "Your helper account details have been saved.");
      await loadDashboard();
    } catch (err) {
      toast.error("Save failed", err instanceof Error ? err.message : "Unable to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveVolunteer = async (e: FormEvent) => {
    e.preventDefault();
    setSavingVol(true);
    try {
      await apiRequest("/api/profile/volunteer", {
        method: "PUT",
        body: {
          date_of_birth: dob || null,
          gender,
          address: volAddress.trim() || null,
          blood_type: bloodType || null,
          emergency_contact_name: emergName.trim() || null,
          emergency_contact_phone: emergPhone.trim() || null,
          availability,
          has_experience: hasExp,
          experience_description: expDesc.trim() || null,
          has_transportation: hasTransport,
        },
      });
      toast.success(
        "Volunteer profile submitted",
        "Your application status is now pending coordinator review.",
      );
      await loadDashboard();
    } catch (err) {
      toast.error(
        "Submission failed",
        err instanceof Error ? err.message : "Could not submit volunteer onboarding.",
      );
    } finally {
      setSavingVol(false);
    }
  };

  const handleUploadCertificate = async (e: FormEvent) => {
    e.preventDefault();
    if (!certFile) {
      toast.error("No file chosen", "Select a PDF, JPG, or PNG certificate file first.");
      return;
    }
    setUploadingCert(true);
    try {
      const fd = new FormData();
      fd.append("certificate", certFile);
      if (certNotes.trim()) fd.append("notes", certNotes.trim());
      await apiRequest("/api/profile/volunteer/certificates", {
        method: "POST",
        body: fd,
      });
      setCertFile(null);
      setCertNotes("");
      toast.success("Certificate uploaded", "Your supporting document is attached for review.");
      await loadDashboard();
    } catch (err) {
      toast.error("Upload failed", err instanceof Error ? err.message : "Could not upload certificate.");
    } finally {
      setUploadingCert(false);
    }
  };

  const downloadReceipt = (d: ApiDonationRow) => {
    const rec: DonationRecord = {
      id: String(d.id),
      reference: d.reference,
      transactionRef: d.reference,
      receiptNumber: `RCP-${d.reference}`,
      campaignId: String(d.id),
      campaignTitle: d.campaign?.title ?? "Athar Humanitarian Campaign",
      donorName: d.donor_name,
      donorEmail: d.donor_email,
      amount: Number(d.amount),
      currency: "MAD",
      method: "demo",
      status: "completed",
      date: d.submitted_at,
      receiptIssued: true,
    };
    downloadDemoDonationConfirmationPdf(rec);
    toast.success("Receipt downloaded", `Saved RCP-${d.reference}.pdf`);
  };

  const markAllRead = async () => {
    try {
      await apiRequest("/api/notifications/read-all", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, read_at: new Date().toISOString() })));
      toast.info("Notifications cleared", "All helper notifications marked as read.");
    } catch {
      toast.error("Action failed", "Could not update notification status.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f7fc] text-[#12102B]">
      <Header />

      <main className="mx-auto max-w-6xl px-[5vw] pt-28 pb-20 sm:pt-32">
        {/* Hero Welcome Banner */}
        <section className="rounded-[28px] bg-[#12102B] p-6 text-white shadow-xl sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#FF6B4A] uppercase">
                Helper Workspace · {helperProfile.helper_type ?? "Individual"}
              </p>
              <h1 className="mt-2 text-[clamp(28px,4vw,44px)] font-medium tracking-[-0.03em]">
                Welcome back, {user.full_name}
              </h1>
              <p className="mt-2 max-w-xl text-sm text-[#d4cff0]">
                Track every MAD contributed, download confirmation receipts, manage your volunteer
                profile, and follow your session applications.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/campaigns"
                className="rounded-full bg-[#FF6B4A] px-6 py-3 text-xs font-semibold text-[#1a0a05] transition hover:brightness-105"
              >
                Explore Campaigns →
              </Link>
              <button
                type="button"
                onClick={() => {
                  void clearAuthUser().then(() => {
                    toast.info("Signed out", "Session closed safely.");
                    navigate("/");
                  });
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 px-5 py-3 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                <LogOut size={14} />
                Logout
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-[11px] font-semibold tracking-wider text-[#a9a3d6] uppercase">
                Total Contributed
              </div>
              <div className="mt-1.5 text-2xl font-semibold tabular-nums">
                {totalDonated.toLocaleString()} MAD
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-[11px] font-semibold tracking-wider text-[#a9a3d6] uppercase">
                Donations Made
              </div>
              <div className="mt-1.5 text-2xl font-semibold tabular-nums">{donations.length}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-[11px] font-semibold tracking-wider text-[#a9a3d6] uppercase">
                Volunteer Status
              </div>
              <div className="mt-1.5 text-lg font-semibold capitalize text-[#FF6B4A]">
                {(volunteerProfile?.status ?? "not_started").replace(/_/g, " ")}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-[11px] font-semibold tracking-wider text-[#a9a3d6] uppercase">
                Session Requests
              </div>
              <div className="mt-1.5 text-2xl font-semibold tabular-nums">
                {participations.length}
              </div>
            </div>
          </div>
        </section>

        {/* Tabs */}
        <div className="mt-8 flex flex-wrap gap-2">
          {(
            [
              ["overview", "Overview"],
              ["donations", `Donations (${donations.length})`],
              ["volunteer", "Volunteer Onboarding"],
              ["participations", `Sessions (${participations.length})`],
              ["profile", "Helper Profile"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`cursor-pointer rounded-full px-5 py-2.5 text-xs font-semibold transition ${
                tab === key
                  ? "bg-[#5B4BDB] text-white shadow-sm"
                  : "border border-[#12102B]/12 bg-white text-[#5d5780] hover:text-[#12102B]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <PageLoader label="Loading helper workspace" className="mt-8 min-h-48 rounded-[24px] border border-[#12102B]/10 bg-white p-12" />
        ) : (
          <div className="mt-6">
            {tab === "overview" && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 rounded-[24px] border border-[#12102B]/10 bg-white p-6 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-medium">Recent Contributions</h2>
                    <button
                      type="button"
                      onClick={() => setTab("donations")}
                      className="text-xs font-semibold text-[#5B4BDB] hover:underline"
                    >
                      View all →
                    </button>
                  </div>
                  {donations.length === 0 ? (
                    <p className="text-sm text-[#5d5780]">
                      You haven’t recorded a donation yet. Support an active Moroccan cause!
                    </p>
                  ) : (
                    donations.slice(0, 4).map((d) => (
                      <div
                        key={d.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#12102B]/8 bg-[#f7f7fc] p-4"
                      >
                        <div>
                          <div className="text-sm font-semibold">
                            {d.campaign?.title ?? "Campaign Contribution"}
                          </div>
                          <div className="mt-0.5 text-xs text-[#5d5780]">
                            {d.reference} · {new Date(d.submitted_at).toLocaleDateString()} ·{" "}
                            <span className="uppercase">{d.status}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold tabular-nums">
                            {Number(d.amount).toLocaleString()} {d.currency}
                          </span>
                          <button
                            type="button"
                            onClick={() => downloadReceipt(d)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#5B4BDB] shadow-xs hover:bg-[#5B4BDB] hover:text-white"
                          >
                            <Download size={12} /> PDF
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-4 rounded-[24px] border border-[#12102B]/10 bg-white p-6 lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-xl font-medium">
                      <Bell size={18} className="text-[#FF6B4A]" /> Notifications
                    </h2>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllRead()}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#5B4BDB]"
                      >
                        <CheckCheck size={13} /> Mark read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-sm text-[#5d5780]">No new notifications right now.</p>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-2xl border p-3.5 text-xs ${
                          n.read_at
                            ? "border-[#12102B]/8 bg-white text-[#5d5780]"
                            : "border-[#5B4BDB]/25 bg-[#eceaff]/60 text-[#12102B]"
                        }`}
                      >
                        <div className="font-semibold">{n.data?.title ?? "Update"}</div>
                        <p className="mt-1">{n.data?.message ?? ""}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === "donations" && (
              <div className="rounded-[24px] border border-[#12102B]/10 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
                  <h2 className="flex items-center gap-2 text-xl font-medium">
                    <HeartHandshake size={20} className="text-[#FF6B4A]" /> My Donation History
                  </h2>
                  <Link
                    to="/campaigns?type=donation"
                    className="rounded-full bg-[#FF6B4A] px-5 py-2 text-xs font-semibold text-[#1a0a05]"
                  >
                    Support Another Campaign →
                  </Link>
                </div>
                {donations.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#5d5780]">
                    No donations found for your account yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#12102B]/10 text-[11px] text-[#5d5780] uppercase">
                        <tr>
                          <th className="py-3 pr-4">Reference</th>
                          <th className="py-3 pr-4">Campaign</th>
                          <th className="py-3 pr-4">Amount</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3 text-right">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#12102B]/8">
                        {donations.map((d) => (
                          <tr key={d.id}>
                            <td className="py-3.5 pr-4 font-mono text-xs">{d.reference}</td>
                            <td className="py-3.5 pr-4 font-medium">
                              {d.campaign?.title ?? "Campaign"}
                            </td>
                            <td className="py-3.5 pr-4 font-semibold tabular-nums">
                              {Number(d.amount).toLocaleString()} {d.currency}
                            </td>
                            <td className="py-3.5 pr-4 capitalize">{d.status}</td>
                            <td className="py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => downloadReceipt(d)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#5B4BDB]/30 px-3.5 py-1.5 text-xs font-semibold text-[#5B4BDB] hover:bg-[#5B4BDB] hover:text-white"
                              >
                                <Download size={12} /> Download PDF
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === "volunteer" && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleSaveVolunteer}
                  className="space-y-4 rounded-[24px] border border-[#12102B]/10 bg-white p-6 lg:col-span-7"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-xl font-medium">
                      <UserCheck size={20} className="text-[#5B4BDB]" /> Volunteer Profile
                      Onboarding
                    </h2>
                    <span className="rounded-full bg-[#eceaff] px-3 py-1 text-xs font-semibold capitalize text-[#5B4BDB]">
                      {(volunteerProfile?.status ?? "not_started").replace(/_/g, " ")}
                    </span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#5d5780]">
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5d5780]">
                        Availability
                      </label>
                      <select
                        value={availability}
                        onChange={(e) => setAvailability(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                      >
                        <option value="weekdays">Weekdays</option>
                        <option value="weekends">Weekends</option>
                        <option value="both">Both Weekdays & Weekends</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#5d5780]">
                        Address
                      </label>
                      <input
                        type="text"
                        value={volAddress}
                        onChange={(e) => setVolAddress(e.target.value)}
                        placeholder="Neighborhood / Street"
                        className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5d5780]">
                        Blood Type (optional)
                      </label>
                      <input
                        type="text"
                        value={bloodType}
                        onChange={(e) => setBloodType(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#5d5780]">
                        Emergency Contact Name
                      </label>
                      <input
                        type="text"
                        value={emergName}
                        onChange={(e) => setEmergName(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5d5780]">
                        Emergency Contact Phone
                      </label>
                      <input
                        type="text"
                        value={emergPhone}
                        onChange={(e) => setEmergPhone(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      Field Experience & Motivation
                    </label>
                    <textarea
                      rows={3}
                      value={expDesc}
                      onChange={(e) => setExpDesc(e.target.value)}
                      placeholder="Describe relevant skills, community volunteering, or first-aid training..."
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap gap-6 text-xs">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={hasExp}
                        onChange={(e) => setHasExp(e.target.checked)}
                      />
                      Prior humanitarian / volunteering experience
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={hasTransport}
                        onChange={(e) => setHasTransport(e.target.checked)}
                      />
                      Own transportation available
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingVol}
                    className="cursor-pointer rounded-full bg-[#5B4BDB] px-7 py-3 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                    aria-label={savingVol ? "Submitting volunteer profile" : undefined}
                  >
                    {savingVol ? <LoadingSpinner label="Submitting volunteer profile" size="sm" /> : "Submit Volunteer Profile for Review"}
                  </button>
                </form>

                <div className="space-y-4 rounded-[24px] border border-[#12102B]/10 bg-white p-6 lg:col-span-5">
                  <h2 className="flex items-center gap-2 text-lg font-medium">
                    <Upload size={18} className="text-[#FF6B4A]" /> Supporting Certificates
                  </h2>
                  <p className="text-xs text-[#5d5780]">
                    Upload First Aid, Red Crescent, or vocational certificates (PDF, JPG, PNG) to
                    strengthen your coordinator review.
                  </p>

                  <form onSubmit={handleUploadCertificate} className="space-y-3">
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setCertFile(e.target.files?.[0] ?? null)}
                      className="w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] p-2.5 text-xs"
                    />
                    <input
                      type="text"
                      value={certNotes}
                      onChange={(e) => setCertNotes(e.target.value)}
                      placeholder="Short note (e.g. Croissant Rouge Level 2)"
                      className="w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={uploadingCert || !volunteerProfile?.id}
                      className="w-full cursor-pointer rounded-full bg-[#FF6B4A] px-5 py-2.5 text-xs font-semibold text-[#1a0a05] disabled:opacity-50"
                      aria-label={uploadingCert ? "Uploading certificate" : undefined}
                    >
                      {uploadingCert ? <LoadingSpinner label="Uploading certificate" size="sm" /> : "Upload Certificate"}
                    </button>
                    {!volunteerProfile?.id && (
                      <p className="text-[11px] text-[#5d5780]">
                        Save your Volunteer Profile first before attaching certificates.
                      </p>
                    )}
                  </form>

                  <div className="space-y-2 border-t border-[#12102B]/10 pt-4">
                    {(volunteerProfile?.certificates ?? []).map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded-xl bg-[#f7f7fc] px-3.5 py-2.5 text-xs"
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <FileText size={14} className="text-[#5B4BDB]" />
                          {c.original_name}
                        </span>
                        <CheckCircle2 size={14} className="text-[#0e9f6e]" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "participations" && (
              <div className="rounded-[24px] border border-[#12102B]/10 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
                  <h2 className="flex items-center gap-2 text-xl font-medium">
                    <Users size={20} className="text-[#5B4BDB]" /> Volunteer Session Applications
                  </h2>
                  <Link
                    to="/campaigns?type=volunteering"
                    className="rounded-full bg-[#5B4BDB] px-5 py-2 text-xs font-semibold text-white"
                  >
                    Browse Volunteer Sessions →
                  </Link>
                </div>

                {participations.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#5d5780]">
                    You haven’t joined any volunteer campaign sessions yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {participations.map((p) => (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#12102B]/8 bg-[#f7f7fc] p-4"
                      >
                        <div>
                          <div className="font-semibold">
                            {p.session?.title ?? "Volunteer Session"}
                          </div>
                          <div className="mt-1 text-xs text-[#5d5780]">
                            {p.session?.campaign?.title ?? "Campaign"} ·{" "}
                            {p.session?.location ?? ""} · Applied{" "}
                            {new Date(p.applied_at).toLocaleDateString()}
                          </div>
                          {p.motivation && (
                            <div className="mt-1 text-xs text-[#3c3566]">“{p.motivation}”</div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs font-semibold">
                          <span className="rounded-full bg-white px-3 py-1.5 capitalize text-[#5B4BDB]">
                            Status: {p.status}
                          </span>
                          <span className="rounded-full bg-white px-3 py-1.5 capitalize text-[#12102B]">
                            Attendance: {p.attendance_status.replace(/_/g, " ")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "profile" && (
              <form
                onSubmit={handleSaveProfile}
                className="max-w-2xl space-y-4 rounded-[24px] border border-[#12102B]/10 bg-white p-6"
              >
                <h2 className="text-xl font-medium">Edit Helper Profile</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">Phone</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5d5780]">Helper Type</label>
                  <select
                    value={helperType}
                    onChange={(e) => setHelperType(e.target.value as "individual" | "organization")}
                    className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                  >
                    <option value="individual">Individual</option>
                    <option value="organization">Organization</option>
                  </select>
                </div>

                {helperType === "organization" && (
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      Organization Name
                    </label>
                    <input
                      type="text"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#5d5780]">Short Bio</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="cursor-pointer rounded-full bg-[#FF6B4A] px-7 py-3 text-xs font-semibold text-[#1a0a05]"
                  aria-label={savingProfile ? "Saving helper profile" : undefined}
                >
                  {savingProfile ? <LoadingSpinner label="Saving helper profile" size="sm" /> : "Save Helper Profile"}
                </button>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
