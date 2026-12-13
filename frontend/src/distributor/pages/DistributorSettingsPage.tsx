import { useEffect, useState } from "react";
import { Save, ShieldCheck } from "lucide-react";
import { SectionHeader } from "../../admin/components/ui/primitives";
import { useDistributor } from "../DistributorStore";
import type { DistributorNotificationPreferences } from "../distributorApi";

export default function DistributorSettingsPage() {
  const { notificationPreferences, updateNotificationPreferences, updatePassword } = useDistributor();
  const [settings, setSettings] = useState(notificationPreferences);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => setSettings(notificationPreferences), [notificationPreferences]);

  const preferenceRows: Array<{ key: keyof DistributorNotificationPreferences; label: string }> = [
    { key: "deliveryAssignments", label: "New distribution assignments" },
    { key: "scheduleChanges", label: "Schedule and route changes" },
    { key: "issueResponses", label: "Responses to submitted issues" },
    { key: "validationUpdates", label: "Delivery validation updates" },
  ];

  return (
    <div>
      <SectionHeader eyebrow="Account · Preferences" title="Settings" description="Configure delivery notifications and account security preferences." />
      <div className="ath-grid-12">
        <section data-enter className="ath-card ath-card-flat ath-card-pad col-span-12 lg:col-span-7">
          <h2 style={{ fontSize: 16, margin: "0 0 14px" }}>Notification preferences</h2>
          <div style={{ display: "grid", gap: 8 }}>
            {preferenceRows.map(({ key, label }) => (
              <label key={key} className="distributor-setting-row">
                <div><strong>{label}</strong><span>Receive an in-app notification.</span></div>
                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(event) => setSettings({ ...settings, [key]: event.target.checked })}
                />
              </label>
            ))}
          </div>
          <button type="button" className="ath-btn ath-btn-primary" style={{ marginTop: 14 }} onClick={() => void updateNotificationPreferences(settings)}>
            <Save size={15} /> Save preferences
          </button>
        </section>
        <section data-enter className="ath-card ath-card-flat ath-card-pad col-span-12 lg:col-span-5">
          <h2 style={{ fontSize: 16, margin: "0 0 14px" }}>Password</h2>
          <form
            style={{ display: "grid", gap: 12 }}
            onSubmit={(event) => {
              event.preventDefault();
              if (newPassword !== confirmPassword) return;
              void updatePassword(currentPassword, newPassword).then((updated) => {
                if (updated) {
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                }
              });
            }}
          >
            <div className="ath-field"><label className="ath-label" htmlFor="current-password">Current password</label><input id="current-password" type="password" autoComplete="current-password" required className="ath-input" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></div>
            <div className="ath-field"><label className="ath-label" htmlFor="new-password">New password</label><input id="new-password" type="password" autoComplete="new-password" minLength={12} required className="ath-input" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></div>
            <div className="ath-field"><label className="ath-label" htmlFor="confirm-password">Confirm password</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={12} required className="ath-input" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></div>
            {confirmPassword && newPassword !== confirmPassword && <p role="alert" style={{ color: "var(--ath-danger, #b42318)", margin: 0, fontSize: 12 }}>Passwords do not match.</p>}
            <button type="submit" className="ath-btn ath-btn-quiet" disabled={!newPassword || newPassword !== confirmPassword}><ShieldCheck size={15} /> Update password</button>
          </form>
        </section>
      </div>
    </div>
  );
}
