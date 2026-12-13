import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Bell, CalendarDays, CheckCircle2, ClipboardList, Clock3,
  HandHeart, MapPin, ShieldCheck, UsersRound,
} from "lucide-react";
import { Counter, EmptyState, ProgressBar, SectionHeader, StatusPill } from "../../admin/components/ui/primitives";
import { useBeneficiary } from "../BeneficiaryStore";
import { formatBeneficiaryDate, formatBeneficiaryMoney, RequestStatus } from "../components/BeneficiaryPageParts";

const STATUS_ORDER = [
  { key: "pending", label: "Submitted" },
  { key: "in_review", label: "Under Review" },
  { key: "need_info", label: "Information Needed" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "fulfilled", label: "Completed" },
] as const;

export default function BeneficiaryDashboardPage() {
  const { profile, requests, distributions, notifications } = useBeneficiary();
  const pendingCount = requests.filter((request) => ["pending", "in_review", "need_info"].includes(request.status)).length;
  const approvedCount = requests.filter((request) => request.status === "approved").length;
  const completedCount = requests.filter((request) => request.status === "fulfilled").length;
  const statusCounts = useMemo(() => STATUS_ORDER.map((status) => ({
    ...status,
    count: requests.filter((request) => request.status === status.key).length,
  })), [requests]);
  const maxStatusCount = Math.max(1, ...statusCounts.map((item) => item.count));
  const recentRequests = [...requests].sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()).slice(0, 4);
  const activeDistributions = distributions.filter((item) => !["verified", "cancelled"].includes(item.status)).slice(0, 2);
  const recentUpdates = [...notifications].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 4);
  const requestNeedingInfo = requests.find((request) => request.status === "need_info");

  return <div className="beneficiary-page">
    <section data-enter className="beneficiary-welcome">
      <div>
        <p className="ath-eyebrow">YOUR ASSISTANCE OVERVIEW</p>
        <h1>Welcome back, {profile.fullName.split(/\s+/)[0] || "there"}.</h1>
        <p>Track your aid requests, see what happens next, and find updates from Athar.</p>
        <div className="beneficiary-welcome-meta"><CalendarDays size={13} />{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}<span className="beneficiary-meta-divider" /><span>Account verification</span><StatusPill status={profile.verificationStatus === "approved" ? "verified" : profile.verificationStatus === "changes_requested" ? "need_info" : "pending"} label={profile.verificationStatus === "approved" ? "Verified" : profile.verificationStatus === "changes_requested" ? "Information Needed" : "Pending"} /></div>
      </div>
      {profile.verificationStatus === "approved"
        ? <Link to="/beneficiary/requests?new=1" className="ath-btn ath-btn-coral"><ClipboardList size={15} /> Submit an Aid Request <ArrowRight size={14} /></Link>
        : <Link to="/beneficiary/profile" className="ath-btn ath-btn-quiet"><ShieldCheck size={15} /> View verification status <ArrowRight size={14} /></Link>}
    </section>

    {profile.verificationStatus !== "approved" && <div className="beneficiary-verification-banner">
      <ShieldCheck size={17} />
      <div><strong>{profile.verificationStatus === "changes_requested" ? "More information is needed to verify your account" : "Your account is awaiting verification"}</strong><p>{profile.verificationStatus === "changes_requested" ? "Review your profile and contact Athar if you need help. Request submission will be available once verification is approved." : "You can follow existing requests, but submitting a new aid request is available after your account is approved."}</p></div>
      <Link to="/beneficiary/profile">View profile <ArrowRight size={13} /></Link>
    </div>}

    <div className="beneficiary-kpis">
      <article data-enter className="ath-kpi"><div className="beneficiary-kpi-top"><span className="ath-kpi-label">Total aid requests</span><span className="beneficiary-kpi-icon"><ClipboardList size={16} /></span></div><div className="ath-kpi-value"><Counter value={requests.length} /></div><p className="ath-kpi-context">Requests submitted to Athar</p></article>
      <article data-enter className="ath-kpi tone-coral"><div className="beneficiary-kpi-top"><span className="ath-kpi-label">Awaiting an update</span><span className="beneficiary-kpi-icon coral"><Clock3 size={16} /></span></div><div className="ath-kpi-value"><Counter value={pendingCount} /></div><p className="ath-kpi-context">Submitted, under review, or information needed</p></article>
      <article data-enter className="ath-kpi"><div className="beneficiary-kpi-top"><span className="ath-kpi-label">Approved requests</span><span className="beneficiary-kpi-icon"><CheckCircle2 size={16} /></span></div><div className="ath-kpi-value"><Counter value={approvedCount} /></div><p className="ath-kpi-context">Approved and ready for coordination</p></article>
      <article data-enter className="ath-kpi"><div className="beneficiary-kpi-top"><span className="ath-kpi-label">Assistance received</span><span className="beneficiary-kpi-icon"><HandHeart size={16} /></span></div><div className="ath-kpi-value"><Counter value={completedCount} /></div><p className="ath-kpi-context">Requests with completed assistance</p></article>
    </div>

    <section data-enter className="ath-card ath-card-pad beneficiary-status-card">
      <div className="beneficiary-status-intro">
        <SectionHeader eyebrow="REQUEST STATUS" title="Where your requests stand" description="A clear view of each request stage. The status changes when the Athar team updates your case." />
        <Link className="beneficiary-inline-link" to="/beneficiary/requests">View all requests <ArrowRight size={13} /></Link>
      </div>
      <div className="beneficiary-status-breakdown">{statusCounts.map((item) => <div className="beneficiary-status-row" key={item.key}><span>{item.label}</span><ProgressBar value={item.count / maxStatusCount * 100} height={6} /><strong>{item.count}</strong></div>)}</div>
    </section>

    <div className="beneficiary-dashboard-grid">
      <section data-enter className="ath-card ath-card-flat ath-card-pad beneficiary-panel">
        <div className="beneficiary-panel-heading"><div><p className="ath-eyebrow">RECENT REQUESTS</p><h2>My aid requests</h2></div><Link to="/beneficiary/requests" className="beneficiary-inline-link">All requests <ArrowRight size={13} /></Link></div>
        {recentRequests.length ? <div className="ath-table-wrap beneficiary-dashboard-request-table"><table className="ath-table beneficiary-request-table"><thead><tr><th>Request</th><th>Submitted</th><th>Assistance</th><th>Status</th><th /></tr></thead><tbody>{recentRequests.map((request) => <tr key={request.id}><td><strong className="beneficiary-table-primary">{request.reference}</strong><small className="beneficiary-table-secondary">{request.title}</small></td><td>{formatBeneficiaryDate(request.submittedAt)}</td><td>{request.assistanceType}<small className="beneficiary-table-secondary">{formatBeneficiaryMoney(request.amount)}</small></td><td><RequestStatus status={request.status} /></td><td><Link className="beneficiary-icon-action" to={`/beneficiary/requests?request=${encodeURIComponent(request.id)}`} aria-label={`View ${request.reference}`}><ArrowRight size={14} /></Link></td></tr>)}</tbody></table></div> : <EmptyState icon={<ClipboardList size={21} />} title="No aid requests yet" description="When you submit a request, its status and updates will appear here." action={profile.verificationStatus === "approved" ? <Link to="/beneficiary/requests?new=1" className="ath-btn ath-btn-primary ath-btn-sm">Submit an Aid Request</Link> : undefined} />}
      </section>

      <section data-enter className="ath-card ath-card-pad beneficiary-active-assistance">
        <div className="beneficiary-panel-heading"><div><p className="ath-eyebrow">ACTIVE ASSISTANCE</p><h2>Upcoming distributions</h2></div><Link to="/beneficiary/distributions" className="beneficiary-inline-link">View all <ArrowRight size={13} /></Link></div>
        {activeDistributions.length ? <div className="beneficiary-distribution-list">{activeDistributions.map((distribution) => <Link className="beneficiary-distribution-row" to={`/beneficiary/distributions?distribution=${encodeURIComponent(distribution.id)}`} key={distribution.id}><span className="beneficiary-distribution-icon"><HandHeart size={16} /></span><span className="beneficiary-row-copy"><strong>{distribution.title}</strong><small>{distribution.reference} · {distribution.items}</small><small><MapPin size={11} /> {distribution.location}</small><ProgressBar value={distribution.progressPct} height={5} /></span><span className="beneficiary-distribution-date"><small>Planned</small><strong>{formatBeneficiaryDate(distribution.plannedFor)}</strong><ArrowRight size={13} /></span></Link>)}</div> : <div className="beneficiary-inline-empty"><HandHeart size={18} /><span>No active distribution is linked to your requests.</span></div>}
      </section>
    </div>

    <div className="beneficiary-dashboard-grid">
      <section data-enter className="ath-card ath-card-pad">
        <div className="beneficiary-panel-heading"><div><p className="ath-eyebrow">RECENT UPDATES</p><h2>From Athar</h2></div><Link to="/beneficiary/notifications" className="beneficiary-inline-link">All updates <ArrowRight size={13} /></Link></div>
        {recentUpdates.length ? <div className="beneficiary-update-list">{recentUpdates.map((item) => <Link className={`beneficiary-update-row${item.read ? "" : " is-unread"}`} key={item.id} to={item.route}><span className="beneficiary-update-dot"><Bell size={13} /></span><span><strong>{item.title}</strong><small>{item.message}</small></span><time>{formatBeneficiaryDate(item.at)}</time></Link>)}</div> : <div className="beneficiary-inline-empty"><Bell size={17} /><span>Important updates will appear here.</span></div>}
      </section>
      <section data-enter className="ath-card ath-card-pad beneficiary-next-step">
        <div className="beneficiary-panel-heading"><div><p className="ath-eyebrow">NEXT STEP</p><h2>Need to update something?</h2></div><span className="beneficiary-next-icon"><UsersRound size={17} /></span></div>
        {requestNeedingInfo
          ? <><p>A request needs more information. Upload the requested details so the review team can continue.</p><Link to={`/beneficiary/requests?request=${encodeURIComponent(requestNeedingInfo.id)}`} className="ath-btn ath-btn-primary ath-btn-sm">Review request <ArrowRight size={13} /></Link></>
          : <><p>Keep your contact and household information current so Athar can reach you about assistance.</p><Link to="/beneficiary/profile" className="ath-btn ath-btn-quiet ath-btn-sm">Review my profile <ArrowRight size={13} /></Link></>}
        <small>{requests.length ? `${requests.length} request${requests.length === 1 ? "" : "s"} on your account · ${requests.filter((request) => request.status === "need_info").length} requiring information` : "Your aid request history is currently empty."}</small>
      </section>
    </div>
    <div className="beneficiary-impact-note"><ShieldCheck size={14} /><span>Your requests and distributions are private to your account. Athar staff will share updates here.</span></div>
  </div>;
}
