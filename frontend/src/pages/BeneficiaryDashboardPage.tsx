import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FilePlus2,
  LogOut,
  Package,
  Send,
  ShieldCheck,
} from "lucide-react";
import Header from "../components/ui/Header";
import { LoadingSpinner, PageLoader } from "../components/ui/LoadingSpinner";
import { useAuthUser } from "../hooks/useAuthUser";
import { clearAuthUser, persistAuthUser } from "../services/authService";
import { API_BASE_URL, apiRequest, fetchPlatformMeta, type PlatformMeta } from "../services/apiClient";
import { useToast } from "../context/ToastContext";

interface BeneficiaryProfileData {
  address?: string;
  household_size?: number;
  situation?: string;
  national_id_masked?: string | null;
  verification_status?: "pending" | "approved" | "changes_requested" | "rejected";
}

interface AidDocumentItem {
  id: number;
  original_name: string;
  mime_type: string;
}

interface AidRequestItem {
  id: number;
  reference: string;
  title: string;
  assistance_type: string;
  requested_quantity: string;
  affected_people: number;
  amount_requested?: string | number | null;
  urgency: string;
  status: string;
  summary: string;
  situation: string;
  why_needed: string;
  created_at: string;
  documents?: AidDocumentItem[];
  status_histories?: Array<{
    id: number;
    previous_status: string | null;
    new_status: string;
    decision: string;
    note?: string | null;
    created_at: string;
  }>;
}

interface DistributionItem {
  id: number;
  reference: string;
  title: string;
  location: string;
  status: string;
  progress_percentage: number;
  scheduled_at: string;
  items?: Array<{ id: number; name: string; expected_quantity: number; unit: string }>;
}

