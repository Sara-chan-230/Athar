import { useMemo, useRef, useState, type ReactNode } from "react";
import { Ban, Check, Search, ShieldCheck, UserCheck, Users } from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import { useSectionReveal } from "../hooks/motion";
import type { UserRole, UserStatus } from "../types";
import ConfirmDialog, { type ConfirmRequest } from "../components/ui/ConfirmDialog";
import {
  Counter,
  EmptyState,
  SectionHeader,
  StatusPill,
  shortTime,
} from "../components/ui/primitives";

/* ------------------------------------------------------------------ */
/* Filters                                                             */
/* ------------------------------------------------------------------ */

type RoleKey = "all" | UserRole;
type StatusKey = "all" | UserStatus;

const ROLE_TABS: { key: RoleKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "admin", label: "Admins" },
  { key: "helper", label: "Helpers" },
  { key: "beneficiary", label: "Beneficiaries" },
  { key: "distributor", label: "Distributors" },
];

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  helper: "Helper",
  beneficiary: "Beneficiary",
  distributor: "Distributor",
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/* ------------------------------------------------------------------ */
/* KPI card                                                            */
/* ------------------------------------------------------------------ */

function KpiCard({
  label,
  value,
  caption,
  icon,
  tint = "var(--ath-majorelle)",
  soft = "var(--ath-majorelle-soft)",
  tone = "",
}: {
  label: string;
  value: number;
  caption: string;
  icon: ReactNode;
  tint?: string;
  soft?: string;
  tone?: string;
}) {
  return (
    <div className={`ath-kpi ${tone}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="ath-kpi-label">{label}</p>
        <span
          style={{
            width: 30,
            height: 30,
            borderRadius: 10,
            display: "grid",
            placeItems: "center",
            background: soft,
            color: tint,
            flex: "none",
          }}
        >
          {icon}
        </span>
      </div>

      <div className="ath-kpi-value">
        <Counter value={value} />
      </div>

      <p style={{ fontSize: 12, color: "var(--ath-mute)", marginTop: 8, lineHeight: 1.45 }}>
        {caption}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function UsersPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  const [role, setRole] = useState<RoleKey>("all");
  const [status, setStatus] = useState<StatusKey>("all");
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  useSectionReveal(rootRef);

  const users = state.users;

  const pendingVerification = users.filter((u) => u.status === "pending").length;
  const suspended = users.filter((u) => u.status === "suspended").length;
  const activeVolunteers = users.filter(
    (u) =>
      u.status === "active" &&
      u.volunteerProfileStatus !== undefined &&
      u.volunteerProfileStatus !== "rejected",
  ).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (role !== "all" && u.role !== role) return false;
      if (status !== "all" && u.status !== status) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q)
      );
    });
  }, [users, role, status, query]);

  const countFor = (key: RoleKey) => users.filter((u) => key === "all" || u.role === key).length;

  const resetFilters = () => {
    setRole("all");
    setStatus("all");
    setQuery("");
  };

  const askVerify = (id: string, name: string) =>
    setConfirm({
      title: "Verify this account?",
      message: `${name} will be marked as identity-verified and switched to active status.`,
      confirmLabel: "Verify account",
      tone: "primary",
      icon: "archive",
      onConfirm: () => {
        actions.patchUser(id, { verified: true, status: "active" });
        setConfirm(null);
      },
      onCancel: () => setConfirm(null),
    });

  const askSuspend = (id: string, name: string) =>
    setConfirm({
      title: "Suspend this account?",
      message: `${name} will lose access to the platform immediately. Donations, requests and moderation history stay preserved.`,
      confirmLabel: "Suspend account",
      tone: "danger",
      icon: "alert",
      reasonLabel: "Reason for suspension",
      reasonPlaceholder: "Explain the decision for the record…",
      reasonHint: "Shown in the suspension notice (prototype only).",
      onConfirm: () => {
        actions.patchUser(id, { status: "suspended" });
        setConfirm(null);
      },
      onCancel: () => setConfirm(null),
    });

  const askActivate = (id: string, name: string) =>
    setConfirm({
      title: "Reactivate this account?",
      message: `${name} will regain access to ATHAR with the permissions of their role.`,
      confirmLabel: "Reactivate",
      tone: "primary",
      icon: "archive",
      onConfirm: () => {
        actions.patchUser(id, { status: "active" });
        setConfirm(null);
      },
      onCancel: () => setConfirm(null),
    });

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="People"
        title="Users"
        description="Every account on the platform — verification, roles and access in one directory."
        actions={
          <span className="ath-tag">
            <Users size={12} aria-hidden="true" />
            {users.length} accounts
          </span>
        }
      />

      {/* ============ KPIs ============ */}
      <section
        data-enter
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(224px, 1fr))",
          gap: 18,
          marginBottom: 24,
        }}
      >
        <KpiCard
          label="Total users"
          value={users.length}
          caption="Registered accounts of all roles"
          icon={<Users size={15} aria-hidden="true" />}
        />
        <KpiCard
          label="Pending verification"
          value={pendingVerification}
          caption="Waiting for an identity check"
          icon={<ShieldCheck size={15} aria-hidden="true" />}
          soft="var(--ath-warning-soft)"
          tint="var(--ath-warning)"
        />
        <KpiCard
          label="Suspended"
          value={suspended}
          caption="Access revoked, history preserved"
          icon={<Ban size={15} aria-hidden="true" />}
          soft="var(--ath-danger-soft)"
          tint="var(--ath-danger)"
          tone="tone-coral"
        />
        <KpiCard
          label="Active volunteers"
          value={activeVolunteers}
          caption="Volunteer profiles in good standing"
          icon={<UserCheck size={15} aria-hidden="true" />}
          soft="var(--ath-success-soft)"
          tint="var(--ath-success)"
        />
      </section>

      {/* ============ FILTERS ============ */}
      <div data-enter className="flex flex-wrap items-center gap-3" style={{ marginBottom: 20 }}>
        <div className="ath-tabs" role="tablist" aria-label="Filter users by role">
          {ROLE_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={role === t.key}
              className={`ath-tab${role === t.key ? " is-active" : ""}`}
              onClick={() => setRole(t.key)}
            >
              {t.label}
              <span className="ath-tab-count">{countFor(t.key)}</span>
            </button>
          ))}
        </div>

        <label className="ath-search">
          <Search size={16} aria-hidden="true" />
          <input
            className="ath-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email or city…"
            aria-label="Search users"
          />
        </label>

        <select
          className="ath-select"
          style={{ width: "auto", minWidth: 172 }}
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusKey)}
          aria-label="Filter users by status"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {/* ============ TABLE ============ */}
      <section data-reveal className="ath-card">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={24} aria-hidden="true" />}
            title="No users found"
            description="No account matches the current role, status and search filters."
            action={
              <button type="button" className="ath-btn ath-btn-quiet" onClick={resetFilters}>
                Clear filters
              </button>
            }
          />
        ) : (
          <div className="ath-table-wrap">
            <table className="ath-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>City</th>
                  <th>Joined</th>
                  <th>Verified</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center" style={{ gap: 12 }}>
                        <span
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: "50%",
                            display: "grid",
                            placeItems: "center",
                            fontSize: 12.5,
                            fontWeight: 600,
                            color: "#fff",
                            background:
                              "linear-gradient(140deg, var(--ath-majorelle), #8b7bff 55%, var(--ath-coral))",
                            flex: "none",
                          }}
                        >
                          {initials(u.name)}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 600 }}>{u.name}</div>
                          <div
                            style={{
                              fontSize: 12,
                              color: "var(--ath-mute)",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {u.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="ath-tag">{ROLE_LABELS[u.role]}</span>
                    </td>
                    <td style={{ color: "var(--ath-ink-2)" }}>{u.city}</td>
                    <td style={{ color: "var(--ath-mute)" }}>{shortTime(u.joinedAt)}</td>
                    <td>
                      {u.verified ? (
                        <span
                          className="flex items-center"
                          style={{
                            gap: 6,
                            fontSize: 12.5,
                            fontWeight: 600,
                            color: "var(--ath-success)",
                          }}
                        >
                          <ShieldCheck size={15} aria-hidden="true" />
                          Verified
                        </span>
                      ) : (
                        <span style={{ fontSize: 12.5, color: "var(--ath-mute)" }}>
                          Unverified
                        </span>
                      )}
                    </td>
                    <td>
                      <StatusPill status={u.status} />
                    </td>
                    <td>
                      <div
                        className="flex items-center justify-end"
                        style={{ gap: 8, flexWrap: "wrap" }}
                      >
                        {!u.verified && (
                          <button
                            type="button"
                            className="ath-btn ath-btn-primary ath-btn-sm"
                            onClick={() => askVerify(u.id, u.name)}
                          >
                            <Check size={13} aria-hidden="true" />
                            Verify
                          </button>
                        )}
                        {u.status !== "suspended" ? (
                          <button
                            type="button"
                            className="ath-btn ath-btn-quiet ath-btn-sm"
                            onClick={() => askSuspend(u.id, u.name)}
                          >
                            <Ban size={13} aria-hidden="true" />
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="ath-btn ath-btn-ghost ath-btn-sm"
                            onClick={() => askActivate(u.id, u.name)}
                          >
                            <UserCheck size={13} aria-hidden="true" />
                            Activate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog request={confirm} />
    </div>
  );
}
