import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { SectionHeader } from "../../admin/components/ui/primitives";
import { useDistributor } from "../DistributorStore";

export default function DistributorNotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useDistributor();
  const unread = notifications.filter((item) => !item.read).length;

  return (
    <div>
      <SectionHeader
        eyebrow="Account · Updates"
        title="Notifications"
        description={`${unread} unread delivery update${unread === 1 ? "" : "s"}.`}
        actions={
          unread > 0 ? (
            <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={markAllNotificationsRead}>Mark all read</button>
          ) : undefined
        }
      />
      <div className="distributor-notification-list">
        {notifications.length === 0 && <div className="ath-card ath-card-flat" style={{ padding: 24 }}>There are no notifications yet.</div>}
        {notifications.map((notification) => {
          const Icon = notification.tone === "success" ? CheckCircle2 : notification.tone === "warning" ? AlertTriangle : Info;
          return (
            <button
              key={notification.id}
              type="button"
              className={`distributor-notification${notification.read ? "" : " unread"}`}
              onClick={() => markNotificationRead(notification.id)}
            >
              <span className={`distributor-notification-icon ${notification.tone}`}><Icon size={16} /></span>
              <div>
                <strong>{notification.title}</strong>
                <p>{notification.message}</p>
                <span>{new Date(notification.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
              </div>
              {!notification.read && <span className="distributor-unread-dot" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
