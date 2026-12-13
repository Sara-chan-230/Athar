import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import {
  ArrowDownRight, ArrowRight, CalendarDays, CheckCircle2, CircleDollarSign,
  Clock3, Compass, HeartHandshake, MapPin, Sparkles, UserRound, UsersRound,
} from "lucide-react";
import { Counter, EmptyState, ProgressBar, SectionHeader, StatusPill } from "../../admin/components/ui/primitives";
import { useHelper, type HelperProfile } from "../HelperStore";
import { formatDate, formatMoney, PrototypeNotice } from "../components/HelperPageParts";
import type { VolunteerProfileProgress, VolunteerProfileStatus } from "../volunteerProfile";

function DonationChart({ donations }: { donations: ReturnType<typeof useHelper>["donations"] }) {
  const chartRef = useRef<SVGSVGElement>(null);
  const months = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const month = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      return {
        key: `${month.getFullYear()}-${month.getMonth()}`,
        label: month.toLocaleDateString("en", { month: "short" }),
        value: donations
          .filter((donation) => {
            const date = new Date(donation.date);
            return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth() && donation.status === "completed";
          })
          .reduce((sum, donation) => sum + donation.amount, 0),
      };
    });
  }, [donations]);
  const max = Math.max(1, ...months.map((month) => month.value));
  const completedDonations = donations.filter((item) => item.status === "completed");
  const points = months.map((month, index) => ({
    x: months.length === 1 ? 50 : 36 + index * 184,
    y: 170 - (month.value / max) * 125,
    ...month,
  }));
  const path = points.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");

  useEffect(() => {
    if (!chartRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const context = gsap.context(() => {
      gsap.fromTo(".helper-chart-line", { strokeDashoffset: 1100 }, { strokeDashoffset: 0, duration: 0.9, ease: "power2.out" });
      gsap.fromTo(".helper-chart-point", { scale: 0, transformOrigin: "center" }, { scale: 1, duration: 0.28, stagger: 0.08, delay: 0.22, ease: "back.out(1.7)" });
      gsap.fromTo(".helper-chart-bar", { scaleY: 0, transformOrigin: "center bottom" }, { scaleY: 1, duration: 0.55, stagger: 0.07, ease: "power2.out" });
    }, chartRef);
    return () => context.revert();
  }, [months]);

  if (!donations.length) return <EmptyState icon={<CircleDollarSign size={22} />} title="No donation activity yet" description="Your contributions will appear here once they are recorded on your account." action={<Link className="ath-btn ath-btn-primary ath-btn-sm" to="/campaigns">Explore campaigns <ArrowRight size={14} /></Link>} />;

  return <div className="helper-chart-wrap">
    <div className="helper-chart-total"><strong>{completedDonations.length ? formatMoney(completedDonations.reduce((sum, item) => sum + item.amount, 0)) : "—"}</strong><span>completed contributions · {donations.filter((item) => item.status === "demo").length} demo records excluded</span></div>
    <svg ref={chartRef} className="helper-donation-chart" viewBox="0 0 1100 230" role="img" aria-label="Monthly completed donation amounts for the last six months">
      <defs><linearGradient id="helper-chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#5b4bdb" stopOpacity=".17" /><stop offset="100%" stopColor="#5b4bdb" stopOpacity="0" /></linearGradient></defs>
      {[30, 75, 120, 165].map((y) => <line key={y} x1="36" x2="1090" y1={y} y2={y} stroke="#eceaf2" strokeDasharray="3 7" />)}
      {months.map((month, index) => {
        const x = 36 + index * 184;
        const height = month.value ? Math.max(4, month.value / max * 125) : 0;
        return <rect className="helper-chart-bar" key={month.key} x={x - 5} y={170 - height} width="10" height={height} rx="5" fill="#dedbfa" />;
      })}
      <path d={`${path} L ${points[points.length - 1].x} 180 L ${points[0].x} 180 Z`} fill="url(#helper-chart-fill)" />
      <path className="helper-chart-line" d={path} fill="none" stroke="#5b4bdb" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1100" />
      {points.map((point) => <g key={point.key}><circle className="helper-chart-point" cx={point.x} cy={point.y} r="5" fill="#fff" stroke="#5b4bdb" strokeWidth="3" /><text x={point.x} y="210" textAnchor="middle" fill="#78748d" fontSize="12">{point.label}</text><title>{point.label}: {formatMoney(point.value)}</title></g>)}
    </svg>
    <div className="helper-chart-legend"><span><i />Monthly completed donations</span><span>Only recorded contributions are shown</span></div>
  </div>;
}

