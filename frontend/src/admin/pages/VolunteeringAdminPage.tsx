import { useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  MapPin,
  Search,
  ShieldAlert,
  Users,
  XCircle,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import type {
  AttendanceState,
  VolunteerApplicationRecord,
  VolunteerProfileReview,
} from "../types";
import { EmptyState, SectionHeader } from "../components/ui/primitives";
import ConfirmDialog, { type ConfirmRequest } from "../components/ui/ConfirmDialog";
import Drawer from "../components/ui/Drawer";
import DocumentViewer, { type ViewableDocument } from "../components/ui/DocumentViewer";

type WorkflowTab = "needs-review" | "ready" | "approved" | "attendance";

type EligibilityCheck = {
  label: string;
  state: "passed" | "warning" | "failed";
  detail: string;
};

const PAGE_SIZE = 8;

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function shortDate(value: string) {
  const iso = value.split(" ")[0].split(" · ")[0];
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function VolunteeringAdminPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);

  const [tab, setTab] = useState<WorkflowTab>("needs-review");
  const [query, setQuery] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [eligibilityFilter, setEligibilityFilter] = useState("all");
  const [sort, setSort] = useState<"applied" | "date" | "name">("applied");
  const [page, setPage] = useState(1);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);
  const [docModal, setDocModal] = useState<{ docs: ViewableDocument[]; index: number } | null>(null);

  const getProfile = (userId: string) =>
    state.volunteerProfiles.find((profile) => profile.userId === userId) ?? null;

  const getSession = (app: VolunteerApplicationRecord) =>
    state.sessions.find((session) => session.id === app.sessionId) ?? null;

  const previousCount = (userId: string) =>
    state.applications.filter(
      (app) => app.userId === userId && (app.status === "approved" || app.attendance === "attended"),
    ).length;

  const eligibilityChecks = (app: VolunteerApplicationRecord): EligibilityCheck[] => {
    const profile = getProfile(app.userId);
    const session = getSession(app);
    const conflict = state.applications.some(
      (other) =>
        other.id !== app.id &&
        other.status === "approved" &&
        other.userId === app.userId &&
        other.sessionDate.split(" ")[0] === app.sessionDate.split(" ")[0],
    );

    const profileApproved = profile?.status === "approved";
    const sessionOpen = Boolean(session && session.status !== "cancelled" && session.status !== "completed");
    const seats = session
      ? session.capacity - session.registeredCount
      : app.capacity - app.enrolledCount;
    const capacityAvailable = seats > 0;
    const requirementsSatisfied =
      profileApproved &&
      (!app.requirements.toLowerCase().includes("minimum age") ||
        (profile?.age ?? 0) >= 18);

    return [
      {
        label: "Volunteer profile approved",
        state: profileApproved ? "passed" : "failed",
        detail: profileApproved
          ? "The volunteer profile has already been verified."
          : "The complete volunteer profile must be approved before participation.",
      },
      {
        label: "Session open",
        state: sessionOpen ? "passed" : "failed",
        detail: sessionOpen
          ? "Registration is open for this session."
          : "This session is closed, completed, or cancelled.",
      },
      {
        label: "Available capacity",
        state: capacityAvailable ? "passed" : "failed",
        detail: capacityAvailable
          ? `${seats} seat${seats === 1 ? "" : "s"} remaining.`
          : "This session is full.",
      },
      {
        label: "Campaign requirements",
        state: requirementsSatisfied
          ? "passed"
          : profileApproved
            ? "warning"
            : "failed",
        detail: requirementsSatisfied
          ? app.requirements
          : `Review: ${app.requirements}`,
      },
      {
        label: "Scheduling conflict",
        state: conflict ? "failed" : "passed",
        detail: conflict
          ? "The volunteer already has an approved session on this date."
          : "No scheduling conflict detected.",
      },
    ];
  };

  const isEligible = (app: VolunteerApplicationRecord) =>
    eligibilityChecks(app).every((check) => check.state !== "failed");

  const canBulkApprove = (app: VolunteerApplicationRecord) =>
    app.status === "pending" &&
    eligibilityChecks(app).every((check) => check.state === "passed");

  const pendingProfiles = useMemo(
    () => state.volunteerProfiles.filter((profile) => profile.status === "pending"),
    [state.volunteerProfiles],
  );

  const tabCounts = useMemo(() => {
    const needsReview = pendingProfiles.length +
      state.applications.filter((app) =>
        app.status === "pending" &&
        !isEligible(app),
      ).length;
    const ready = state.applications.filter(canBulkApprove).length;
    const approved = state.applications.filter((app) => app.status === "approved").length;
    const attendance = state.applications.filter(
      (app) => app.status === "approved" && app.attendance !== "attended",
    ).length;
    return { needsReview, ready, approved, attendance };
  }, [state.applications, pendingProfiles, state.volunteerProfiles, state.sessions]);

  const campaigns = useMemo(
    () => Array.from(new Set(state.applications.map((app) => app.campaignTitle))).sort(),
    [state.applications],
  );
  const cities = useMemo(
    () => Array.from(new Set(state.applications.map((app) => app.city))).sort(),
    [state.applications],
  );

  const filteredApplications = useMemo(() => {
    let list = state.applications.filter((app) => {
      if (tab === "needs-review") {
        if (app.status !== "pending" || isEligible(app)) return false;
      }
      if (tab === "ready") {
        if (!canBulkApprove(app)) return false;
      }
      if (tab === "approved") {
        if (app.status !== "approved") return false;
      }
      if (tab === "attendance") {
        if (app.status !== "approved" || app.attendance === "attended") return false;
      }

      const profile = getProfile(app.userId);
      const q = query.trim().toLowerCase();
      if (
        q &&
        !app.name.toLowerCase().includes(q) &&
        !app.campaignTitle.toLowerCase().includes(q) &&
        !app.sessionTitle.toLowerCase().includes(q) &&
        !app.city.toLowerCase().includes(q) &&
        !app.skills.toLowerCase().includes(q)
      ) return false;
      if (campaignFilter !== "all" && app.campaignTitle !== campaignFilter) return false;
      if (cityFilter !== "all" && app.city !== cityFilter) return false;
      if (statusFilter !== "all") {
        if (statusFilter === "profile-pending" && profile?.status !== "pending") return false;
        if (statusFilter === "profile-approved" && profile?.status !== "approved") return false;
        if (statusFilter === "session-full") {
          const session = getSession(app);
          const remaining = session
            ? session.capacity - session.registeredCount
            : app.capacity - app.enrolledCount;
          if (remaining > 0) return false;
        }
      }
      if (eligibilityFilter !== "all") {
        const checks = eligibilityChecks(app);
        if (eligibilityFilter === "ready" && !isEligible(app)) return false;
        if (eligibilityFilter === "warning" && !checks.some((check) => check.state === "warning")) return false;
        if (eligibilityFilter === "failed" && !checks.some((check) => check.state === "failed")) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "date") return a.sessionDate.localeCompare(b.sessionDate);
      return b.appliedAt.localeCompare(a.appliedAt);
    });
    return list;
  }, [
    state.applications,
    tab,
    query,
    campaignFilter,
    cityFilter,
    statusFilter,
    eligibilityFilter,
    sort,
    state.volunteerProfiles,
    state.sessions,
  ]);

  const profileQueue = useMemo(() => {
    if (tab !== "needs-review") return [];
    return pendingProfiles.filter((profile) => {
      const q = query.trim().toLowerCase();
      if (q && !profile.fullName.toLowerCase().includes(q) && !profile.city.toLowerCase().includes(q)) return false;
      if (cityFilter !== "all" && profile.city !== cityFilter) return false;
      return !state.applications.some(
        (app) => app.userId === profile.userId && app.status === "pending",
      );
    });
  }, [tab, pendingProfiles, query, cityFilter, state.applications]);

  const pageItems = filteredApplications.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(filteredApplications.length / PAGE_SIZE));

  useLayoutEffect(() => {
    setPage(1);
    setSelectedIds(new Set());
  }, [tab, query, campaignFilter, cityFilter, statusFilter, eligibilityFilter, sort]);

  useLayoutEffect(() => {
    if (!rowsRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const rows = rowsRef.current.querySelectorAll("[data-volunteer-row]");
    gsap.fromTo(rows, { opacity: 0, y: 10 }, {
      opacity: 1,
      y: 0,
      duration: 0.36,
      stagger: 0.04,
      ease: "power2.out",
      clearProps: "transform",
    });
  }, [tab, page, query, campaignFilter, cityFilter, statusFilter, eligibilityFilter, sort]);

  const selectedApp =
    state.applications.find((app) => app.id === selectedAppId) ?? null;
  const selectedProfile =
    state.volunteerProfiles.find((profile) => profile.id === selectedProfileId) ??
    (selectedApp ? getProfile(selectedApp.userId) : null);
  const selectedSession = selectedApp ? getSession(selectedApp) : null;
  const selectedChecks = selectedApp ? eligibilityChecks(selectedApp) : [];

  const approveParticipation = (app: VolunteerApplicationRecord) => {
    const profile = getProfile(app.userId);
    if (profile?.status !== "approved") {
      setConfirmReq({
        title: "Volunteer profile approval is required",
        message: "This volunteer profile is not verified yet. Approve the profile first or reject this participation request.",
        confirmLabel: "Review Profile",
        tone: "primary",
        onConfirm: () => {
          setConfirmReq(null);
          setSelectedProfileId(profile?.id ?? null);
        },
        onCancel: () => setConfirmReq(null),
      });
      return;
    }
    if (!isEligible(app)) {
      setConfirmReq({
        title: "Participation cannot be approved",
        message: "At least one mandatory eligibility check failed. Review the checklist before changing this request.",
        confirmLabel: "Open Quick Review",
        tone: "primary",
        onConfirm: () => {
          setConfirmReq(null);
          setSelectedAppId(app.id);
        },
        onCancel: () => setConfirmReq(null),
      });
      return;
    }
    actions.setApplicationStatus(app.id, "approved");
  };

  const rejectParticipation = (app: VolunteerApplicationRecord) => {
    setConfirmReq({
      title: `Reject ${app.name}?`,
      message: `This rejects the participation request for ${app.sessionTitle}.`,
      confirmLabel: "Reject Request",
      tone: "danger",
      reasonLabel: "Rejection reason",
      reasonRequired: true,
      onConfirm: (reason) => {
        setConfirmReq(null);
        actions.setApplicationStatus(app.id, "rejected", reason);
      },
      onCancel: () => setConfirmReq(null),
    });
  };

  const requestProfileInfo = (profile: VolunteerProfileReview) => {
    setConfirmReq({
      title: `Request more information from ${profile.fullName}?`,
      message: "Ask the volunteer to clarify missing information or submit an additional document.",
      confirmLabel: "Send Request",
      tone: "primary",
      reasonLabel: "Information requested",
      reasonRequired: true,
      onConfirm: (note) => {
        setConfirmReq(null);
        actions.reviewVolunteerProfile(profile.id, "need_info", note);
      },
      onCancel: () => setConfirmReq(null),
    });
  };

  const openDocs = (profile: VolunteerProfileReview, index = 0) => {
    setDocModal({
      docs: profile.certificates.map((certificate) => ({
        id: certificate.id,
        name: certificate.name,
        docType: "Certificate",
        format: certificate.format,
        uploadedAt: certificate.uploadedAt,
        size: "Local mock file",
        verified: certificate.verified,
        previewUrl: certificate.previewUrl,
        notes: certificate.notes,
      })),
      index,
    });
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const eligibleSelected = pageItems.filter(
    (app) => selectedIds.has(app.id) && canBulkApprove(app),
  );

  const bulkApprove = () => {
    if (eligibleSelected.length === 0) return;
    const sessions = new Set(eligibleSelected.map((app) => app.sessionId));
    setConfirmReq({
      title: `Approve ${eligibleSelected.length} participation requests?`,
      message: `You are about to approve ${eligibleSelected.length} participation requests across ${sessions.size} session${sessions.size === 1 ? "" : "s"}. All selected requests passed mandatory eligibility checks.`,
      confirmLabel: `Approve ${eligibleSelected.length}`,
      tone: "primary",
      onConfirm: () => {
        setConfirmReq(null);
        eligibleSelected.forEach((app) => actions.setApplicationStatus(app.id, "approved"));
        setSelectedIds(new Set());
      },
      onCancel: () => setConfirmReq(null),
    });
  };

  const tabs: Array<{ id: WorkflowTab; label: string; count: number }> = [
    { id: "needs-review", label: "Needs Review", count: tabCounts.needsReview },
    { id: "ready", label: "Ready to Approve", count: tabCounts.ready },
    { id: "approved", label: "Approved & Scheduled", count: tabCounts.approved },
    { id: "attendance", label: "Attendance", count: tabCounts.attendance },
  ];

  return (
    <div ref={rootRef} className="volunteer-center">
      <SectionHeader
        eyebrow="Operations · Volunteering"
        title="Volunteer Management"
        description="Review volunteer profiles, manage participation requests, and monitor attendance."
      />

      <div data-enter className="volunteer-kpis">
        <div className="volunteer-kpi">
          <span>Pending profiles</span>
          <strong>{pendingProfiles.length}</strong>
        </div>
        <div className="volunteer-kpi">
          <span>Requests awaiting review</span>
          <strong>{tabCounts.needsReview}</strong>
        </div>
        <div className="volunteer-kpi">
          <span>Ready to approve</span>
          <strong>{tabCounts.ready}</strong>
        </div>
        <div className="volunteer-kpi">
          <span>Sessions with seats</span>
          <strong>{state.sessions.filter((session) => session.status === "upcoming" && session.registeredCount < session.capacity).length}</strong>
        </div>
        <div className="volunteer-kpi">
          <span>Attendance to verify</span>
          <strong>{tabCounts.attendance}</strong>
        </div>
      </div>

      <div data-enter className="volunteer-toolbar">
        <div className="volunteer-tabs" role="tablist">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={tab === item.id ? "is-active" : ""}
              onClick={() => setTab(item.id)}
            >
              {item.label}
              <span>{item.count}</span>
            </button>
          ))}
        </div>

        <div className="volunteer-filters">
          <div className="ath-search">
            <Search size={14} />
            <input
              className="ath-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search volunteer, campaign, session or city"
            />
          </div>
          <select className="ath-select" value={campaignFilter} onChange={(event) => setCampaignFilter(event.target.value)} aria-label="Campaign filter">
            <option value="all">All campaigns</option>
            {campaigns.map((campaign) => <option key={campaign} value={campaign}>{campaign}</option>)}
          </select>
          <select className="ath-select" value={cityFilter} onChange={(event) => setCityFilter(event.target.value)} aria-label="City filter">
            <option value="all">All cities</option>
            {cities.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
          <select className="ath-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Profile status filter">
            <option value="all">All statuses</option>
            <option value="profile-pending">Profile pending</option>
            <option value="profile-approved">Profile approved</option>
            <option value="session-full">Session full</option>
          </select>
          <select className="ath-select" value={eligibilityFilter} onChange={(event) => setEligibilityFilter(event.target.value)} aria-label="Eligibility filter">
            <option value="all">All eligibility</option>
            <option value="ready">Ready</option>
            <option value="warning">Warnings</option>
            <option value="failed">Failed</option>
          </select>
          <select className="ath-select" value={sort} onChange={(event) => setSort(event.target.value as "applied" | "date" | "name")} aria-label="Sort requests">
            <option value="applied">Newest applied</option>
            <option value="date">Session date</option>
            <option value="name">Volunteer name</option>
          </select>
        </div>
      </div>

      {tab === "ready" && (
        <div data-enter className="volunteer-bulkbar">
          <label>
            <input
              type="checkbox"
              checked={pageItems.length > 0 && pageItems.every((app) => selectedIds.has(app.id))}
              onChange={(event) => {
                setSelectedIds((current) => {
                  const next = new Set(current);
                  pageItems.forEach((app) => {
                    if (canBulkApprove(app)) event.target.checked ? next.add(app.id) : next.delete(app.id);
                  });
                  return next;
                });
              }}
            />
            Select eligible requests on this page
          </label>
          <span>{eligibleSelected.length} selected</span>
          <button type="button" className="ath-btn ath-btn-primary ath-btn-sm" disabled={eligibleSelected.length === 0} onClick={bulkApprove}>
            <CheckCircle2 size={14} />
            Approve selected
          </button>
        </div>
      )}

      <div ref={rowsRef} className="volunteer-list" data-enter>
        {tab === "needs-review" && profileQueue.map((profile) => (
          <article key={profile.id} className="volunteer-request-row volunteer-profile-request-row" data-volunteer-row>
            <div className="volunteer-person">
              <span className="volunteer-avatar">{initials(profile.fullName)}</span>
              <div>
                <strong>{profile.fullName}</strong>
                <span>{profile.city} · Volunteer profile only</span>
              </div>
            </div>
            <div className="volunteer-request-main">
              <span className="ath-tag coral">Profile pending</span>
              <strong>{profile.skills.slice(0, 3).join(" · ")}</strong>
              <span>{profile.availability}</span>
            </div>
            <div className="volunteer-capacity">
              <span>Certificates</span>
              <strong>{profile.certificates.length} submitted</strong>
            </div>
            <div className="volunteer-actions">
              <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => setSelectedProfileId(profile.id)}>
                Quick Review
              </button>
              <button type="button" className="ath-btn ath-btn-primary ath-btn-sm" onClick={() => actions.reviewVolunteerProfile(profile.id, "approved", "Profile credentials verified.")}>
                Approve profile
              </button>
            </div>
          </article>
        ))}

        {pageItems.map((app) => {
          const profile = getProfile(app.userId);
          const session = getSession(app);
          const checks = eligibilityChecks(app);
          const remaining = session
            ? session.capacity - session.registeredCount
            : app.capacity - app.enrolledCount;
          const failed = checks.filter((check) => check.state === "failed");
          const warning = checks.filter((check) => check.state === "warning");

          return (
            <article key={app.id} className="volunteer-request-row" data-volunteer-row>
              {tab === "ready" && (
                <label className="volunteer-select">
                  <input type="checkbox" checked={selectedIds.has(app.id)} onChange={() => toggleSelected(app.id)} aria-label={`Select ${app.name}`} />
                </label>
              )}
              <div className="volunteer-person">
                <span className="volunteer-avatar">{initials(app.name)}</span>
                <div>
                  <strong>{app.name}</strong>
                  <span>{app.city} · {previousCount(app.userId)} previous participations</span>
                  <span className={`volunteer-profile-status ${profile?.status ?? "pending"}`}>
                    {profile?.status === "approved" ? "Profile approved" : "Profile pending"}
                  </span>
                </div>
              </div>
              <div className="volunteer-request-main">
                <span className="ath-tag">{app.campaignTitle}</span>
                <strong>{app.sessionTitle}</strong>
                <span><CalendarDays size={12} /> {shortDate(app.sessionDate)} · {app.sessionDate.includes("·") ? app.sessionDate.split("·")[1].trim() : "Time TBC"}</span>
                <span><MapPin size={12} /> {app.location}</span>
              </div>
              <div className="volunteer-capacity">
                <span>Session capacity</span>
                <strong>{session ? `${session.registeredCount} / ${session.capacity}` : `${app.enrolledCount} / ${app.capacity}`}</strong>
                <span className={remaining <= 0 ? "is-full" : ""}>
                  {remaining > 0 ? `${remaining} seats remaining` : "Session full"}
                </span>
              </div>
              <div className="volunteer-eligibility">
                {failed.length > 0 ? (
                  <span className="eligibility failed"><ShieldAlert size={12} /> {failed[0].label}: failed</span>
                ) : warning.length > 0 ? (
                  <span className="eligibility warning"><AlertTriangle size={12} /> Warning</span>
                ) : (
                  <span className="eligibility passed"><Check size={12} /> Ready to approve</span>
                )}
                {failed[0] && <small>{failed[0].detail}</small>}
              </div>
              <div className="volunteer-actions">
                <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => setSelectedAppId(app.id)}>
                  Quick Review
                </button>
                {tab !== "attendance" && tab !== "approved" && (
                  <>
                    <button type="button" className="ath-btn ath-btn-primary ath-btn-sm" disabled={!canBulkApprove(app)} onClick={() => approveParticipation(app)}>
                      <CheckCircle2 size={13} /> Approve
                    </button>
                    <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => rejectParticipation(app)}>
                      <XCircle size={13} /> Reject
                    </button>
                  </>
                )}
                {tab === "attendance" && (
                  <select
                    className="ath-select"
                    value={app.attendance}
                    onChange={(event) => actions.setParticipationAttendance(app.id, event.target.value as AttendanceState)}
                    aria-label={`Attendance for ${app.name}`}
                  >
                    <option value="pending">Awaiting check-in</option>
                    <option value="checked_in">Checked in</option>
                    <option value="attended">Attended</option>
                    <option value="absent">Absent</option>
                  </select>
                )}
              </div>
            </article>
          );
        })}

        {tab === "needs-review" && pageItems.length === 0 && profileQueue.length === 0 && (
          <EmptyState icon={<ClipboardCheck size={22} />} title="No requests need review" description="New and warning requests will appear here." />
        )}
        {tab !== "needs-review" && pageItems.length === 0 && (
          <EmptyState icon={<Users size={22} />} title="No matching volunteer requests" description="Change filters or switch to another workflow tab." />
        )}
      </div>

      {filteredApplications.length > PAGE_SIZE && (
        <div className="volunteer-pagination">
          <span>Page {page} of {totalPages}</span>
          <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm ath-btn-icon" disabled={page === 1} onClick={() => setPage((value) => value - 1)} aria-label="Previous page">
            <ChevronLeft size={14} />
          </button>
          <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm ath-btn-icon" disabled={page === totalPages} onClick={() => setPage((value) => value + 1)} aria-label="Next page">
            <ChevronRight size={14} />
          </button>
        </div>
      )}

      <Drawer open={Boolean(selectedApp || selectedProfile)} onClose={() => { setSelectedAppId(null); setSelectedProfileId(null); }} labelledBy="volunteer-review-title">
        {(selectedProfile || selectedApp) && (
          <div className="volunteer-review-drawer">
            <div className="volunteer-drawer-header">
              <span className="volunteer-drawer-eyebrow">Quick Review</span>
              <h2 id="volunteer-review-title">{selectedApp?.name ?? selectedProfile?.fullName}</h2>
              {selectedApp && (
                <p>{selectedApp.city} · {previousCount(selectedApp.userId)} previous participations</p>
              )}
            </div>

            {selectedProfile && (
              <section className="volunteer-review-section">
                <h3>Volunteer information</h3>
                <dl>
                  <div><dt>Email</dt><dd>{selectedProfile.email}</dd></div>
                  <div><dt>Phone</dt><dd>{selectedProfile.phone}</dd></div>
                  <div><dt>City</dt><dd>{selectedProfile.city}</dd></div>
                  <div><dt>Age</dt><dd>{selectedProfile.age} years</dd></div>
                  <div><dt>Availability</dt><dd>{selectedProfile.availability}</dd></div>
                  {selectedProfile.bloodType && <div><dt>Blood type</dt><dd>{selectedProfile.bloodType}</dd></div>}
                </dl>
                <div className="volunteer-detail-block">
                  <span>Skills</span>
                  <div>{selectedProfile.skills.map((skill) => <span key={skill} className="ath-tag">{skill}</span>)}</div>
                </div>
                <div className="volunteer-detail-block">
                  <span>Experience</span>
                  <p>{selectedProfile.experience}</p>
                </div>
                <div className="volunteer-detail-block">
                  <span>Submitted certificates</span>
                  {selectedProfile.certificates.map((certificate, index) => (
                    <button key={certificate.id} type="button" className="volunteer-document" onClick={() => openDocs(selectedProfile, index)}>
                      <FileText size={15} />
                      <span>
                        <strong>{certificate.name}</strong>
                        <small>{certificate.format.toUpperCase()} · {certificate.verified ? "Verified" : "Unchecked"}</small>
                      </span>
                      <ChevronRight size={14} />
                    </button>
                  ))}
                </div>
                {selectedProfile.status !== "approved" && (
                  <div className="volunteer-profile-action">
                    <button type="button" className="ath-btn ath-btn-primary ath-btn-sm" onClick={() => {
                      actions.reviewVolunteerProfile(selectedProfile.id, "approved", "Profile credentials verified.");
                      if (selectedApp) {
                        const sessionOpen =
                          !selectedSession ||
                          (selectedSession.status !== "cancelled" && selectedSession.status !== "completed");
                        const seats = selectedSession
                          ? selectedSession.capacity - selectedSession.registeredCount
                          : selectedApp.capacity - selectedApp.enrolledCount;
                        const ageRequirement =
                          !selectedApp.requirements.toLowerCase().includes("minimum age") ||
                          selectedProfile.age >= 18;
                        if (sessionOpen && seats > 0 && ageRequirement) {
                          actions.setApplicationStatus(selectedApp.id, "approved");
                        } else {
                          actions.toast(
                            "error",
                            "Profile approved",
                            "The participation remains pending because a session eligibility check failed.",
                          );
                        }
                      }
                      setSelectedAppId(null);
                      setSelectedProfileId(null);
                    }}>
                      Approve profile{selectedApp ? " & participation" : ""}
                    </button>
                    <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => requestProfileInfo(selectedProfile)}>
                      Request information
                    </button>
                  </div>
                )}
              </section>
            )}

            {selectedApp && (
              <>
                <section className="volunteer-review-section">
                  <h3>Participation request</h3>
                  <dl>
                    <div><dt>Campaign</dt><dd>{selectedApp.campaignTitle}</dd></div>
                    <div><dt>Session</dt><dd>{selectedApp.sessionTitle}</dd></div>
                    <div><dt>Date & time</dt><dd>{shortDate(selectedApp.sessionDate)} · {selectedApp.sessionDate.includes("·") ? selectedApp.sessionDate.split("·")[1].trim() : "Time TBC"}</dd></div>
                    <div><dt>Location</dt><dd>{selectedApp.location}</dd></div>
                    <div><dt>Capacity</dt><dd>{selectedSession ? `${selectedSession.registeredCount} / ${selectedSession.capacity}` : `${selectedApp.enrolledCount} / ${selectedApp.capacity}`} registered</dd></div>
                    <div><dt>Submitted</dt><dd>{shortDate(selectedApp.appliedAt)}</dd></div>
                  </dl>
                  <div className="volunteer-detail-block">
                    <span>Volunteer motivation</span>
                    <p>{selectedApp.motivation}</p>
                  </div>
                </section>

                <section className="volunteer-review-section">
                  <h3>Automatic eligibility</h3>
                  <div className="eligibility-list">
                    {selectedChecks.map((check) => (
                      <div key={check.label} className={`eligibility-check ${check.state}`}>
                        {check.state === "passed" ? <CheckCircle2 size={16} /> : check.state === "warning" ? <AlertTriangle size={16} /> : <XCircle size={16} />}
                        <div>
                          <strong>{check.label}</strong>
                          <span>{check.detail}</span>
                        </div>
                        <b>{check.state === "passed" ? "Passed" : check.state === "warning" ? "Warning" : "Failed"}</b>
                      </div>
                    ))}
                  </div>
                </section>

                <div className="volunteer-drawer-actions">
                  <button type="button" className="ath-btn ath-btn-quiet" onClick={() => rejectParticipation(selectedApp)}>
                    Reject
                  </button>
                  <button type="button" className="ath-btn ath-btn-primary" disabled={!canBulkApprove(selectedApp)} onClick={() => approveParticipation(selectedApp)}>
                    <CheckCircle2 size={15} /> Approve participation
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog request={confirmReq} />
      {docModal && (
        <DocumentViewer
          open
          documents={docModal.docs}
          initialIndex={docModal.index}
          onClose={() => setDocModal(null)}
        />
      )}
    </div>
  );
}
