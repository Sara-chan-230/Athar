import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Header from "../components/ui/Header";
import { LoadingSpinner, PageLoader } from "../components/ui/LoadingSpinner";
import { useAuthUser } from "../hooks/useAuthUser";
import { clearAuthUser, persistAuthUser } from "../services/authService";
import { apiRequest } from "../services/apiClient";
import { useToast } from "../context/ToastContext";

interface DistributorProfileData {
  employee_id?: string;
  vehicle?: string | null;
  address?: string | null;
}

interface DistributorDispatch {
  id: number;
  reference: string;
  title: string;
  location: string;
  recipient_label: string;
  scheduled_at: string;
  status: string;
  progress_percentage: number;
  note?: string | null;
  items?: Array<{ id: number; name: string; expected_quantity: number; unit: string }>;
  proofs?: Array<{ id: number; original_name: string; proof_type: string }>;
  issues?: Array<{ id: number; title: string; description: string; status: string }>;
}

const NEXT_TRANSITION: Record<string, { label: string; next: string }> = {
  assigned: { label: "Accept Assignment", next: "accepted" },
  accepted: { label: "Confirm Pickup", next: "picked_up" },
  picked_up: { label: "Start Transit", next: "in_progress" },
  in_progress: { label: "Mark Delivered", next: "delivered" },
  issue: { label: "Resume Delivery", next: "in_progress" },
};

