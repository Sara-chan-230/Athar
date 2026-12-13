import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Clock3, PackageCheck, Truck } from "lucide-react";
import { SectionHeader, StatusPill } from "../../admin/components/ui/primitives";
import { useDistributor } from "../DistributorStore";

export default function DistributorDashboardPage() {
  const navigate = useNavigate();
  const { loading, profile, distributions } = useDistributor();
  const stats = useMemo(() => ({
    assigned: distributions.length,
    pickup: distributions.filter((item) => item.status === "awaiting_pickup" || item.status === "accepted").length,
    progress: distributions.filter((item) => item.status === "picked_up" || item.status === "in_progress").length,
    completed: distributions.filter((item) => item.status === "completed").length,
  }), [distributions]);
  const next = [...distributions]
    .filter((item) => item.status !== "completed" && item.status !== "cancelled")
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0];
  const active = distributions.filter((item) => item.status !== "completed" && item.status !== "cancelled");

  return (
    <div>
      <SectionHeader
        eyebrow="Field Operations"
        title={`Good morning, ${profile.name.split(" ")[0]}.`}
        description={`${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · Here is today's delivery schedule.`}
        actions={
          <span className={`distributor-status${profile.status === "inactive" ? " is-inactive" : ""}`}><span /> {profile.status === "active" ? "Active distributor" : "Inactive distributor"}</span>
        }
      />

      <div className="distributor-kpis">
        {[
          { label: "Assigned distributions", value: stats.assigned, icon: PackageCheck },
          { label: "Awaiting pickup", value: stats.pickup, icon: Clock3 },
          { label: "In progress", value: stats.progress, icon: Truck },
          { label: "Completed", value: stats.completed, icon: CheckCircle2 },
        ].map((stat) => (
          <article key={stat.label} className="distributor-kpi">
            <span className="distributor-kpi-icon"><stat.icon size={16} /></span>
            <div>
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </div>
          </article>
        ))}
      </div>

      {loading && <div className="ath-card ath-card-flat" style={{ padding: 20 }}>Loading your delivery workspace…</div>}
      {!loading && distributions.length === 0 && (
        <div className="ath-card ath-card-flat" style={{ padding: 24, marginBottom: 18 }}>No distributions are currently assigned to your account.</div>
      )}

      {next && (
        <section className="distributor-priority" data-enter>
          <div className="distributor-priority-main">
            <p>Today's priority</p>
            <h2>{next.title}</h2>
            <span>{next.reference} · {next.city}, Morocco</span>
          </div>
          <dl>
            <div><dt>Scheduled</dt><dd>{new Date(next.scheduledAt).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</dd></div>
            <div><dt>Items</dt><dd>{next.items.reduce((sum, item) => sum + item.expected, 0)} units</dd></div>
            <div><dt>Status</dt><dd><StatusPill status={next.status} /></dd></div>
          </dl>
          <button type="button" className="ath-btn ath-btn-primary" onClick={() => navigate("/distributor/distributions")}>
            View distribution <ArrowRight size={14} />
          </button>
        </section>
      )}

      <section className="distributor-section">
        <div className="distributor-section-header">
          <div>
            <p>My assigned work</p>
            <h2>Active distributions</h2>
          </div>
          <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => navigate("/distributor/distributions")}>
            View all <ArrowRight size={13} />
          </button>
        </div>
        <div className="distributor-list">
          {active.slice(0, 4).map((item) => (
            <article key={item.id} className="distributor-list-row">
              <div className="distributor-list-main">
                <span className="ath-tag neutral">{item.reference}</span>
                <strong>{item.title}</strong>
                <span>{item.city} · {item.location}</span>
              </div>
              <div className="distributor-list-meta">
                <span>{item.items.reduce((sum, entry) => sum + entry.expected, 0)} units</span>
                <StatusPill status={item.status} />
              </div>
              <div className={`distributor-progress ${item.status}`}>
                <span style={{ width: `${item.progress}%` }} />
              </div>
              <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => navigate("/distributor/distributions")}>
                View details
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
