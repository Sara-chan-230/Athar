import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import { downloadDonationReceiptPdf } from "../services/pdfReceipt";
import type { AdminUser, UserRole, UserStatus } from "../types";
import { EmptyState, SectionHeader, StatusPill, money } from "../components/ui/primitives";
import Drawer from "../components/ui/Drawer";
import { useSectionReveal } from "../hooks/motion";

const ROLE_TABS: Array<{ key: "all" | UserRole; label: string }> = [
  { key: "all", label: "All Users" },
  { key: "helper", label: "Helpers" },
  { key: "beneficiary", label: "Beneficiaries" },
  { key: "distributor", label: "Distributors" },
  { key: "admin", label: "Administrators" },
];

export default function UsersAdminPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  useSectionReveal(rootRef, { stagger: 0.05 });

  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | UserStatus>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Create distributor/admin form
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPhone, setStaffPhone] = useState("+212 661-");
  const [staffCity, setStaffCity] = useState("Rabat");
  const [staffRole, setStaffRole] = useState<"distributor" | "admin">("distributor");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffPasswordConfirm, setStaffPasswordConfirm] = useState("");
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [staffPasswordError, setStaffPasswordError] = useState<string | null>(null);

  const passwordRequirements = [
    { label: "At least 12 characters", met: staffPassword.length >= 12 },
    { label: "Uppercase and lowercase letters", met: /[a-z]/.test(staffPassword) && /[A-Z]/.test(staffPassword) },
    { label: "At least one number", met: /\d/.test(staffPassword) },
    { label: "At least one symbol", met: /[^A-Za-z0-9]/.test(staffPassword) },
  ];
  const staffPasswordIsStrong = passwordRequirements.every((requirement) => requirement.met);

  const closeCreateStaff = () => {
    setCreateOpen(false);
    setStaffPassword("");
    setStaffPasswordConfirm("");
    setShowStaffPassword(false);
    setStaffPasswordError(null);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q) &&
        !u.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.users, roleFilter, statusFilter, query]);

  const selected: AdminUser | null = useMemo(
    () => state.users.find((u) => u.id === selectedId) ?? null,
    [state.users, selectedId],
  );

  // Aggregated profile data for the selected user
  const selectedDonations = useMemo(
    () =>
      selected
        ? state.donations.filter(
            (d) => d.donorEmail.toLowerCase() === selected.email.toLowerCase(),
          )
        : [],
    [state.donations, selected],
  );

  const selectedVolunteerProfile = useMemo(
    () =>
      selected?.volunteerProfileId
        ? state.volunteerProfiles.find((vp) => vp.id === selected.volunteerProfileId) ?? null
        : null,
    [state.volunteerProfiles, selected],
  );

  const selectedParticipations = useMemo(
    () =>
      selected ? state.applications.filter((a) => a.userId === selected.id) : [],
    [state.applications, selected],
  );

  const selectedAidRequests = useMemo(
    () =>
      selected
        ? state.aidRequests.filter(
            (r) =>
              r.beneficiary.toLowerCase() === selected.name.toLowerCase() ||
              r.beneficiaryEmail.toLowerCase() === selected.email.toLowerCase(),
          )
        : [],
    [state.aidRequests, selected],
  );

  const selectedDistributions = useMemo(
    () =>
      selected
        ? state.distributions.filter((d) => d.distributorId === selected.id)
        : [],
    [state.distributions, selected],
  );

  const selectedPosts = useMemo(
    () =>
      selected
        ? state.posts.filter((p) => p.author.toLowerCase() === selected.name.toLowerCase())
        : [],
    [state.posts, selected],
  );

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim() || !staffEmail.trim()) return;
    if (!staffPasswordIsStrong) {
      setStaffPasswordError("Choose a password that meets every strength requirement.");
      return;
    }
    if (staffPassword !== staffPasswordConfirm) {
      setStaffPasswordError("The password confirmation does not match.");
      return;
    }
    actions.createStaffUser({
      name: staffName,
      email: staffEmail,
      phone: staffPhone,
      city: staffCity,
      role: staffRole,
      password: staffPassword,
    });
    setCreateOpen(false);
    setStaffName("");
    setStaffEmail("");
    setStaffPassword("");
    setStaffPasswordConfirm("");
    setShowStaffPassword(false);
    setStaffPasswordError(null);
  };

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Management · Community & Staff"
        title="Users & Linked Profiles"
        description="Manage helpers (with optional volunteer profiles), beneficiaries, distributors, and administrators. Sensitive national IDs remain masked."
        actions={
          <button type="button" className="ath-btn ath-btn-coral" onClick={() => setCreateOpen(true)}>
            <UserPlus size={16} />
            Add Distributor / Admin
          </button>
        }
      />

      <div data-enter className="ath-protect neutral" style={{ marginBottom: 20, width: "100%" }}>
        <Users size={15} />
        <span>
          <strong>Unified Helper Model:</strong> Volunteers are not separate user accounts — a Helper
          can hold a linked Volunteer Profile (e.g. Pending / Approved) directly on their account.
        </span>
      </div>

      <div
        data-enter
        className="ath-filter-toolbar"
      >
        <div className="ath-tabs" role="tablist">
          {ROLE_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={roleFilter === t.key}
              className={`ath-tab${roleFilter === t.key ? " is-active" : ""}`}
              onClick={() => setRoleFilter(t.key)}
            >
              {t.label}
              <span className="ath-tab-count">
                {t.key === "all"
                  ? state.users.length
                  : state.users.filter((u) => u.role === t.key).length}
              </span>
            </button>
          ))}
        </div>

        <select
          className="ath-select"
          style={{ width: 155 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | UserStatus)}
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="suspended">Suspended</option>
        </select>

        <div className="ath-search" style={{ marginLeft: "auto" }}>
          <Search size={15} aria-hidden="true" />
          <input
            className="ath-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, city…"
          />
        </div>
      </div>

      <div data-enter className="ath-card ath-card-flat">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title="No matching users"
            description="Adjust role or status filters."
          />
        ) : (
          <div className="ath-table-wrap">
            <table className="ath-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role & Volunteer Link</th>
                  <th>City</th>
                  <th>Account Status</th>
                  <th>Activity Summary</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                        <span className="ath-avatar" style={{ width: 34, height: 34, fontSize: 12 }}>
                          {u.name
                            .split(" ")
                            .map((w) => w[0])
                            .join("")
                            .slice(0, 2)}
                        </span>
                        <div>
                          <div style={{ fontWeight: 600 }}>{u.name}</div>
                          <div style={{ fontSize: 12, color: "var(--ath-mute)" }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                        <span className={`ath-tag ${u.role === "admin" ? "coral" : ""}`} style={{ textTransform: "capitalize" }}>
                          {u.role}
                        </span>
                        {u.volunteerProfileStatus && (
                          <span className="ath-tag neutral">
                            Volunteer: {u.volunteerProfileStatus}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>{u.city}</td>
                    <td>
                      <StatusPill status={u.status} />
                    </td>
                    <td style={{ fontSize: 12.5, color: "var(--ath-mute)", maxWidth: 230 }}>
                      {u.contribution}
                    </td>
                    <td>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                        <button
                          type="button"
                          className="ath-btn ath-btn-quiet ath-btn-sm"
                          onClick={() => setSelectedId(u.id)}
                        >
                          <Eye size={13} />
                          Profile
                        </button>
                        {u.role === "beneficiary" && u.status === "pending" && (
                          <button
                            type="button"
                            className="ath-btn ath-btn-primary ath-btn-sm"
                            onClick={() => actions.patchUser(u.id, { status: "active", verified: true })}
                          >
                            Approve
                          </button>
                        )}
                        {u.role !== "admin" && (
                          <button
                            type="button"
                            className="ath-btn ath-btn-quiet ath-btn-sm"
                            onClick={() =>
                              actions.patchUser(u.id, {
                                status: u.status === "suspended" ? "active" : "suspended",
                              })
                            }
                          >
                            {u.status === "suspended" ? "Reactivate" : "Suspend"}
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
      </div>

      {/* Comprehensive Role-Aware User Detail Drawer */}
      <Drawer open={Boolean(selected)} onClose={() => setSelectedId(null)} labelledBy="user-drawer-title">
        {selected && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <StatusPill status={selected.status} />
              <span className="ath-tag" style={{ textTransform: "capitalize" }}>
                {selected.role}
              </span>
              {selected.verified && (
                <span className="ath-tag neutral">
                  <UserCheck size={12} /> Verified
                </span>
              )}
            </div>

            <h2 id="user-drawer-title" className="ath-serif" style={{ fontSize: 30, margin: "12px 0 4px" }}>
              {selected.name}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--ath-mute)" }}>
              {selected.email} · {selected.phone} · {selected.city} · Joined {selected.joinedAt}
            </p>

            {/* Masked confidential info if applicable */}
            {selected.maskedNationalId && (
              <div className="ath-protect neutral" style={{ marginTop: 14, width: "100%" }}>
                <Lock size={14} />
                <span>
                  Encrypted National ID: <strong>{selected.maskedNationalId}</strong> · Address:{" "}
                  {selected.address} ({selected.householdSize} household members)
                </span>
              </div>
            )}

            {/* Quick Account Controls */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
              {selected.role === "beneficiary" && !selected.verified && (
                <button
                  type="button"
                  className="ath-btn ath-btn-primary ath-btn-sm"
                  onClick={() => actions.patchUser(selected.id, { verified: true, status: "active" })}
                >
                  <CheckCircle2 size={13} />
                  Approve Beneficiary Account
                </button>
              )}
              {selected.role !== "admin" && (
                <button
                  type="button"
                  className={`ath-btn ath-btn-sm ${
                    selected.status === "suspended" ? "ath-btn-primary" : "ath-btn-danger"
                  }`}
                  onClick={() =>
                    actions.patchUser(selected.id, {
                      status: selected.status === "suspended" ? "active" : "suspended",
                    })
                  }
                >
                  <ShieldAlert size={13} />
                  {selected.status === "suspended" ? "Reactivate Account" : "Suspend Account"}
                </button>
              )}
            </div>

            {/* HELPER AGGREGATION */}
            {selected.role === "helper" && (
              <div style={{ marginTop: 22, display: "grid", gap: 18 }}>
                <div>
                  <div className="ath-label" style={{ marginBottom: 8 }}>
                    Donations & Receipts ({selectedDonations.length})
                  </div>
                  {selectedDonations.length === 0 ? (
                    <p style={{ fontSize: 13, color: "var(--ath-mute)" }}>No donations recorded under this email yet.</p>
                  ) : (
                    <div style={{ display: "grid", gap: 8 }}>
                      {selectedDonations.map((d) => (
                        <div
                          key={d.id}
                          style={{
                            padding: "10px 14px",
                            borderRadius: 12,
                            background: "#fff",
                            border: "1px solid var(--ath-line)",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{d.campaignTitle}</div>
                            <div style={{ fontSize: 11.5, color: "var(--ath-mute)" }}>
                              {d.reference} · {money(d.amount)}
                            </div>
                          </div>
                          {d.status === "completed" && (
                            <button
                              type="button"
                              className="ath-btn ath-btn-quiet ath-btn-sm"
                              onClick={() => downloadDonationReceiptPdf(d, state.settings)}
                            >
                              <Download size={12} />
                              PDF
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="ath-label" style={{ marginBottom: 8 }}>
                    Linked Volunteer Profile
                  </div>
                  {selectedVolunteerProfile ? (
                    <div style={{ padding: 14, borderRadius: 14, background: "#fff", border: "1px solid var(--ath-line)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <strong>Status: {selectedVolunteerProfile.status.toUpperCase()}</strong>
                        <Link to="/admin/volunteering" style={{ fontSize: 12, color: "#5B4BDB", fontWeight: 600 }}>
                          Open in Volunteering →
                        </Link>
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--ath-mute)", marginTop: 6 }}>
                        Skills: {selectedVolunteerProfile.skills.join(", ")} · {selectedVolunteerProfile.availability}
                      </div>
                    </div>
                  ) : (
                    <p style={{ fontSize: 13, color: "var(--ath-mute)" }}>This helper has not opened a volunteer profile.</p>
                  )}
                </div>

                {selectedParticipations.length > 0 && (
                  <div>
                    <div className="ath-label" style={{ marginBottom: 8 }}>
                      Session Participations ({selectedParticipations.length})
                    </div>
                    {selectedParticipations.map((p) => (
                      <div
                        key={p.id}
                        style={{ padding: 10, borderRadius: 10, background: "#fff", border: "1px solid var(--ath-line)", fontSize: 12.5, marginBottom: 6 }}
                      >
                        <strong>{p.sessionTitle}</strong> · {p.campaignTitle} ({p.status} · {p.attendance})
                      </div>
                    ))}
                  </div>
                )}

                {selectedPosts.length > 0 && (
                  <div>
                    <div className="ath-label" style={{ marginBottom: 8 }}>
                      Community Activity ({selectedPosts.length} post)
                    </div>
                    {selectedPosts.map((p) => (
                      <div key={p.id} style={{ padding: 10, borderRadius: 10, background: "#fff", border: "1px solid var(--ath-line)", fontSize: 12.5 }}>
                        <strong>{p.title}</strong> · {p.likes} likes
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* BENEFICIARY AGGREGATION */}
            {selected.role === "beneficiary" && (
              <div style={{ marginTop: 22 }}>
                <div className="ath-label" style={{ marginBottom: 8 }}>
                  Submitted Aid Requests ({selectedAidRequests.length})
                </div>
                {selectedAidRequests.map((req) => (
                  <Link
                    key={req.id}
                    to={`/admin/aid-requests/${req.id}`}
                    style={{
                      display: "block",
                      padding: 14,
                      borderRadius: 14,
                      background: "#fff",
                      border: "1px solid var(--ath-line)",
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>{req.reference} · {req.category}</strong>
                      <StatusPill status={req.status} />
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--ath-mute)", marginTop: 4 }}>
                      {req.title} · {money(req.amount)}
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* DISTRIBUTOR AGGREGATION */}
            {selected.role === "distributor" && (
              <div style={{ marginTop: 22 }}>
                <div className="ath-label" style={{ marginBottom: 8 }}>
                  Assigned Distributions ({selectedDistributions.length})
                </div>
                {selectedDistributions.map((dist) => (
                  <div
                    key={dist.id}
                    style={{
                      padding: 14,
                      borderRadius: 14,
                      background: "#fff",
                      border: "1px solid var(--ath-line)",
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>{dist.reference} · {dist.title}</strong>
                      <StatusPill status={dist.status} />
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--ath-mute)", marginTop: 4 }}>
                      {dist.location} · {dist.progressPct}% completed
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ADMIN AGGREGATION */}
            {selected.role === "admin" && (
              <div style={{ marginTop: 22, padding: 14, borderRadius: 14, background: "#fff", border: "1px solid var(--ath-line)" }}>
                <div className="ath-label">Administrative Privilege Scope</div>
                <p style={{ margin: "6px 0 0", fontSize: 13.5, lineHeight: 1.55 }}>
                  Full supervisory access across campaign lifecycle, donation refunds, beneficiary request verification, distributor assignment, and community moderation.
                </p>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Add Distributor / Admin Account Drawer */}
      <Drawer open={createOpen} onClose={closeCreateStaff} labelledBy="add-staff-title">
        <h2 id="add-staff-title" className="ath-serif" style={{ fontSize: 28, margin: "0 0 6px" }}>
          Create Staff Account
        </h2>
        <p style={{ fontSize: 13.5, color: "var(--ath-mute)", margin: "0 0 20px" }}>
          Administrators and Distributors are provisioned internally and never exposed on public sign-up.
        </p>
        <p style={{ fontSize: 12, lineHeight: 1.55, color: "var(--ath-mute)", margin: "0 0 18px", padding: "10px 12px", borderRadius: 10, background: "var(--ath-surface-2)", border: "1px solid var(--ath-line)" }}>
          Set a strong initial password for the new staff member. This local preview saves staff details only and does not store or provision credentials.
        </p>

        <form onSubmit={handleCreateStaff} style={{ display: "grid", gap: 14 }}>
          <div className="ath-field">
            <label className="ath-label">Account Role</label>
            <select
              className="ath-select"
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as "distributor" | "admin")}
            >
              <option value="distributor">Field Distributor</option>
              <option value="admin">Platform Administrator</option>
            </select>
          </div>

          <div className="ath-field">
            <label className="ath-label">Full Name</label>
            <input
              className="ath-input"
              required
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="e.g. Tariq Mansouri"
            />
          </div>

          <div className="ath-field">
            <label className="ath-label">Official Email</label>
            <input
              type="email"
              className="ath-input"
              required
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder="name@athar.ma"
            />
          </div>

          <div className="ath-field">
            <label className="ath-label" htmlFor="staff-initial-password">Initial Password</label>
            <div style={{ position: "relative" }}>
              <input
                id="staff-initial-password"
                type={showStaffPassword ? "text" : "password"}
                className="ath-input"
                autoComplete="new-password"
                required
                maxLength={128}
                value={staffPassword}
                aria-describedby="staff-password-requirements"
                aria-invalid={Boolean(staffPasswordError)}
                onChange={(event) => {
                  setStaffPassword(event.target.value);
                  setStaffPasswordError(null);
                }}
                placeholder="Create a strong initial password"
                style={{ paddingRight: 42 }}
              />
              <button
                type="button"
                onClick={() => setShowStaffPassword((visible) => !visible)}
                aria-label={showStaffPassword ? "Hide initial password" : "Show initial password"}
                aria-pressed={showStaffPassword}
                style={{ position: "absolute", top: "50%", right: 12, transform: "translateY(-50%)", border: 0, background: "transparent", color: "var(--ath-mute)", cursor: "pointer", display: "grid", placeItems: "center", padding: 4 }}
              >
                {showStaffPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div id="staff-password-requirements" aria-live="polite">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, margin: "8px 0 6px", fontSize: 11, color: "var(--ath-mute)" }}>
                <span>Password strength</span>
                <strong style={{ color: staffPasswordIsStrong ? "var(--ath-success)" : "var(--ath-mute)" }}>
                  {staffPasswordIsStrong ? "Strong" : "Needs improvement"}
                </strong>
              </div>
              <div style={{ height: 4, overflow: "hidden", borderRadius: 99, background: "var(--ath-line)" }}>
                <span style={{ display: "block", width: `${(passwordRequirements.filter((requirement) => requirement.met).length / passwordRequirements.length) * 100}%`, height: "100%", background: staffPasswordIsStrong ? "var(--ath-success)" : "var(--ath-majorelle)", transition: "width 160ms ease" }} />
              </div>
              <ul style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px 12px", margin: "9px 0 0", padding: 0, listStyle: "none", fontSize: 10.5 }}>
                {passwordRequirements.map((requirement) => (
                  <li key={requirement.label} style={{ color: requirement.met ? "var(--ath-success)" : "var(--ath-mute)" }}>
                    <span aria-hidden="true">{requirement.met ? "✓" : "·"}</span> {requirement.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="ath-field">
            <label className="ath-label" htmlFor="staff-confirm-password">Confirm Password</label>
            <input
              id="staff-confirm-password"
              type="password"
              className="ath-input"
              autoComplete="new-password"
              required
              maxLength={128}
              value={staffPasswordConfirm}
              aria-invalid={Boolean(staffPasswordError) || Boolean(staffPasswordConfirm && staffPassword !== staffPasswordConfirm)}
              onChange={(event) => {
                setStaffPasswordConfirm(event.target.value);
                setStaffPasswordError(null);
              }}
              placeholder="Re-enter the initial password"
            />
          </div>

          {staffPasswordError && (
            <p role="alert" style={{ margin: "-4px 0 0", color: "var(--ath-danger)", fontSize: 12 }}>
              {staffPasswordError}
            </p>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="ath-field">
              <label className="ath-label">Phone</label>
              <input className="ath-input" value={staffPhone} onChange={(e) => setStaffPhone(e.target.value)} />
            </div>
            <div className="ath-field">
              <label className="ath-label">City</label>
              <input className="ath-input" value={staffCity} onChange={(e) => setStaffCity(e.target.value)} required />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button type="button" className="ath-btn ath-btn-quiet" onClick={closeCreateStaff}>
              Cancel
            </button>
            <button type="submit" className="ath-btn ath-btn-coral">
              <Plus size={14} />
              Provision Account
            </button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