export default function DistributorDashboardPage({
  initialTab = "queue",
}: {
  initialTab?: "queue" | "profile";
}) {
  const user = useAuthUser();
  const navigate = useNavigate();
  const toast = useToast();

  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [dispatches, setDispatches] = useState<DistributorDispatch[]>([]);
  const [profile, setProfile] = useState<DistributorProfileData>({});

  // Field action state
  const [noteById, setNoteById] = useState<Record<number, string>>({});
  const [issueOpenId, setIssueOpenId] = useState<number | null>(null);
  const [issueTitle, setIssueTitle] = useState("");
  const [issueDesc, setIssueDesc] = useState("");
  const [proofOpenId, setProofOpenId] = useState<number | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);

  // Profile form
  const [name, setName] = useState(user?.full_name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [vehicle, setVehicle] = useState("");
  const [address, setAddress] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadData = useCallback(async () => {
    if (!user || user.role !== "distributor") {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [profRes, distRes] = await Promise.all([
        apiRequest<{
          user?: { name?: string; phone?: string };
          distributor_profile?: DistributorProfileData | null;
        }>("/api/profile"),
        apiRequest<DistributorDispatch[]>("/api/distributor/distributions").catch(() => []),
      ]);
      if (profRes.user?.name) setName(profRes.user.name);
      if (profRes.user?.phone) setPhone(profRes.user.phone);
      if (profRes.distributor_profile) {
        setProfile(profRes.distributor_profile);
        setVehicle(profRes.distributor_profile.vehicle ?? "");
        setAddress(profRes.distributor_profile.address ?? "");
      }
      setDispatches(Array.isArray(distRes) ? distRes : []);
    } catch (err) {
      toast.error(
        "Failed to load Distributor Portal",
        err instanceof Error ? err.message : "Verify distributor session.",
      );
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (!user || user.role !== "distributor") {
    return (
      <div className="min-h-screen bg-[#f7f7fc] text-[#12102B]">
        <Header />
        <main className="mx-auto max-w-2xl px-[5vw] pt-36 pb-24 text-center">
          <div className="rounded-[28px] border border-[#12102B]/10 bg-white p-10 shadow-sm">
            <ShieldCheck size={36} className="mx-auto text-[#5B4BDB]" />
            <h1 className="mt-4 text-3xl font-medium tracking-[-0.03em]">
              Distributor Access Required
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#5d5780]">
              Sign in via Staff Login using an authorized distributor account (for example{" "}
              <code>distributor.preview@athar.test</code> / password <code>preview</code>).
            </p>
            <Link
              to="/internal/login"
              className="mt-6 inline-block rounded-full bg-[#FF6B4A] px-6 py-3 text-xs font-semibold text-[#1a0a05]"
            >
              Open Staff Login →
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const handleTransition = async (d: DistributorDispatch, nextStatus: string) => {
    try {
      await apiRequest(`/api/distributor/distributions/${d.id}/status`, {
        method: "PATCH",
        body: {
          status: nextStatus,
          note: noteById[d.id]?.trim() || `Updated to ${nextStatus.replace(/_/g, " ")}`,
        },
      });
      toast.success(
        "Delivery status updated",
        `${d.reference} moved to ${nextStatus.replace(/_/g, " ")}.`,
      );
      await loadData();
    } catch (err) {
      toast.error(
        "Status update failed",
        err instanceof Error ? err.message : "Could not advance distribution.",
      );
    }
  };

  const handleUploadProof = async (e: FormEvent, d: DistributorDispatch) => {
    e.preventDefault();
    if (!proofFile) {
      toast.error("File required", "Choose a photo or signed handover sheet.");
      return;
    }
    try {
      const fd = new FormData();
      fd.append("proof", proofFile);
      fd.append("proof_type", "delivery");
      await apiRequest(`/api/distributor/distributions/${d.id}/proof`, {
        method: "POST",
        body: fd,
      });
      toast.success(
        "Delivery proof uploaded",
        `${d.reference} is now awaiting admin validation.`,
      );
      setProofOpenId(null);
      setProofFile(null);
      await loadData();
    } catch (err) {
      toast.error("Proof upload failed", err instanceof Error ? err.message : "Upload rejected.");
    }
  };

  const handleReportIssue = async (e: FormEvent, d: DistributorDispatch) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/distributor/distributions/${d.id}/issues`, {
        method: "POST",
        body: { title: issueTitle.trim(), description: issueDesc.trim() },
      });
      toast.info("Field issue reported", `Administrators alerted about ${d.reference}.`);
      setIssueOpenId(null);
      setIssueTitle("");
      setIssueDesc("");
      await loadData();
    } catch (err) {
      toast.error("Issue report failed", err instanceof Error ? err.message : "Could not report issue.");
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest("/api/profile", {
        method: "PATCH",
        body: { name: name.trim(), phone: phone.trim() },
      });
      await apiRequest("/api/profile/distributor", {
        method: "PUT",
        body: { vehicle: vehicle.trim(), address: address.trim() },
      });
      persistAuthUser({ ...user, full_name: name.trim(), phone: phone.trim() }, true);
      toast.success("Distributor profile saved", "Vehicle and hub address updated.");
      await loadData();
    } catch (err) {
      toast.error("Update failed", err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f7fc] text-[#12102B]">
      <Header />

      <main className="mx-auto max-w-6xl px-[5vw] pt-28 pb-20 sm:pt-32">
        <section className="rounded-[28px] bg-[#12102B] p-6 text-white shadow-xl sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#FF6B4A] uppercase">
                Field Logistics · {profile.employee_id ?? "Distributor"}
              </p>
              <h1 className="mt-2 text-[clamp(28px,4vw,42px)] font-medium tracking-[-0.03em]">
                {user.full_name}
              </h1>
              <p className="mt-2 text-sm text-[#d4cff0]">
                Assigned delivery manifests, pickup confirmations, proof photos, and field alerts.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                void clearAuthUser().then(() => {
                  toast.info("Signed out", "Logistics portal closed.");
                  navigate("/");
                });
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </section>

        <div className="mt-8 flex gap-2">
          <button
            type="button"
            onClick={() => setTab("queue")}
            className={`cursor-pointer rounded-full px-5 py-2.5 text-xs font-semibold ${
              tab === "queue"
                ? "bg-[#5B4BDB] text-white"
                : "border border-[#12102B]/12 bg-white text-[#5d5780]"
            }`}
          >
            Assigned Distributions ({dispatches.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("profile")}
            className={`cursor-pointer rounded-full px-5 py-2.5 text-xs font-semibold ${
              tab === "profile"
                ? "bg-[#5B4BDB] text-white"
                : "border border-[#12102B]/12 bg-white text-[#5d5780]"
            }`}
          >
            Vehicle & Hub Profile
          </button>
        </div>

        {loading ? (
          <PageLoader label="Loading assigned field dispatches" className="mt-8 min-h-48 rounded-[24px] border border-[#12102B]/10 bg-white p-12" />
        ) : tab === "queue" ? (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {dispatches.length === 0 ? (
              <div className="col-span-full rounded-[24px] border border-[#12102B]/10 bg-white p-10 text-center text-sm text-[#5d5780]">
                You have no assigned distributions right now.
              </div>
            ) : (
              dispatches.map((d) => {
                const action = NEXT_TRANSITION[d.status];
                const canUploadProof = d.status === "in_progress" || d.status === "delivered";
                const canIssue = d.status === "in_progress";

                return (
                  <article
                    key={d.id}
                    className="rounded-[24px] border border-[#12102B]/10 bg-white p-6 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#5B4BDB]">
                        {d.reference}
                      </span>
                      <span className="rounded-full bg-[#eceaff] px-3 py-1 text-xs font-semibold capitalize text-[#5B4BDB]">
                        {d.status.replace(/_/g, " ")} · {d.progress_percentage}%
                      </span>
                    </div>

                    <h2 className="mt-3 flex items-center gap-2 text-lg font-medium">
                      <Package size={18} className="text-[#FF6B4A]" /> {d.title}
                    </h2>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-[#5d5780]">
                      <MapPin size={12} /> {d.location} · Recipient: {d.recipient_label}
                    </div>

                    {d.items && d.items.length > 0 && (
                      <div className="mt-3 rounded-xl bg-[#f7f7fc] p-3 text-xs text-[#3c3566]">
                        <strong>Manifest:</strong>{" "}
                        {d.items
                          .map((i) => `${i.expected_quantity} ${i.unit} ${i.name}`)
                          .join(", ")}
                      </div>
                    )}

                    <div className="mt-4">
                      <input
                        type="text"
                        placeholder="Field handover note..."
                        value={noteById[d.id] ?? ""}
                        onChange={(e) =>
                          setNoteById((prev) => ({ ...prev, [d.id]: e.target.value }))
                        }
                        className="w-full rounded-xl border border-[#12102B]/12 bg-[#f7f7fc] px-3.5 py-2 text-xs"
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {action && (
                        <button
                          type="button"
                          onClick={() => void handleTransition(d, action.next)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#5B4BDB] px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
                        >
                          <Truck size={13} /> {action.label}
                        </button>
                      )}
                      {canUploadProof && (
                        <button
                          type="button"
                          onClick={() => setProofOpenId(proofOpenId === d.id ? null : d.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF6B4A] px-4 py-2 text-xs font-semibold text-[#1a0a05]"
                        >
                          <Camera size={13} /> Upload Delivery Proof
                        </button>
                      )}
                      {canIssue && (
                        <button
                          type="button"
                          onClick={() => setIssueOpenId(issueOpenId === d.id ? null : d.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#FF6B4A]/40 px-4 py-2 text-xs font-semibold text-[#b93822]"
                        >
                          <AlertTriangle size={13} /> Report Problem
                        </button>
                      )}
                    </div>

                    {proofOpenId === d.id && (
                      <form
                        onSubmit={(e) => void handleUploadProof(e, d)}
                        className="mt-4 space-y-2 rounded-2xl border border-[#5B4BDB]/25 bg-[#f7f7fc] p-3.5"
                      >
                        <input
                          type="file"
                          required
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                          className="w-full text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded-full bg-[#5B4BDB] px-4 py-1.5 text-xs font-semibold text-white"
                        >
                          Submit Proof & Request Admin Validation
                        </button>
                      </form>
                    )}

                    {issueOpenId === d.id && (
                      <form
                        onSubmit={(e) => void handleReportIssue(e, d)}
                        className="mt-4 space-y-2 rounded-2xl border border-[#FF6B4A]/35 bg-[#FF6B4A]/8 p-3.5"
                      >
                        <input
                          type="text"
                          required
                          value={issueTitle}
                          onChange={(e) => setIssueTitle(e.target.value)}
                          placeholder="Issue summary (e.g. Road blocked)"
                          className="w-full rounded-xl border border-[#12102B]/14 bg-white px-3 py-2 text-xs"
                        />
                        <textarea
                          rows={2}
                          required
                          value={issueDesc}
                          onChange={(e) => setIssueDesc(e.target.value)}
                          placeholder="Describe the field blockage..."
                          className="w-full rounded-xl border border-[#12102B]/14 bg-white px-3 py-2 text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded-full bg-[#e5484d] px-4 py-1.5 text-xs font-semibold text-white"
                        >
                          Submit Field Issue
                        </button>
                      </form>
                    )}

                    {d.status === "completed" && (
                      <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#0e9f6e]">
                        <CheckCircle2 size={14} /> Validated & Completed
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        ) : (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 max-w-2xl space-y-4 rounded-[24px] border border-[#12102B]/10 bg-white p-6"
          >
            <h2 className="text-xl font-medium">Distributor Profile</h2>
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
              <label className="block text-xs font-medium text-[#5d5780]">Assigned Vehicle</label>
              <input
                type="text"
                value={vehicle}
                onChange={(e) => setVehicle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5d5780]">Depot Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              aria-label={savingProfile ? "Saving profile" : undefined}
              className="cursor-pointer rounded-full bg-[#FF6B4A] px-7 py-3 text-xs font-semibold text-[#1a0a05]"
            >
              {savingProfile ? <LoadingSpinner label="Saving profile" size="sm" /> : "Save Profile"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
