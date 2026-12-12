import { Link } from "react-router-dom";
import { Bell, Check, CheckCheck, ChevronRight } from "lucide-react";
import { EmptyState } from "../../admin/components/ui/primitives";
import { formatBeneficiaryDateTime } from "../components/BeneficiaryPageParts";
import { useBeneficiary } from "../BeneficiaryStore";

export default function BeneficiaryNotificationsPage() {
  const { profile, notifications, markNotificationRead, markAllNotificationsRead } = useBeneficiary();
  const unreadCount = notifications.filter((item) => !item.read).length;

  return <div className="beneficiary-page">
    <div className="beneficiary-page-header"><div><p className="ath-eyebrow">ACCOUNT</p><h1>Notifications</h1><p>Important updates about your requests and assistance are collected here.</p></div><button type="button" className="ath-btn ath-btn-quiet" onClick={markAllNotificationsRead} disabled={!unreadCount}><CheckCheck size={14} /> Mark all as read</button></div>
    <div className="beneficiary-notification-summary"><Bell size={16} /><span><strong>{unreadCount}</strong> unread {unreadCount === 1 ? "update" : "updates"}</span><small>Notifications are private to {profile.fullName.split(/\s+/)[0]}'s account.</small></div>
    {notifications.length ? <div className="beneficiary-notification-list">{[...notifications].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).map((item) => <article key={item.id} className={`ath-card beneficiary-notification-item${item.read ? "" : " is-unread"}`}><span className="beneficiary-notification-icon"><Bell size={15} /></span><div className="beneficiary-notification-copy"><div><h2>{item.title}</h2>{!item.read && <span className="beneficiary-unread-chip">New</span>}</div><p>{item.message}</p><time>{formatBeneficiaryDateTime(item.at)}</time></div><div className="beneficiary-notification-actions">{!item.read && <button type="button" className="beneficiary-icon-action" onClick={() => markNotificationRead(item.id)} aria-label={`Mark ${item.title} as read`}><Check size={14} /></button>}<Link className="beneficiary-icon-action" to={item.route} onClick={() => { if (!item.read) markNotificationRead(item.id); }} aria-label={`Open ${item.title}`}><ChevronRight size={15} /></Link></div></article>)}</div> : <EmptyState icon={<Bell size={21} />} title="You're all caught up" description="Athar updates about your account and assistance will appear here." />}
  </div>;
}