export default function BeneficiaryDashboardPage({
  initialTab = "requests",
}: {
  initialTab?: "requests" | "new" | "distributions" | "profile";
}) {
  const user = useAuthUser();
  const navigate = useNavigate();
  const toast = useToast();

  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState<PlatformMeta | null>(null);
  const [profile, setProfile] = useState<BeneficiaryProfileData>({});
  const [requests, setRequests] = useState<AidRequestItem[]>([]);
  const [distributions, setDistributions] = useState<DistributionItem[]>([]);

  // New Aid Request state
  const [catId, setCatId] = useState("1");
  const [title, setTitle] = useState("");
  const [assistanceType, setAssistanceType] = useState("Financial or Essential Kit");
  const [quantity, setQuantity] = useState("1 household package");
  const [affectedPeople, setAffectedPeople] = useState("4");
  const [amountRequested, setAmountRequested] = useState("1500");
  const [urgency, setUrgency] = useState<"standard" | "high" | "critical">("high");
  const [summary, setSummary] = useState("");
  const [situation, setSituation] = useState("");
  const [whyNeeded, setWhyNeeded] = useState("");
  const [extraInfo, setExtraInfo] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [docCatId, setDocCatId] = useState("1");
  const [submittingReq, setSubmittingReq] = useState(false);

  // Need Info response state
  const [respondingId, setRespondingId] = useState<number | null>(null);
  const [respMessage, setRespMessage] = useState("");
  const [sendingResp, setSendingResp] = useState(false);

  // Profile form state
  const [name, setName] = useState(user?.full_name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [address, setAddress] = useState("");
  const [household, setHousehold] = useState("4");
  const [benSituation, setBenSituation] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadData = useCallback(async () => {
    if (!user || user.role !== "beneficiary") {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [profRes, reqRes, distRes, metaRes] = await Promise.all([
        apiRequest<{
          user?: { name?: string; phone?: string };
          beneficiary_profile?: BeneficiaryProfileData | null;
        }>("/api/profile"),
        apiRequest<AidRequestItem[]>("/api/beneficiary/aid-requests").catch(() => []),
        apiRequest<DistributionItem[]>("/api/beneficiary/distributions").catch(() => []),
        fetchPlatformMeta().catch(() => null),
      ]);

      if (metaRes) {
        setMeta(metaRes);
        if (metaRes.aid_categories[0]) setCatId(String(metaRes.aid_categories[0].id));
        if (metaRes.document_categories[0]) setDocCatId(String(metaRes.document_categories[0].id));
      }
      if (profRes.user?.name) setName(profRes.user.name);
      if (profRes.user?.phone) setPhone(profRes.user.phone);
      if (profRes.beneficiary_profile) {
        const bp = profRes.beneficiary_profile;
        setProfile(bp);
        setAddress(bp.address ?? "");
        setHousehold(String(bp.household_size ?? 4));
        setBenSituation(bp.situation ?? "");
      }
      setRequests(Array.isArray(reqRes) ? reqRes : []);
      setDistributions(Array.isArray(distRes) ? distRes : []);
    } catch (err) {
      toast.error(
        "Failed to load Beneficiary Workspace",
        err instanceof Error ? err.message : "Please verify your session.",
      );
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (!user || user.role !== "beneficiary") {
    return (
      <div className="min-h-screen bg-[#f7f7fc] text-[#12102B]">
        <Header />
        <main className="mx-auto max-w-2xl px-[5vw] pt-36 pb-24 text-center">
          <div className="rounded-[28px] border border-[#12102B]/10 bg-white p-10 shadow-sm">
            <ShieldCheck size={36} className="mx-auto text-[#5B4BDB]" />
            <h1 className="mt-4 text-3xl font-medium tracking-[-0.03em]">
              Beneficiary Account Required
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#5d5780]">
              Sign in with a Beneficiary account (for example{" "}
              <code>beneficiary.preview@athar.test</code> / password <code>preview</code>) to submit
              aid requests, upload evidence, and track incoming deliveries.
            </p>
            <Link
              to="/login"
              state={{ from: "/beneficiary" }}
              className="mt-6 inline-block rounded-full bg-[#FF6B4A] px-6 py-3 text-xs font-semibold text-[#1a0a05]"
            >
              Sign in as Beneficiary →
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const isVerified = profile.verification_status === "approved";

  const handleSubmitAidRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!isVerified) {
      toast.error(
        "Verification required",
        "Your beneficiary account must be approved before submitting aid requests.",
      );
      return;
    }
    setSubmittingReq(true);
    try {
      const fd = new FormData();
      fd.append("category_id", catId);
      fd.append("title", title.trim());
      fd.append("assistance_type", assistanceType.trim());
      fd.append("requested_quantity", quantity.trim());
      fd.append("affected_people", affectedPeople);
      if (amountRequested) fd.append("amount_requested", amountRequested);
      fd.append("urgency", urgency);
      fd.append("summary", summary.trim());
      fd.append("situation", situation.trim());
      fd.append("why_needed", whyNeeded.trim());
      if (extraInfo.trim()) fd.append("additional_information", extraInfo.trim());
      if (files.length > 0) {
        fd.append("document_category_id", docCatId);
        files.forEach((f) => fd.append("documents[]", f));
      }

      const created = await apiRequest<AidRequestItem>("/api/beneficiary/aid-requests", {
        method: "POST",
        body: fd,
      });

      toast.success(
        "Aid request submitted",
        `Reference ${created.reference ?? "saved"} has been routed to Athar reviewers.`,
      );
      setTitle("");
      setSummary("");
      setSituation("");
      setWhyNeeded("");
      setExtraInfo("");
      setFiles([]);
      setTab("requests");
      await loadData();
    } catch (err) {
      toast.error(
        "Could not submit aid request",
        err instanceof Error ? err.message : "Validation or server error.",
      );
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleRespondNeedInfo = async (e: FormEvent) => {
    e.preventDefault();
    if (!respondingId || !respMessage.trim()) return;
    setSendingResp(true);
    try {
      await apiRequest(`/api/beneficiary/aid-requests/${respondingId}/respond`, {
        method: "POST",
        body: { message: respMessage.trim() },
      });
      toast.success("Response sent", "Your clarification has been logged on the request.");
      setRespondingId(null);
      setRespMessage("");
      await loadData();
    } catch (err) {
      toast.error(
        "Response failed",
        err instanceof Error ? err.message : "Could not send response.",
      );
    } finally {
      setSendingResp(false);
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
      await apiRequest("/api/profile/beneficiary", {
        method: "PUT",
        body: {
          address: address.trim(),
          household_size: Number(household) || 1,
          situation: benSituation.trim(),
        },
      });
      persistAuthUser({ ...user, full_name: name.trim(), phone: phone.trim() }, true);
      toast.success("Profile updated", "Beneficiary household profile saved.");
      await loadData();
    } catch (err) {
      toast.error("Save failed", err instanceof Error ? err.message : "Could not save profile.");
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
                Beneficiary Space · Confidential
              </p>
              <h1 className="mt-2 text-[clamp(28px,4vw,42px)] font-medium tracking-[-0.03em]">
                {user.full_name}
              </h1>
              <p className="mt-2 max-w-xl text-sm text-[#d4cff0]">
                Submit aid applications, respond to coordinator questions, and follow distributions
                headed to your household.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold ${
                  isVerified
                    ? "bg-[#0e9f6e]/20 text-[#4bd6a6]"
                    : "bg-[#FF6B4A]/20 text-[#ff9d84]"
                }`}
              >
                {isVerified ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                Account Verification: {(profile.verification_status ?? "pending").replace(/_/g, " ")}
              </span>

              <button
                type="button"
                onClick={() => {
                  void clearAuthUser().then(() => {
                    toast.info("Signed out", "Your beneficiary session has ended.");
                    navigate("/");
                  });
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                <LogOut size={14} /> Logout
              </button>
            </div>
          </div>
        </section>

        <div className="mt-8 flex flex-wrap gap-2">
          {(
            [
              ["requests", `My Requests (${requests.length})`],
              ["new", "Submit Aid Request"],
              ["distributions", `Received Distributions (${distributions.length})`],
              ["profile", "Household Profile"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`cursor-pointer rounded-full px-5 py-2.5 text-xs font-semibold transition ${
                tab === key
                  ? "bg-[#5B4BDB] text-white"
                  : "border border-[#12102B]/12 bg-white text-[#5d5780] hover:text-[#12102B]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <PageLoader label="Loading beneficiary records" className="mt-8 min-h-48 rounded-[24px] border border-[#12102B]/10 bg-white p-12" />
        ) : (
          <div className="mt-6">
            {tab === "requests" && (
              <div className="space-y-4">
                {requests.length === 0 ? (
                  <div className="rounded-[24px] border border-[#12102B]/10 bg-white p-10 text-center">
                    <p className="text-sm text-[#5d5780]">No aid requests submitted yet.</p>
                    <button
                      type="button"
                      onClick={() => setTab("new")}
                      className="mt-4 rounded-full bg-[#FF6B4A] px-6 py-2.5 text-xs font-semibold text-[#1a0a05]"
                    >
                      Submit First Request →
                    </button>
                  </div>
                ) : (
                  requests.map((r) => (
                    <article
                      key={r.id}
                      className="rounded-[24px] border border-[#12102B]/10 bg-white p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="font-mono text-xs font-semibold text-[#5B4BDB]">
                            {r.reference}
                          </span>
                          <h2 className="mt-1 text-xl font-medium">{r.title}</h2>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-[#eceaff] px-3.5 py-1 text-xs font-semibold uppercase text-[#5B4BDB]">
                            {r.urgency}
                          </span>
                          <span className="rounded-full bg-[#12102B] px-3.5 py-1 text-xs font-semibold capitalize text-white">
                            {r.status.replace(/_/g, " ")}
                          </span>
                        </div>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-[#5d5780]">{r.situation}</p>
                      <p className="mt-2 text-xs text-[#3c3566]">
                        <strong>Scope:</strong> {r.requested_quantity} · {r.affected_people}{" "}
                        affected{" "}
                        {r.amount_requested ? `· ${Number(r.amount_requested).toLocaleString()} MAD` : ""}
                      </p>

                      {r.documents && r.documents.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {r.documents.map((doc) => (
                            <a
                              key={doc.id}
                              href={`${API_BASE_URL}/api/aid-documents/${doc.id}/download`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#12102B]/14 px-3 py-1 text-xs font-medium text-[#12102B] hover:border-[#5B4BDB]"
                            >
                              <Download size={12} /> {doc.original_name}
                            </a>
                          ))}
                        </div>
                      )}

                      {r.status === "need_info" && (
                        <div className="mt-5 rounded-2xl border border-[#FF6B4A]/35 bg-[#FF6B4A]/8 p-4">
                          <div className="text-xs font-semibold text-[#b93822]">
                            Coordinator requested additional information
                          </div>
                          {respondingId === r.id ? (
                            <form onSubmit={handleRespondNeedInfo} className="mt-3 space-y-2">
                              <textarea
                                required
                                rows={2}
                                value={respMessage}
                                onChange={(e) => setRespMessage(e.target.value)}
                                placeholder="Provide the requested details..."
                                className="w-full rounded-xl border border-[#12102B]/14 bg-white px-3.5 py-2 text-xs"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="submit"
                                  disabled={sendingResp}
                                  aria-label={sendingResp ? "Sending request response" : undefined}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-[#5B4BDB] px-4 py-2 text-xs font-semibold text-white"
                                >
                                  {sendingResp ? <LoadingSpinner label="Sending request response" size="sm" /> : <><Send size={12} /> Send Response</>}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRespondingId(null)}
                                  className="rounded-full px-3 py-2 text-xs text-[#5d5780]"
                                >
                                  Cancel
                                </button>
                              </div>
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setRespondingId(r.id)}
                              className="mt-2 rounded-full bg-[#FF6B4A] px-4 py-2 text-xs font-semibold text-[#1a0a05]"
                            >
                              Reply with Clarification
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>
            )}

            {tab === "new" && (
              <form
                onSubmit={handleSubmitAidRequest}
                className="max-w-3xl space-y-5 rounded-[24px] border border-[#12102B]/10 bg-white p-6 sm:p-8"
              >
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-xl font-medium">
                    <FilePlus2 size={20} className="text-[#5B4BDB]" /> New Humanitarian Aid Request
                  </h2>
                  {!isVerified && (
                    <span className="rounded-full bg-[#FF6B4A]/15 px-3 py-1 text-xs font-semibold text-[#b93822]">
                      Verification Pending
                    </span>
                  )}
                </div>

                {!isVerified && (
                  <div className="rounded-2xl border border-[#FF6B4A]/35 bg-[#FF6B4A]/10 p-4 text-xs text-[#b93822]">
                    Beneficiary accounts can submit aid requests once verified by an Athar
                    administrator.
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">Category</label>
                    <select
                      value={catId}
                      onChange={(e) => setCatId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    >
                      {(meta?.aid_categories ?? [
                        { id: 1, name: "Food" },
                        { id: 2, name: "Medical" },
                        { id: 3, name: "Education" },
                        { id: 4, name: "Housing" },
                        { id: 5, name: "Livelihood" },
                      ]).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">Urgency</label>
                    <select
                      value={urgency}
                      onChange={(e) =>
                        setUrgency(e.target.value as "standard" | "high" | "critical")
                      }
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    >
                      <option value="standard">Standard</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5d5780]">Request Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Monthly winter food staples for household"
                    className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      Assistance Type
                    </label>
                    <input
                      type="text"
                      required
                      value={assistanceType}
                      onChange={(e) => setAssistanceType(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      Quantity / Scope
                    </label>
                    <input
                      type="text"
                      required
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      Estimated Amount (MAD)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={amountRequested}
                      onChange={(e) => setAmountRequested(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      People Directly Affected
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={affectedPeople}
                      onChange={(e) => setAffectedPeople(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      Short Summary
                    </label>
                    <input
                      type="text"
                      required
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      placeholder="One-line summary"
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5d5780]">
                    Personal Situation
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={situation}
                    onChange={(e) => setSituation(e.target.value)}
                    placeholder="Explain your household circumstances honestly..."
                    className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5d5780]">
                    Why Assistance Is Needed
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={whyNeeded}
                    onChange={(e) => setWhyNeeded(e.target.value)}
                    placeholder="How will this aid stabilize your household?"
                    className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      Supporting Evidence (PDF, JPG, PNG)
                    </label>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      Document Category
                    </label>
                    <select
                      value={docCatId}
                      onChange={(e) => setDocCatId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    >
                      {(meta?.document_categories ?? [{ id: 1, name: "Identity" }]).map((dc) => (
                        <option key={dc.id} value={dc.id}>
                          {dc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!isVerified || submittingReq}
                  aria-label={submittingReq ? "Submitting aid request" : undefined}
                  className="cursor-pointer rounded-full bg-[#FF6B4A] px-7 py-3.5 text-xs font-semibold text-[#1a0a05] disabled:opacity-50"
                >
                  {submittingReq ? <LoadingSpinner label="Submitting aid request" size="sm" /> : "Submit Aid Request"}
                </button>
              </form>
            )}

            {tab === "distributions" && (
              <div className="space-y-4">
                {distributions.length === 0 ? (
                  <div className="rounded-[24px] border border-[#12102B]/10 bg-white p-10 text-center text-sm text-[#5d5780]">
                    No aid distributions scheduled for your household yet.
                  </div>
                ) : (
                  distributions.map((dist) => (
                    <div
                      key={dist.id}
                      className="rounded-[24px] border border-[#12102B]/10 bg-white p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="font-mono text-xs font-semibold text-[#5B4BDB]">
                            {dist.reference}
                          </span>
                          <h3 className="mt-1 flex items-center gap-2 text-lg font-medium">
                            <Package size={18} className="text-[#FF6B4A]" /> {dist.title}
                          </h3>
                        </div>
                        <span className="rounded-full bg-[#eceaff] px-3.5 py-1 text-xs font-semibold capitalize text-[#5B4BDB]">
                          {dist.status.replace(/_/g, " ")} ({dist.progress_percentage}%)
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-[#5d5780]">
                        Location: {dist.location} · Scheduled:{" "}
                        {new Date(dist.scheduled_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "profile" && (
              <form
                onSubmit={handleSaveProfile}
                className="max-w-2xl space-y-4 rounded-[24px] border border-[#12102B]/10 bg-white p-6"
              >
                <h2 className="text-xl font-medium">Household Profile</h2>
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
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      Household Size
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={household}
                      onChange={(e) => setHousehold(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5d5780]">Situation</label>
                  <textarea
                    rows={3}
                    value={benSituation}
                    onChange={(e) => setBenSituation(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-[#f7f7fc] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  aria-label={savingProfile ? "Saving household profile" : undefined}
                  className="cursor-pointer rounded-full bg-[#FF6B4A] px-7 py-3 text-xs font-semibold text-[#1a0a05]"
                >
                  {savingProfile ? <LoadingSpinner label="Saving household profile" size="sm" /> : "Save Household Profile"}
                </button>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
