import { useEffect, useState } from "react";
import { Bell, Globe2, KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useHelper } from "../HelperStore";
import { HelperPageHeader, PrototypeNotice } from "../components/HelperPageParts";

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

function readPreferences(key: string): Preferences {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) as Partial<Preferences> } : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export default function HelperSettingsPage() {
  const { profile, notify } = useHelper();
  const storageKey = `athar.helper.preferences.${profile.email.toLowerCase()}`;
  const [preferences, setPreferences] = useState(() => readPreferences(storageKey));

  useEffect(() => {
    setPreferences(readPreferences(storageKey));
  }, [storageKey]);

  const updatePreference = (key: keyof Preferences, value: boolean | string) => {
    const next = { ...preferences, [key]: value };
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setPreferences(next);
    } catch {
      notify("error", "Could not save settings", "Check browser storage and try again.");
    }
  };

  return <div className="helper-page">
    <HelperPageHeader eyebrow="ACCOUNT" title="Settings" description="Manage your communication preferences and account security." />
    <PrototypeNotice>Preferences are saved in this browser in the current prototype. Notification delivery and password services are not connected.</PrototypeNotice>
    <div className="helper-settings-grid">
      <section data-enter className="ath-card ath-card-pad">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">COMMUNICATIONS</p><h2>Notifications</h2></div><span className="helper-settings-icon"><Bell size={17} /></span></div>
        <div className="helper-setting-list">
          <label className="helper-setting-row"><span><strong>Campaign updates</strong><small>News about campaigns you support or follow.</small></span><input type="checkbox" checked={preferences.campaignUpdates} onChange={(event) => updatePreference("campaignUpdates", event.target.checked)} /></label>
          <label className="helper-setting-row"><span><strong>Volunteering reminders</strong><small>Reminders about session requests and upcoming activities.</small></span><input type="checkbox" checked={preferences.volunteerReminders} onChange={(event) => updatePreference("volunteerReminders", event.target.checked)} /></label>
          <label className="helper-setting-row"><span><strong>Monthly impact summary</strong><small>A summary of your recorded contributions.</small></span><input type="checkbox" checked={preferences.monthlySummary} onChange={(event) => updatePreference("monthlySummary", event.target.checked)} /></label>
        </div>
        <div className="helper-setting-footer"><span>Changes are saved automatically on this device.</span></div>
      </section>
      <section data-enter className="ath-card ath-card-pad">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">PREFERENCES</p><h2>Language</h2></div><span className="helper-settings-icon"><Globe2 size={17} /></span></div>
        <label className="helper-form-field helper-language-field"><span>Dashboard language</span><select className="ath-input" value={preferences.language} onChange={(event) => updatePreference("language", event.target.value)}><option>English</option><option>Français</option><option>العربية</option></select></label>
        <p className="helper-setting-hint">Language selection is stored locally. Translated dashboard content is not available in this prototype.</p>
      </section>
      <section data-enter className="ath-card ath-card-pad helper-security-settings">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">SECURITY</p><h2>Password & sessions</h2></div><span className="helper-settings-icon"><ShieldCheck size={17} /></span></div>
        <div className="helper-security-option"><span className="helper-settings-icon soft"><KeyRound size={16} /></span><span><strong>Password</strong><small>Password reset is managed by the Athar account service.</small></span><button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => notify("info", "Password management unavailable", "Connect an account service to change or reset your password.")}>Change password</button></div>
        <div className="helper-security-option"><span className="helper-settings-icon soft"><LockKeyhole size={16} /></span><span><strong>Active session</strong><small>Your current helper dashboard session on this device.</small></span><span className="helper-session-secure">Current</span></div>
        <Link className="helper-security-contact" to="/contact">Need help with your account? Contact Athar support.</Link>
      </section>
    </div>
  </div>;
}
