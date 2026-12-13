import { useEffect, useState, type FormEvent } from "react";
import { Bell, Globe2, KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { apiRequest } from "../../services/apiClient";
import { useHelper } from "../HelperStore";
import { HelperPageHeader } from "../components/HelperPageParts";

interface Preferences {
  campaignUpdates: boolean;
  volunteerReminders: boolean;
  monthlySummary: boolean;
  language: string;
}

const DEFAULT_PREFERENCES: Preferences = {
  campaignUpdates: true,
  volunteerReminders: true,
  monthlySummary: false,
  language: "English",
};

export default function HelperSettingsPage() {
  const { notify } = useHelper();
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordValues, setPasswordValues] = useState({ current: "", next: "", confirmation: "" });
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    let active = true;
    void apiRequest<{ user?: { notification_preferences?: Partial<Preferences> | null } }>("/api/profile")
      .then((response) => {
        if (active && response.user?.notification_preferences) {
          setPreferences({ ...DEFAULT_PREFERENCES, ...response.user.notification_preferences });
        }
      })
      .catch((error: unknown) => {
        if (active) notify("error", "Could not load preferences", error instanceof Error ? error.message : "Please try again.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [notify]);

  const updatePreference = async (key: keyof Preferences, value: boolean | string) => {
    const next = { ...preferences, [key]: value };
    try {
      setSaving(true);
      await apiRequest("/api/profile/helper/preferences", { method: "PUT", body: next });
      setPreferences(next);
      notify("success", "Preferences saved", "Your settings are saved to your Athar account.");
    } catch (error) {
      notify("error", "Could not save settings", error instanceof Error ? error.message : "Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordError("");
    try {
      setSaving(true);
      await apiRequest("/api/profile/password", {
        method: "PATCH",
        body: {
          current_password: passwordValues.current,
          password: passwordValues.next,
          password_confirmation: passwordValues.confirmation,
        },
      });
      setPasswordValues({ current: "", next: "", confirmation: "" });
      setPasswordOpen(false);
      notify("success", "Password updated", "Your account password has been changed.");
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "Could not update your password.");
    } finally {
      setSaving(false);
    }
  };

  return <div className="helper-page">
    <HelperPageHeader eyebrow="ACCOUNT" title="Settings" description="Manage your communication preferences and account security." />
    <div className="helper-settings-grid">
      <section data-enter className="ath-card ath-card-pad">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">COMMUNICATIONS</p><h2>Notifications</h2></div><span className="helper-settings-icon"><Bell size={17} /></span></div>
        <div className="helper-setting-list">
          <label className="helper-setting-row"><span><strong>Campaign updates</strong><small>News about campaigns you support or follow.</small></span><input type="checkbox" disabled={loading || saving} checked={preferences.campaignUpdates} onChange={(event) => { void updatePreference("campaignUpdates", event.target.checked); }} /></label>
          <label className="helper-setting-row"><span><strong>Volunteering reminders</strong><small>Reminders about session requests and upcoming activities.</small></span><input type="checkbox" disabled={loading || saving} checked={preferences.volunteerReminders} onChange={(event) => { void updatePreference("volunteerReminders", event.target.checked); }} /></label>
          <label className="helper-setting-row"><span><strong>Monthly impact summary</strong><small>A summary of your recorded contributions.</small></span><input type="checkbox" disabled={loading || saving} checked={preferences.monthlySummary} onChange={(event) => { void updatePreference("monthlySummary", event.target.checked); }} /></label>
        </div>
        <div className="helper-setting-footer"><span aria-live="polite">{loading || saving ? <LoadingSpinner label={loading ? "Loading preferences" : "Saving settings"} size="sm" /> : "Changes are saved to your account."}</span></div>
      </section>
      <section data-enter className="ath-card ath-card-pad">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">PREFERENCES</p><h2>Language</h2></div><span className="helper-settings-icon"><Globe2 size={17} /></span></div>
        <label className="helper-form-field helper-language-field"><span>Dashboard language</span><select className="ath-input" disabled={loading || saving} value={preferences.language} onChange={(event) => { void updatePreference("language", event.target.value); }}><option>English</option><option>Français</option><option>العربية</option></select></label>
        <p className="helper-setting-hint">Language preferences are saved to your Athar account.</p>
      </section>
      <section data-enter className="ath-card ath-card-pad helper-security-settings">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">SECURITY</p><h2>Password & sessions</h2></div><span className="helper-settings-icon"><ShieldCheck size={17} /></span></div>
        <div className="helper-security-option"><span className="helper-settings-icon soft"><KeyRound size={16} /></span><span><strong>Password</strong><small>Update the password for your Athar account.</small></span><button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => setPasswordOpen((open) => !open)}>Change password</button></div>
        {passwordOpen && <form className="helper-password-form" onSubmit={changePassword}>
          <label className="helper-form-field"><span>Current password</span><input className="ath-input" type="password" autoComplete="current-password" value={passwordValues.current} onChange={(event) => setPasswordValues((current) => ({ ...current, current: event.target.value }))} required /></label>
          <label className="helper-form-field"><span>New password</span><input className="ath-input" type="password" autoComplete="new-password" value={passwordValues.next} onChange={(event) => setPasswordValues((current) => ({ ...current, next: event.target.value }))} required minLength={12} /></label>
          <label className="helper-form-field"><span>Confirm new password</span><input className="ath-input" type="password" autoComplete="new-password" value={passwordValues.confirmation} onChange={(event) => setPasswordValues((current) => ({ ...current, confirmation: event.target.value }))} required minLength={12} /></label>
          {passwordError && <p className="helper-form-error" role="alert">{passwordError}</p>}
          <div className="ath-dialog-actions"><button type="button" className="ath-btn ath-btn-quiet" onClick={() => setPasswordOpen(false)}>Cancel</button><button type="submit" className="ath-btn ath-btn-primary" disabled={saving} aria-label={saving ? "Saving password" : undefined}>{saving ? <LoadingSpinner label="Saving password" size="sm" /> : "Save password"}</button></div>
        </form>}
        <div className="helper-security-option"><span className="helper-settings-icon soft"><LockKeyhole size={16} /></span><span><strong>Active session</strong><small>Your current helper dashboard session on this device.</small></span><span className="helper-session-secure">Current</span></div>
        <Link className="helper-security-contact" to="/contact">Need help with your account? Contact Athar support.</Link>
      </section>
    </div>
  </div>;
}