function VolunteerProfileOverviewCard({
  profile,
  progress,
}: {
  profile: HelperProfile;
  progress: VolunteerProfileProgress;
}) {
  const status = profile.volunteerProfileStatus;
  const statusLabels: Record<VolunteerProfileStatus, string> = {
    not_started: "Not Started",
    in_progress: "In Progress",
    pending_review: "Pending Admin Review",
    approved: "Approved",
    changes_requested: "Changes Requested",
  };
  const isSubmitted = status === "approved" || status === "pending_review";
  const isReadyToSubmit = progress.isComplete && (status === "in_progress" || status === "changes_requested");
  const actionLabel = status === "not_started"
    ? "Complete My Profile"
    : status === "changes_requested"
      ? "Review & Update"
      : status === "approved"
        ? "View Volunteer Profile"
        : status === "pending_review"
          ? "View Profile"
          : progress.isComplete ? "Review & Submit" : "Continue Setup";

  if (isSubmitted || isReadyToSubmit) {
    return <section data-enter className={`ath-card ath-card-pad helper-volunteer-summary-card${status === "approved" ? " is-approved" : ""}`}>
      <span className="helper-volunteer-summary-icon"><HeartHandshake size={18} /></span>
      <div className="helper-volunteer-summary-copy">
        <p className="ath-eyebrow">VOLUNTEER PROFILE</p>
          <h2>{status === "approved" ? "Volunteer Profile Approved" : status === "pending_review" ? "Volunteer Profile Submitted" : status === "changes_requested" ? "Volunteer Profile Needs Changes" : "Volunteer Profile Completed"}</h2>
          <p>{status === "approved" ? "You can request available sessions. Each request still needs separate confirmation." : status === "pending_review" ? "Your profile is pending admin review. Session requests are reviewed separately." : status === "changes_requested" ? "Review the administrator feedback, update your profile, and resubmit it." : "All required information is complete. Review your details and submit the profile for admin review."}</p>
          {profile.volunteerReviewNote && status !== "pending_review" && status !== "approved" && <p className="helper-profile-review-note"><strong>Administrator feedback:</strong> {profile.volunteerReviewNote}</p>}
      </div>
        <div className="helper-volunteer-summary-percent"><strong>{progress.percentage}%</strong><small>complete</small></div>
        <StatusPill status={status === "approved" ? "approved" : status === "pending_review" ? "pending" : status === "changes_requested" ? "rejected" : "in_review"} label={statusLabels[status]} />
      <Link to="/helper/volunteer-profile" className="ath-btn ath-btn-quiet ath-btn-sm">{actionLabel}<ArrowRight size={14} /></Link>
    </section>;
  }

  return <section data-enter className={`ath-card ath-card-pad helper-volunteer-completion-card${status === "changes_requested" ? " has-feedback" : ""}`}>
    <div className="helper-volunteer-completion-main">
      <div className="helper-volunteer-progress-ring" style={{ background: `conic-gradient(#5B4BDB ${progress.percentage}%, #e9e7f2 ${progress.percentage}% 100%)` }} aria-label={`${progress.percentage}% complete`}>
        <span>{progress.percentage}%</span>
      </div>
      <div className="helper-volunteer-completion-copy">
        <div className="helper-volunteer-completion-heading">
          <div><p className="ath-eyebrow">VOLUNTEER PROFILE</p><h2>{status === "changes_requested" ? "Update Your Volunteer Profile" : "Complete Your Volunteer Profile"}</h2></div>
          <StatusPill status={status === "changes_requested" ? "rejected" : status === "in_progress" ? "in_review" : "ghost"} label={statusLabels[status]} />
        </div>
        <p>Complete your profile so the Athar team can review your skills, safety information, and availability before you request sessions.</p>
        {profile.volunteerReviewNote && status === "changes_requested" && <p className="helper-profile-review-note"><strong>Administrator feedback:</strong> {profile.volunteerReviewNote}</p>}
        <div className="helper-volunteer-completion-meta"><strong>{progress.completedSections} of {progress.totalSections} sections complete</strong><span>{progress.completedFields} of {progress.totalFields} required fields</span></div>
        <div className="helper-volunteer-section-checklist">{progress.sections.map((section) => <div key={section.id} className={section.missing.length === 0 ? "is-complete" : "is-incomplete"}><CheckCircle2 size={14} /><span>{section.title}</span><small>{section.missing.length === 0 ? "Completed" : "Incomplete"}</small></div>)}</div>
        <div className="helper-volunteer-completion-footer">
          <span>{progress.missingFields.length ? `Still needed: ${progress.missingFields.slice(0, 3).join(", ")}${progress.missingFields.length > 3 ? "…" : ""}` : "All required information is complete. Review and submit your profile."}</span>
          <Link to="/helper/volunteer-profile" className="ath-btn ath-btn-primary ath-btn-sm">{actionLabel}<ArrowRight size={14} /></Link>
        </div>
      </div>
    </div>
  </section>;
}

