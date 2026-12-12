import { useState } from "react";
import { Save, ShieldCheck } from "lucide-react";
import { SectionHeader } from "../../admin/components/ui/primitives";
import { useDistributor } from "../DistributorStore";

export default function DistributorSettingsPage() {
  const { toast } = useDistributor();
  const [settings, setSettings] = useState({
    deliveryAssignments: true,
    scheduleChanges: true,
    issueResponses: true,
    validationUpdates: true,
  });

  return (
    <div>
      <SectionHeader eyebrow="Account · Preferences" title="Settings" description="Configure delivery notifications and account security preferences." />
      <div className="ath-grid-12">
        <section data-enter className="ath-card ath-card-flat ath-card-pad col-span-12 lg:col-span-7">
          <h2 style={{ fontSize: 16, margin: "0 0 14px" }}>Notification preferences</h2>
          <div style={{ display: "grid", gap: 8 }}>
            {[
              ["deliveryAssignments", "New distribution assignments"],
              ["scheduleChanges", "Schedule and route changes"],
              ["issueResponses", "Responses to submitted issues"],
              ["validationUpdates", "Delivery validation updates"],
            ].map(([key, label]) => (
              <label key={key} className="distributor-setting-row">
                <div><strong>{label}</strong><span>Receive an in-app notification.</span></div>
                <input
                  type="checkbox"
                  checked={settings[key as keyof typeof settings]}
                  onChange={(event) => setSettings({ ...settings, [key]: event.target.checked })}
                />
              </label>
            ))}
          </div>
          <button type="button" className="ath-btn ath-btn-primary" style={{ marginTop: 14 }} onClick={() => toast("success", "Preferences saved", "Your notification preferences were updated.")}>
            <Save size={15} /> Save preferences
          </button>
        </section>
        <section data-enter className="ath-card ath-card-flat ath-card-pad col-span-12 lg:col-span-5">
          <h2 style={{ fontSize: 16, margin: "0 0 14px" }}>Password</h2>
          <div style={{ display: "grid", gap: 12 }}>
            <div className="ath-field"><label className="ath-label">Current password</label><input type="password" className="ath-input" /></div>
            <div className="ath-field"><label className="ath-label">New password</label><input type="password" className="ath-input" /></div>
            <div className="ath-field"><label className="ath-label">Confirm password</label><input type="password" className="ath-input" /></div>
            <button type="button" className="ath-btn ath-btn-quiet" onClick={() => toast("success", "Password update requested", "Password changes are simulated in this local dashboard.")}><ShieldCheck size={15} /> Update password</button>
          </div>
        </section>
      </div>
    </div>
  );
}
