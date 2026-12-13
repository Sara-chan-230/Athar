import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Lock, Save, ShieldCheck } from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import { SectionHeader } from "../components/ui/primitives";
import { useSectionReveal } from "../hooks/motion";

const ROLE_MATRIX = [
  {
    role: "Visitor",
    scope: "Public Read-Only",
    permissions: [
      "View active campaigns across Morocco",
      "Read published community posts",
      "Zero administrative or submission access",
    ],
  },
  {
    role: "Helper",
    scope: "Donor & Optional Volunteer Profile",
    permissions: [
      "Donate and view own donations + downloadable PDF receipts",
      "Create linked Volunteer Profile (approved separately) & join/cancel campaign sessions",
      "Submit stories for moderation, like/comment, edit/delete own posts, report content",
    ],
  },
  {
    role: "Beneficiary",
    scope: "Aid Applicant (Verified Gate)",
    permissions: [
      "View active campaigns",
      "Submit aid requests ONLY after account verification/approval",
      "View own requests & received distributions, report inappropriate content",
    ],
  },
  {
    role: "Distributor",
    scope: "Field Logistics Partner",
    permissions: [
      "View ONLY distributions assigned to their distributor ID",
      "Confirm deliveries, upload field notes, or report logistics problems",
      "Submit updates for moderation review, comment/like, view own delivery stats",
    ],
  },
  {
    role: "Admin",
    scope: "Full Control Center Authority",
    permissions: [
      "Create/manage campaigns & sessions while enforcing non-destructive integrity rules",
      "Inspect donations, preview/issue PDF receipts, process simulated refunds",
      "Approve/reject beneficiaries, volunteer profiles, participations & aid requests",
      "Schedule/assign distributions, moderate community content, provision distributors/admins",
    ],
  },
];

export default function SettingsAdminPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  useSectionReveal(rootRef, { stagger: 0.05 });

  const [form, setForm] = useState(state.settings);

  useEffect(() => {
    setForm(state.settings);
  }, [state.settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    actions.updateSettings(form);
  };

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="System · Configuration & Security Matrix"
        title="Platform Settings & Role Permissions"
        description="Configure receipt branding metadata and inspect the authoritative Athar role capability matrix."
      />

      <div className="ath-grid-12" style={{ alignItems: "start" }}>
        <section data-enter className="ath-card ath-card-flat ath-card-pad col-span-12 lg:col-span-5">
          <p className="ath-eyebrow">Receipt & Notification Metadata</p>
          <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 16px" }}>
            Organization Details
          </h2>

          <form onSubmit={handleSave} style={{ display: "grid", gap: 14 }}>
            <div className="ath-field">
              <label className="ath-label">Platform Legal Name</label>
              <input
                className="ath-input"
                value={form.platformName}
                onChange={(e) => setForm({ ...form, platformName: e.target.value })}
              />
            </div>

            <div className="ath-field">
              <label className="ath-label">Support Email (Printed on PDF Receipts)</label>
              <input
                className="ath-input"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              />
            </div>

            <div className="ath-field">
              <label className="ath-label">Support Phone</label>
              <input
                className="ath-input"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              />
            </div>

            <div className="ath-field">
              <label className="ath-label">Headquarters Address</label>
              <input
                className="ath-input"
                value={form.hqAddress}
                onChange={(e) => setForm({ ...form, hqAddress: e.target.value })}
              />
            </div>

            <div className="ath-field">
              <label className="ath-label">PDF Receipt Thank-You Message</label>
              <textarea
                className="ath-textarea"
                rows={3}
                value={form.receiptThankYou}
                onChange={(e) => setForm({ ...form, receiptThankYou: e.target.value })}
              />
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={form.notifyCriticalAid}
                onChange={(e) => setForm({ ...form, notifyCriticalAid: e.target.checked })}
              />
              Prioritize Critical Aid Requests in Control Center alerts
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={form.notifyModeration}
                onChange={(e) => setForm({ ...form, notifyModeration: e.target.checked })}
              />
              Alert moderators on community scam reports
            </label>

            <button type="submit" className="ath-btn ath-btn-coral" style={{ marginTop: 6 }}>
              <Save size={15} />
              Save Configuration
            </button>
          </form>
        </section>

        <section data-enter className="ath-card ath-card-flat ath-card-pad col-span-12 lg:col-span-7">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div>
              <p className="ath-eyebrow">Authorization Blueprint</p>
              <h2 className="ath-serif" style={{ fontSize: 24, margin: "4px 0 0" }}>
                Official Role & Permission Matrix
              </h2>
            </div>
            <span className="ath-tag">
              <Lock size={12} />
              Enforced by Laravel API
            </span>
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            {ROLE_MATRIX.map((r) => (
              <div
                key={r.role}
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: r.role === "Admin" ? "var(--ath-majorelle-soft)" : "var(--ath-surface-2)",
                  border: "1px solid var(--ath-line)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: 15.5, display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <ShieldCheck size={16} color={r.role === "Admin" ? "#5B4BDB" : "#FF6B4A"} />
                    {r.role}
                  </strong>
                  <span className="ath-tag neutral">{r.scope}</span>
                </div>
                <ul style={{ margin: "10px 0 0", paddingLeft: 18, fontSize: 13, lineHeight: 1.6, color: "var(--ath-ink-2)" }}>
                  {r.permissions.map((perm) => (
                    <li key={perm}>
                      <CheckCircle2 size={11} color="#0e9f6e" style={{ display: "inline", marginRight: 6 }} />
                      {perm}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