export default function HelperDashboardPage() {
  const { profile, volunteerProgress, donations, participations, campaigns } = useHelper();
  const completedDonations = donations.filter((item) => item.status === "completed");
  const demoDonationCount = donations.filter((item) => item.status === "demo").length;
  const totalDonations = completedDonations.reduce((sum, item) => sum + item.amount, 0);
  const campaignsSupported = new Set(completedDonations.map((item) => item.campaignId)).size;
  const completedActivities = participations.filter((item) => item.status === "Attended").length;
  const upcomingSessions = participations.filter((item) =>
    item.status === "Registered" && new Date(item.date) >= new Date(),
  ).slice(0, 3);
  const recentVolunteering = [...participations].sort((a, b) => new Date(b.activityAt).getTime() - new Date(a.activityAt).getTime()).slice(0, 4);
  const recommended = campaigns.filter((campaign) => campaign.is_featured).slice(0, 3);
  const incompleteProfile = !profile.phone || !profile.city || !profile.bio;
  const pending = [
    ...(profile.volunteerProfileStatus === "not_started" || profile.volunteerProfileStatus === "in_progress" ? [{ icon: HeartHandshake, title: "Complete your volunteer profile", detail: "Add the required information before requesting sessions.", path: "/helper/volunteer-profile", action: "Continue setup" }] : []),
    ...(profile.volunteerProfileStatus === "pending_review" ? [{ icon: HeartHandshake, title: "Volunteer profile awaiting approval", detail: "Session participation requests have a separate review.", path: "/helper/volunteer-profile", action: "View profile" }] : []),
    ...(profile.volunteerProfileStatus === "changes_requested" ? [{ icon: HeartHandshake, title: "Volunteer profile needs an update", detail: profile.volunteerReviewNote || "Review and update your information before resubmitting.", path: "/helper/volunteer-profile", action: "Review feedback" }] : []),
    ...participations.filter((item) => item.status === "Pending").slice(0, 2).map((item) => ({ icon: CalendarDays, title: "Session request awaiting confirmation", detail: item.sessionTitle, path: "/helper/volunteering", action: "View session" })),
    ...(upcomingSessions.length ? [{ icon: Clock3, title: "Upcoming volunteering session", detail: upcomingSessions[0].sessionTitle, path: "/helper/volunteering", action: "View schedule" }] : []),
    ...(incompleteProfile ? [{ icon: UserRound, title: "Complete your account details", detail: "Add missing contact or profile information.", path: "/helper/profile", action: "Update profile" }] : []),
  ];

  return <div className="helper-page">
    <div data-enter className="helper-welcome">
      <div>
        <p className="ath-eyebrow">YOUR ATHAR CONTRIBUTIONS</p>
        <h1>Welcome back, {profile.fullName.split(/\s+/)[0] || "Helper"}</h1>
        <p>Every contribution helps strengthen a community. Here’s your impact at a glance.</p>
        <div className="helper-welcome-date"><CalendarDays size={14} />{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
      </div>
      <Link to="/campaigns" className="ath-btn ath-btn-coral"><Compass size={15} /> Explore campaigns <ArrowRight size={15} /></Link>
    </div>
    <PrototypeNotice />
    <VolunteerProfileOverviewCard profile={profile} progress={volunteerProgress} />

    <div className="helper-kpis">
      <article data-enter className="ath-kpi"><div className="helper-kpi-top"><span className="ath-kpi-label">Completed donation value</span><span className="helper-kpi-icon"><CircleDollarSign size={17} /></span></div><div className="ath-kpi-value">{completedDonations.length ? <Counter value={totalDonations} /> : "—"}<span className="ath-kpi-unit">{completedDonations.length ? "MAD" : ""}</span></div><p className="ath-kpi-context">{completedDonations.length} completed · {demoDonationCount} demo records (no payment)</p></article>
      <article data-enter className="ath-kpi tone-coral"><div className="helper-kpi-top"><span className="ath-kpi-label">Campaigns supported</span><span className="helper-kpi-icon coral"><HeartHandshake size={17} /></span></div><div className="ath-kpi-value">{completedDonations.length ? <Counter value={campaignsSupported} /> : "—"}</div><p className="ath-kpi-context">Distinct campaigns with a completed contribution</p></article>
      <article data-enter className="ath-kpi"><div className="helper-kpi-top"><span className="ath-kpi-label">Volunteer hours</span><span className="helper-kpi-icon"><Clock3 size={17} /></span></div><div className="ath-kpi-value">—</div><p className="ath-kpi-context">Hours are not available in the account records</p></article>
      <article data-enter className="ath-kpi"><div className="helper-kpi-top"><span className="ath-kpi-label">Completed activities</span><span className="helper-kpi-icon"><CheckCircle2 size={17} /></span></div><div className="ath-kpi-value"><Counter value={completedActivities} /></div><p className="ath-kpi-context">Volunteering sessions marked attended</p></article>
    </div>

    <section data-enter className="ath-card ath-card-pad helper-chart-card">
      <SectionHeader eyebrow="MY IMPACT" title="Your contributions over time" description="A month-by-month view of completed donations recorded on your account." />
      <DonationChart donations={donations} />
    </section>

    <div className="helper-dashboard-grid">
      <section data-enter className="ath-card ath-card-pad">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">NEXT STEPS</p><h2>Needs your attention</h2></div><span className="helper-count-badge">{pending.length}</span></div>
        {pending.length ? <div className="helper-attention-list">{pending.map((item, index) => <Link className="helper-attention-row" key={`${item.title}-${index}`} to={item.path}><span className="helper-row-icon"><item.icon size={16} /></span><span className="helper-row-copy"><strong>{item.title}</strong><small>{item.detail}</small></span><span className="helper-row-action">{item.action}<ArrowRight size={13} /></span></Link>)}</div> : <div className="helper-no-attention"><CheckCircle2 size={17} /> You’re all caught up.</div>}
      </section>
      <section data-enter className="ath-card ath-card-pad">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">UP NEXT</p><h2>Volunteering sessions</h2></div><Link to="/helper/volunteering" className="helper-text-link">See all <ArrowRight size={13} /></Link></div>
        {upcomingSessions.length ? <div className="helper-session-list">{upcomingSessions.map((item) => <div className="helper-session-row" key={item.id}><span className="helper-session-date"><strong>{formatDate(item.date, { day: "numeric" })}</strong><small>{formatDate(item.date, { month: "short" })}</small></span><div className="helper-row-copy"><strong>{item.sessionTitle}</strong><small><MapPin size={12} /> {item.location}</small></div><StatusPill status={item.status.toLowerCase()} label={item.status} /></div>)}</div> : <div className="helper-inline-empty"><CalendarDays size={18} /><span>No upcoming sessions are linked to your account.</span><Link to="/campaigns">Browse volunteering</Link></div>}
      </section>
    </div>

    <div className="helper-dashboard-grid">
      <section data-enter className="ath-card ath-card-pad">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">RECENT ACTIVITY</p><h2>Recent donations</h2></div><Link to="/helper/donations" className="helper-text-link">All donations <ArrowRight size={13} /></Link></div>
        {donations.slice(0, 4).length ? <div className="helper-compact-list">{donations.slice(0, 4).map((item) => <div className="helper-compact-row" key={item.id}><span className="helper-row-icon coral"><CircleDollarSign size={15} /></span><span className="helper-row-copy"><strong>{item.campaignTitle}</strong><small>{formatDate(item.date)}</small></span><span className="helper-compact-amount">{formatMoney(item.amount)}</span></div>)}</div> : <div className="helper-inline-empty"><CircleDollarSign size={18} /><span>Donation records will appear here when available.</span><Link to="/campaigns">Explore campaigns</Link></div>}
      </section>
      <section data-enter className="ath-card ath-card-pad">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">RECENT ACTIVITY</p><h2>Volunteering activity</h2></div><Link to="/helper/volunteering" className="helper-text-link">My volunteering <ArrowRight size={13} /></Link></div>
        {recentVolunteering.length ? <div className="helper-compact-list">{recentVolunteering.map((item) => <div className="helper-compact-row" key={item.id}><span className="helper-row-icon"><HeartHandshake size={15} /></span><span className="helper-row-copy"><strong>{item.sessionTitle}</strong><small>{item.campaignTitle} · {formatDate(item.date)}</small></span><StatusPill status={item.status.toLowerCase()} label={item.status} /></div>)}</div> : <div className="helper-inline-empty"><HeartHandshake size={18} /><span>No volunteering activity is linked to your account.</span><Link to="/helper/volunteering">Become a volunteer</Link></div>}
      </section>
    </div>
    <section data-enter className="ath-card ath-card-pad">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">FIND A WAY TO HELP</p><h2>Recommended campaigns</h2></div><Link to="/campaigns" className="helper-text-link">Browse all <ArrowRight size={13} /></Link></div>
        {recommended.length ? <div className="helper-recommended-list">{recommended.map((campaign) => <article className="helper-recommendation" key={campaign.id}><img src={campaign.cover_image} alt="" loading="lazy" /><div className="helper-recommendation-copy"><div className="helper-recommendation-meta"><span>{campaign.category.name}</span><span>{campaign.type === "donation" ? "Donation" : "Volunteering"}</span></div><h3>{campaign.title}</h3><div className="helper-campaign-place"><MapPin size={12} />{campaign.city}</div>{campaign.type === "donation" && <><ProgressBar value={campaign.progress_pct ?? 0} height={5} /><small className="helper-progress-caption">{campaign.progress_pct ?? 0}% of the campaign goal{(campaign.demo_donation_count ?? 0) > 0 ? " · includes local demo records (no payment)" : ""}</small></>}</div><Link className="helper-icon-link" to={`/campaigns?id=${campaign.id}`} aria-label={`View ${campaign.title}`}><ArrowDownRight size={16} /></Link></article>)}</div> : <EmptyState icon={<UsersRound size={22} />} title="No recommendations available" description="Active campaigns will appear here when they are available." /> }
    </section>
    <div className="helper-impact-note"><Sparkles size={15} /><span>Every action leaves an impact. Thank you for being part of Athar.</span><Link to="/helper/activities">View your activity history <ArrowRight size={13} /></Link></div>
  </div>;
}
