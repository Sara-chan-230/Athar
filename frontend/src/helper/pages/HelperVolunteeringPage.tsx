import { useMemo, useState } from "react";
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock3, HeartHandshake, MapPin, UserRoundCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState, StatusPill } from "../../admin/components/ui/primitives";
import type { AtlasCampaign, AtlasSession } from "../../services/atlasService";
import { useHelper } from "../HelperStore";
import { formatDate, formatDateTime, HelperModal, HelperPageHeader, PrototypeNotice } from "../components/HelperPageParts";

function isUpcoming(date: string) {
  const parsed = new Date(date);
  return !Number.isNaN(parsed.getTime()) && parsed.getTime() >= Date.now();
}

function CancelParticipationDialog({ title, onCancel, onClose }: { title: string; onCancel: () => void; onClose: () => void }) {
  return <HelperModal title="Cancel session participation?" description={`This will cancel your current request for “${title}”. This prototype will only update the local view.`} icon={<CalendarDays size={22} />} onClose={onClose}>
    <div className="ath-dialog-actions"><button type="button" className="ath-btn ath-btn-quiet" onClick={onClose}>Keep participation</button><button type="button" className="ath-btn ath-btn-danger" onClick={onCancel}>Cancel participation</button></div>
  </HelperModal>;
}

