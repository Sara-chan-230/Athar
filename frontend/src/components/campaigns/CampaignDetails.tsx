import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { LoadingSpinner } from "../ui/LoadingSpinner";
import { formatShortDate, type AtlasCampaign } from "../../services/atlasService";
import { useAuthUser } from "../../hooks/useAuthUser";
import {
  fetchVolunteerApplications,
  submitVolunteerApplication,
  type VolunteerSessionApplication,
} from "../../services/campaignsService";
import { useToast } from "../../context/ToastContext";

interface CampaignDetailsProps {
  campaign: AtlasCampaign | null;
  onClose: () => void;
  reducedMotion: boolean;
}

export default function CampaignDetails({
  campaign,
  onClose,
  reducedMotion,
}: CampaignDetailsProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const user = useAuthUser();
  const toast = useToast();

  const [applyOpen, setApplyOpen] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [availability, setAvailability] = useState("Weekends");
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [sessionApplications, setSessionApplications] = useState<VolunteerSessionApplication[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [applicationsError, setApplicationsError] = useState<string | null>(null);
  const [applicationsReloadToken, setApplicationsReloadToken] = useState(0);

  useEffect(() => {
    setApplyOpen(false);
    setApplyError(null);
    setNotes("");
    if (campaign?.sessions?.[0]) {
      setSelectedSessionId(String(campaign.sessions[0].id));
    } else {
      setSelectedSessionId("");
    }
  }, [campaign]);

  useEffect(() => {
    let active = true;
    if (user?.role !== "helper" || campaign?.type !== "volunteering") {
      setSessionApplications([]);
      setApplicationsLoading(false);
      setApplicationsError(null);
      return () => {
        active = false;
      };
    }

    setApplicationsLoading(true);
    setApplicationsError(null);
    void fetchVolunteerApplications()
      .then((applications) => {
        if (active) setSessionApplications(applications);
      })
      .catch((error: unknown) => {
        if (active) {
          setSessionApplications([]);
          setApplicationsError(
            error instanceof Error
              ? error.message
              : "Your session applications could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setApplicationsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [campaign?.id, campaign?.type, user?.role, applicationsReloadToken]);

  useEffect(() => {
    if (!campaign) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";

    if (panelRef.current && !reducedMotion) {
      gsap.fromTo(
        panelRef.current,
        { y: 28, opacity: 0, scale: 0.98 },
        { y: 0, opacity: 1, scale: 1, duration: 0.36, ease: "power3.out" },
      );
    }

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [campaign, onClose, reducedMotion]);

  if (!campaign) return null;

  const isDonation = campaign.type === "donation";
  const isBeneficiary = user?.role === "beneficiary";
  const selectedApplication = sessionApplications.find(
    (application) => String(application.session_id) === selectedSessionId,
  );
  const selectedApplicationStatus =
    selectedApplication?.status === "pending"
      ? {
          title: "Request submitted",
          message: "Your request is awaiting coordinator approval.",
        }
      : selectedApplication?.status === "approved"
        ? {
            title: "Request approved",
            message: "Your participation in this session is approved.",
          }
        : selectedApplication?.status === "rejected"
          ? {
              title: "Request not approved",
              message:
                selectedApplication.rejection_reason ||
                "Your request was not approved by the campaign coordinator.",
            }
          : selectedApplication && selectedApplication.status !== "cancelled"
            ? {
                title: "Request status",
                message: `Your request is ${selectedApplication.status}.`,
              }
            : null;

  const handleApplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (
      !user ||
      submitting ||
      applicationsLoading ||
      applicationsError ||
      !selectedSessionId ||
      (selectedApplication && selectedApplication.status !== "cancelled")
    ) {
      return;
    }
    setApplyError(null);
    setSubmitting(true);
    try {
      const response = await submitVolunteerApplication({
        campaignId: String(campaign.id),
        sessionId: Number(selectedSessionId),
        fullName: user.full_name,
        email: user.email,
        availability,
        notes: notes.trim() || "Ready to support this initiative.",
      });
      if (!response.ok) {
        throw new Error("The volunteering service did not confirm your request.");
      }
      setSessionApplications((current) => [
        ...current.filter(
          (application) => application.session_id !== response.application.session_id,
        ),
        response.application,
      ]);
      setApplyOpen(false);
      toast.success(
        "Volunteer application submitted",
        `Your request for ${campaign.title} is now pending coordinator approval.`,
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not submit your volunteer application.";
      setApplyError(msg);
      toast.error("Application could not be submitted", msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#12102B]/55 backdrop-blur-sm"
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={campaign.title}
        className="relative z-10 max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[28px] bg-white text-[#12102B] shadow-[0_32px_90px_-20px_rgba(18,16,43,0.45)]"
      >
        {/* Cover Image */}
        <div className="relative aspect-[21/9] min-h-[220px] w-full overflow-hidden bg-[#f7f7fc]">
          <img
            src={campaign.cover_image}
            alt={campaign.title}
            className="block h-full w-full object-cover object-center"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close campaign details"
            className="absolute top-4 right-4 grid size-10 cursor-pointer place-items-center rounded-full bg-white/95 text-[#12102B] shadow-md transition hover:bg-[#FF6B4A] hover:text-white"
          >
            <X size={18} aria-hidden="true" />
          </button>
          <span
            className={`absolute bottom-4 left-6 rounded-full px-3.5 py-1 text-[11px] font-semibold tracking-wider uppercase ${
              isDonation
                ? "bg-[#FF6B4A] text-[#1a0a05]"
                : "bg-[#5B4BDB] text-white"
            }`}
          >
            {isDonation ? "Donation campaign" : "Volunteering campaign"}
          </span>
        </div>

        <div className="p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#5d5780]">
            <span className="font-semibold text-[#5B4BDB] uppercase">
              {campaign.category.name}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin size={13} className="text-[#FF6B4A]" aria-hidden="true" />
              {campaign.city}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar size={13} className="text-[#5B4BDB]" aria-hidden="true" />
              {formatShortDate(campaign.starts_at)} — {formatShortDate(campaign.ends_at)}
            </span>
          </div>

          <h2 className="mt-3 text-2xl font-medium tracking-[-0.03em] text-[#12102B] sm:text-4xl">
            {campaign.title}
          </h2>

          <p className="mt-4 text-base leading-relaxed text-[#5d5780]">
            {campaign.description}
          </p>

          {/* Type-Specific Details */}
          {isDonation ? (
            <div className="mt-8 rounded-2xl border border-[#12102B]/10 bg-[#f7f7fc] p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-[#5d5780] uppercase">
                    Collected
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-[#12102B]">
                    {(campaign.collected_amount ?? 0).toLocaleString()} {campaign.currency}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold tracking-wider text-[#5d5780] uppercase">
                    Goal
                  </p>
                  <p className="mt-1 text-lg font-medium text-[#5d5780]">
                    {(campaign.goal_amount ?? 0).toLocaleString()} {campaign.currency} (
                    {campaign.progress_pct}%)
                  </p>
                </div>
              </div>

              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#FF6B4A]/15">
                <div
                  className="h-full rounded-full bg-[#FF6B4A]"
                  style={{ width: `${campaign.progress_pct ?? 0}%` }}
                />
              </div>
              {(campaign.demo_donation_count ?? 0) > 0 && (
                <p className="mt-2 text-[11px] leading-relaxed text-[#746e87]">
                  Includes {campaign.demo_donation_count} recorded {campaign.demo_donation_count === 1 ? "contribution" : "contributions"} ({(campaign.demo_collected_amount ?? 0).toLocaleString()} {campaign.currency}).
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#12102B]/10 pt-5">
                <p className="max-w-md text-xs leading-relaxed text-[#5d5780]">
                  {isBeneficiary
                    ? "Beneficiary accounts cannot submit donations."
                    : "Helpers can record a contribution and download an Athar confirmation receipt."}
                </p>
                {!isBeneficiary && (
                  <Link
                    to={`/donate/${campaign.id}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-2 rounded-full bg-[#FF6B4A] px-7 py-3 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105"
                  >
                    <HeartHandshake size={16} aria-hidden="true" />
                    <span>Donate Now</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-8 space-y-6">
              {/* Volunteering Requirements */}
              <div className="grid gap-4 rounded-2xl border border-[#5B4BDB]/20 bg-[#f7f7fc] p-6 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-[#5B4BDB] uppercase">
                    Minimum age
                  </p>
                  <p className="mt-1 text-base font-semibold text-[#12102B]">
                    {campaign.min_age ?? 18}+ years
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-[#5B4BDB] uppercase">
                    Minimum interval
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-base font-semibold text-[#12102B]">
                    <Clock size={14} className="text-[#5B4BDB]" aria-hidden="true" />
                    {campaign.min_interval_days ?? 7} days
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-[#5B4BDB] uppercase">
                    Approval
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-base font-semibold text-[#12102B]">
                    <ShieldCheck size={14} className="text-[#5B4BDB]" aria-hidden="true" />
                    {campaign.requires_approval ? "Coordinator approval" : "Open entry"}
                  </p>
                </div>
                {campaign.requirements && (
                  <p className="border-t border-[#12102B]/10 pt-3 text-xs leading-relaxed text-[#5d5780] sm:col-span-3">
                    <strong>Requirements:</strong> {campaign.requirements}
                  </p>
                )}
              </div>

              {/* Available Sessions */}
              <div>
                <h3 className="text-sm font-semibold tracking-wider text-[#12102B] uppercase">
                  Available sessions ({campaign.sessions.length})
                </h3>
                <div className="mt-3 space-y-3">
                  {campaign.sessions.map((session) => (
                    <div
                      key={session.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-[#12102B]/10 bg-white p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#12102B]">
                          {session.title}
                        </p>
                        <p className="mt-1 text-xs text-[#5d5780]">
                          {session.city} · {session.location}
                        </p>
                        <p className="mt-1 text-xs text-[#5B4BDB]">
                          {formatShortDate(session.starts_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f7fc] px-3 py-1.5 text-xs font-medium text-[#12102B]">
                          <Users size={13} className="text-[#5B4BDB]" aria-hidden="true" />
                          {session.participations_count}/{session.capacity} spots
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {user?.role === "helper" && campaign.sessions.length > 1 && (
                <label className="block rounded-2xl border border-[#12102B]/10 bg-white p-4">
                  <span className="block text-xs font-medium text-[#5d5780]">
                    Select a session to check your application status
                  </span>
                  <select
                    value={selectedSessionId}
                    onChange={(event) => {
                      setSelectedSessionId(event.target.value);
                      setApplyError(null);
                    }}
                    className="mt-2 w-full rounded-xl border border-[#12102B]/14 bg-white px-3.5 py-2.5 text-sm text-[#12102B]"
                  >
                    {campaign.sessions.map((session) => (
                      <option key={session.id} value={session.id}>
                        {session.title} — {formatShortDate(session.starts_at)}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {user?.role === "helper" && applicationsLoading ? (
                <div className="flex justify-center rounded-2xl border border-[#12102B]/10 p-5">
                  <LoadingSpinner label="Checking your session application" />
                </div>
              ) : user?.role === "helper" && applicationsError ? (
                <div className="rounded-2xl border border-[#FF6B4A]/35 bg-[#FF6B4A]/10 p-5" role="alert">
                  <p className="text-sm text-[#9a3412]">{applicationsError}</p>
                  <button
                    type="button"
                    onClick={() => setApplicationsReloadToken((token) => token + 1)}
                    className="mt-3 cursor-pointer text-xs font-semibold text-[#5B4BDB] underline"
                  >
                    Try again
                  </button>
                </div>
              ) : selectedApplicationStatus ? (
                <div className="rounded-2xl border border-[#0e9f6e]/30 bg-[#0e9f6e]/10 p-5" role="status">
                  <p className="flex items-center gap-2 text-sm font-semibold text-[#0e9f6e]">
                    <CheckCircle2 size={18} aria-hidden="true" />
                    {selectedApplicationStatus.title}
                  </p>
                  <p className="mt-1 text-sm text-[#5d5780]">
                    {selectedApplicationStatus.message}
                  </p>
                  <Link
                    to="/helper"
                    onClick={onClose}
                    className="mt-3 inline-block text-xs font-semibold text-[#5B4BDB] underline"
                  >
                    View your Helper Dashboard
                  </Link>
                </div>
              ) : applyOpen && user?.role === "helper" ? (
                <form
                  onSubmit={handleApplySubmit}
                  className="space-y-4 rounded-2xl border border-[#5B4BDB]/25 bg-[#f7f7fc] p-5"
                >
                  <h4 className="text-sm font-semibold text-[#12102B]">
                    Submit Session Participation Request
                  </h4>
                  {applyError && (
                    <div className="rounded-xl border border-[#FF6B4A]/35 bg-[#FF6B4A]/10 px-4 py-2.5 text-xs text-[#b93822]">
                      <p>{applyError}</p>
                      {applyError.toLowerCase().includes("volunteer profile") && (
                        <Link
                          to="/helper"
                          onClick={onClose}
                          className="mt-1.5 inline-block font-semibold text-[#5B4BDB] underline"
                        >
                          Complete your Volunteer Profile in Helper Dashboard →
                        </Link>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      Availability Note
                    </label>
                    <input
                      type="text"
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-white px-3.5 py-2.5 text-sm text-[#12102B]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5d5780]">
                      Motivation Message
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Share relevant experience or why you would like to join this session..."
                      className="mt-1 w-full rounded-xl border border-[#12102B]/14 bg-white px-3.5 py-2.5 text-sm text-[#12102B]"
                    />
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setApplyOpen(false)}
                      className="rounded-full border border-[#12102B]/15 px-5 py-2 text-xs font-medium text-[#5d5780]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      aria-label={submitting ? "Submitting participation request" : undefined}
                      className="cursor-pointer rounded-full bg-[#5B4BDB] px-6 py-2.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                    >
                      {submitting ? <LoadingSpinner label="Submitting participation request" size="sm" /> : "Confirm Participation Request"}
                    </button>
                  </div>
                </form>
              ) : isBeneficiary ? (
                <p
                  role="note"
                  className="rounded-2xl border border-[#5B4BDB]/20 bg-[#f7f7fc] px-5 py-4 text-sm leading-relaxed text-[#5d5780]"
                >
                  Beneficiary accounts cannot join volunteer campaigns. You can still view
                  the campaign details and available sessions.
                </p>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#12102B]/10 pt-5">
                  <p className="text-xs text-[#5d5780]">
                    {user?.role === "helper"
                      ? selectedApplication?.status === "cancelled"
                        ? "Your previous request was cancelled. You may request this session again."
                        : campaign.sessions.length === 0
                          ? "There are no available sessions to join right now."
                          : "Apply directly to an upcoming field session with your Helper account."
                      : "Sign in as a Helper to request participation in an open session."}
                  </p>
                  {user?.role === "helper" ? (
                    campaign.sessions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setApplyOpen(true)}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#5B4BDB] px-7 py-3 text-sm font-semibold text-white transition hover:brightness-110"
                      >
                        <Users size={16} aria-hidden="true" />
                        <span>
                          {selectedApplication?.status === "cancelled"
                            ? "Request to join again"
                            : "Join campaign"}
                        </span>
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </button>
                    )
                  ) : (
                    <Link
                      to="/login"
                      state={{ from: `/campaigns?id=${campaign.id}` }}
                      onClick={onClose}
                      className="inline-flex items-center gap-2 rounded-full bg-[#5B4BDB] px-7 py-3 text-sm font-semibold text-white transition hover:brightness-110"
                    >
                      <Users size={16} aria-hidden="true" />
                      <span>Sign in to join</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