export default function HelperVolunteeringPage() {
  const { profile, participations, campaigns, registerForSession, cancelParticipation } = useHelper();
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<{ campaign: AtlasCampaign; session: AtlasSession } | null>(null);
  const sampleSessionPairs = useMemo(() => campaigns
    .filter((campaign) => campaign.type === "volunteering")
    .flatMap((campaign) => campaign.sessions.filter((session) =>
      isUpcoming(session.starts_at) && session.status === "open" && session.participations_count < session.capacity,
    ).map((session) => ({ campaign, session })))
    .sort((a, b) => new Date(a.session.starts_at).getTime() - new Date(b.session.starts_at).getTime())
    .slice(0, 5), [campaigns]);
  const activeProfile = profile.volunteerProfileStatus !== "not_started";
  const volunteerStatus = profile.volunteerProfileStatus;
  const volunteerStatusLabels = {
    not_started: "Not Started",
    in_progress: "In Progress",
    pending_review: "Pending Admin Review",
    approved: "Approved",
    changes_requested: "Changes Requested",
  };
  const volunteerStatusTone = volunteerStatus === "pending_review"
    ? "pending"
    : volunteerStatus === "changes_requested"
      ? "rejected"
      : volunteerStatus === "in_progress" || volunteerStatus === "not_started"
        ? "draft"
        : "approved";
  const upcoming = participations.filter((item) =>
    isUpcoming(item.date) && item.status !== "Cancelled" && item.status !== "Rejected",
  );
  const history = participations.filter((item) =>
    !isUpcoming(item.date) || item.status === "Attended" || item.status === "Cancelled" || item.status === "Rejected",
  );
  const cancelTarget = participations.find((item) => item.id === cancelId);
  const participationHistory = activeProfile || history.length > 0 ? <section data-enter className="ath-card ath-card-flat helper-volunteering-section">
    <div className="helper-card-header"><div><p className="ath-eyebrow">PAST PARTICIPATION</p><h2>Participation history</h2></div></div>
    {history.length ? <div className="ath-table-wrap"><table className="ath-table helper-donations-table"><thead><tr><th>Session</th><th>Date</th><th>Campaign</th><th>Status & decision</th></tr></thead><tbody>{history.map((item) => <tr key={item.id}><td><strong className="helper-table-primary">{item.sessionTitle}</strong></td><td>{formatDate(item.date)}</td><td>{item.campaignTitle}</td><td><StatusPill status={item.status.toLowerCase()} label={item.status} />{item.status === "Rejected" && item.rejectionReason && <p className="helper-rejection-reason"><strong>Reason:</strong> {item.rejectionReason}</p>}</td></tr>)}</tbody></table></div> : <div className="helper-inline-empty"><HeartHandshake size={18} /><span>Completed participation will appear here.</span></div>}
  </section> : null;

  const requestSession = (campaign: AtlasCampaign, session: AtlasSession) => {
    registerForSession(campaign, session);
  };

  return <div className="helper-page">
    <HelperPageHeader eyebrow="MY CONTRIBUTIONS" title="My Volunteering" description="Manage your volunteer profile separately from the status of each session request." actions={activeProfile && <Link to="/helper/volunteer-profile" className="ath-btn ath-btn-quiet ath-btn-sm"><UserRoundCheck size={14} /> Volunteer Profile</Link>} />
    <PrototypeNotice />
    {!activeProfile ? <>
      <section data-enter className="ath-card ath-card-pad helper-volunteer-onboarding">
        <span className="helper-onboarding-icon"><HeartHandshake size={23} /></span>
        <div><p className="ath-eyebrow">MAKE TIME TO HELP</p><h2>Become a volunteer</h2><p>Share your skills and availability to get started. Once your volunteer profile is reviewed, you’ll be able to request individual sessions.</p><Link to="/helper/volunteer-profile" className="ath-btn ath-btn-primary">Set up volunteer profile <ArrowRight size={14} /></Link></div>
      </section>
      {participationHistory}
    </> : <>
      <section data-enter className="ath-card ath-card-pad helper-volunteer-status">
        <div className="helper-volunteer-status-main"><span className="helper-status-icon"><UserRoundCheck size={19} /></span><div><p className="ath-eyebrow">VOLUNTEER PROFILE APPROVAL</p><h2>{volunteerStatusLabels[volunteerStatus]}</h2><p>{volunteerStatus === "approved" ? "You can request available sessions. Each session request still needs separate confirmation." : volunteerStatus === "pending_review" ? "Your profile is being reviewed. Session requests remain a separate approval process." : volunteerStatus === "changes_requested" ? "Review the administrator’s feedback, update your profile, and submit it again." : "Your profile is saved as a draft. Complete the required sections and submit it for review."}</p>{profile.volunteerReviewNote && <p className="helper-profile-review-note"><strong>Administrator feedback:</strong> {profile.volunteerReviewNote}</p>}</div></div>
        <StatusPill status={volunteerStatusTone} label={volunteerStatusLabels[volunteerStatus]} />
      </section>
      <div className="helper-volunteer-detail-grid">
        <section data-enter className="ath-card ath-card-pad">
          <div className="helper-panel-heading"><div><p className="ath-eyebrow">YOUR DETAILS</p><h2>Skills & availability</h2></div><Link to="/helper/volunteer-profile" className="helper-icon-link" aria-label="Edit volunteer details"><UserRoundCheck size={15} /></Link></div>
          <div className="helper-skill-list">{profile.skills.length ? profile.skills.map((skill) => <span className="helper-skill" key={skill}>{skill}</span>) : <span className="helper-subtle">No skills added.</span>}</div>
          <div className="helper-availability"><Clock3 size={15} /><span>{profile.availability || "Availability not set"}</span></div>
        </section>
        <section data-enter className="ath-card ath-card-pad helper-volunteer-guidance">
          <div className="helper-guidance-title"><CheckCircle2 size={17} /><strong>Two separate confirmations</strong></div>
          <p><b>Volunteer profile:</b> Athar reviews your skills and availability once.</p>
          <p><b>Session participation:</b> Each session request is confirmed separately and may remain pending.</p>
        </section>
      </div>
      <section data-enter className="ath-card ath-card-flat helper-volunteering-section">
        <div className="helper-card-header"><div><p className="ath-eyebrow">YOUR SCHEDULE</p><h2>Upcoming sessions</h2></div><Link to="/campaigns" className="ath-btn ath-btn-quiet ath-btn-sm">Explore opportunities <ArrowRight size={14} /></Link></div>
        {upcoming.length ? <div className="ath-table-wrap"><table className="ath-table helper-donations-table"><thead><tr><th>Session</th><th>Date</th><th>Location</th><th>Participation status</th><th>Action</th></tr></thead><tbody>{upcoming.map((item) => <tr key={item.id}><td><strong className="helper-table-primary">{item.sessionTitle}</strong><small className="helper-table-secondary">{item.campaignTitle}</small></td><td>{formatDate(item.date)}</td><td>{item.location}</td><td><StatusPill status={item.status.toLowerCase()} label={item.status} /></td><td>{item.status === "Pending" || item.status === "Registered" ? <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => setCancelId(item.id)}>Cancel request</button> : <span className="helper-subtle">—</span>}</td></tr>)}</tbody></table></div> : <div className="helper-inline-empty"><CalendarDays size={18} /><span>No upcoming session participation.</span></div>}
      </section>
      <section data-enter className="ath-card ath-card-flat helper-volunteering-section">
        <div className="helper-card-header"><div><p className="ath-eyebrow">OPPORTUNITIES</p><h2>Available volunteering sessions</h2></div><span className="helper-muted-label">{volunteerStatus === "approved" ? "Each session request requires separate confirmation" : "Profile approval is required before requesting sessions"}</span></div>
        {sampleSessionPairs.length ? <div className="helper-opportunity-list">{sampleSessionPairs.map(({ campaign, session }) => {
          const registered = participations.find((item) => item.sessionId === String(session.id) && item.status !== "Cancelled");
          return <article className="helper-opportunity-row" key={session.id}><div className="helper-opportunity-date"><CalendarDays size={15} /><span>{formatDate(session.starts_at)}</span></div><div className="helper-opportunity-main"><strong>{session.title}</strong><span>{campaign.title} · {session.city}</span></div><div className="helper-opportunity-location"><MapPin size={13} />{session.location}</div><button type="button" className="ath-btn ath-btn-quiet ath-btn-sm helper-opportunity-details" onClick={() => setSelectedSession({ campaign, session })}><BookOpen size={13} /> Details</button>{registered ? <StatusPill className="helper-opportunity-join" status={registered.status.toLowerCase()} label={registered.status} /> : volunteerStatus === "approved" ? <button type="button" className="ath-btn ath-btn-primary ath-btn-sm helper-opportunity-join" onClick={() => requestSession(campaign, session)}>Request to join</button> : <Link to="/helper/volunteer-profile" className="ath-btn ath-btn-quiet ath-btn-sm helper-opportunity-join">Complete profile</Link>}</article>;
        })}</div> : <EmptyState icon={<CalendarDays size={21} />} title="No upcoming sessions available" description="Check back later or browse the active volunteering campaigns." action={<Link to="/campaigns" className="ath-btn ath-btn-quiet ath-btn-sm">Explore campaigns <ArrowRight size={14} /></Link>} />}
      </section>
      {participationHistory}
    </>}
    {cancelTarget && <CancelParticipationDialog title={cancelTarget.sessionTitle} onClose={() => setCancelId(null)} onCancel={() => { cancelParticipation(cancelTarget.id); setCancelId(null); }} />}
    {selectedSession && <HelperModal title={selectedSession.session.title} description={selectedSession.campaign.title} icon={<HeartHandshake size={22} />} onClose={() => setSelectedSession(null)}>
      <div className="helper-detail-list">
        <div><span>Starts</span><strong>{formatDateTime(selectedSession.session.starts_at)}</strong></div>
        <div><span>Ends</span><strong>{formatDateTime(selectedSession.session.ends_at)}</strong></div>
        <div><span>Location</span><strong>{selectedSession.session.location}, {selectedSession.session.city}</strong></div>
        <div><span>Spaces available</span><strong>{Math.max(0, selectedSession.session.capacity - selectedSession.session.participations_count)}</strong></div>
        {selectedSession.campaign.requirements && <div><span>Requirements</span><strong>{selectedSession.campaign.requirements}</strong></div>}
      </div>
      <div className="ath-dialog-actions"><button type="button" className="ath-btn ath-btn-quiet" onClick={() => setSelectedSession(null)}>Close</button></div>
    </HelperModal>}
  </div>;
}
