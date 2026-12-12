import { useState } from "react";
import { Bell, Check, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useBeneficiary } from "../BeneficiaryStore";

interface NotificationPreferences {
  requestUpdates: boolean;
  distributionUpdates: boolean;
  communityUpdates: boolean;
}

const DEFAULT_PREFERENCES: NotificationPreferences = {
  requestUpdates: true,
  distributionUpdates: true,
  communityUpdates: false,
};

function readPreferences(key: string) {
  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) return { preferences: DEFAULT_PREFERENCES, warning: "" };
    const parsed: Partial<NotificationPreferences> = JSON.parse(stored);
    return {
      preferences: {
        requestUpdates: typeof parsed.requestUpdates === "boolean" ? parsed.requestUpdates : DEFAULT_PREFERENCES.requestUpdates,
        distributionUpdates: typeof parsed.distributionUpdates === "boolean" ? parsed.distributionUpdates : DEFAULT_PREFERENCES.distributionUpdates,
        communityUpdates: typeof parsed.communityUpdates === "boolean" ? parsed.communityUpdates : DEFAULT_PREFERENCES.communityUpdates,
      },
      warning: "",
    };
  } catch {
    return { preferences: DEFAULT_PREFERENCES, warning: "Saved notification settings could not be read. Default preferences are shown." };
  }
}

export default function BeneficiarySettingsPage() {
  const { profile, notify } = useBeneficiary();
  const storageKey = `athar.beneficiary.preferences.${profile.email.toLowerCase()}`;
  const [initial] = useState(() => readPreferences(storageKey));
  const [preferences, setPreferences] = useState(initial.preferences);
  const [warning, setWarning] = useState(initial.warning);

  const save = () => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(preferences));
      setWarning("");
      notify("success", "Preferences saved", "Your notification settings are saved in this browser preview.");
    } catch {
      setWarning("Browser storage is unavailable. Your notification preferences were not saved.");
      notify("error", "Could not save preferences", "Browser storage is unavailable. Your notification preferences were not saved.");
    }
  };
  const toggle = (key: keyof NotificationPreferences) => {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
  };

  return <div className="beneficiary-page">
    <div className="beneficiary-page-header"><div><p className="ath-eyebrow">ACCOUNT</p><h1>Settings</h1><p>Choose the updates you want to see and review your privacy information.</p></div><button type="button" className="ath-btn ath-btn-primary" onClick={save}><Check size={14} /> Save preferences</button></div>
    {warning && <p className="beneficiary-form-error" role="alert">{warning}</p>}
    <section className="ath-card ath-card-pad beneficiary-settings-section"><div className="beneficiary-panel-heading"><div><p className="ath-eyebrow">NOTIFICATIONS</p><h2>Updates in your account</h2></div><span className="beneficiary-profile-edit-icon"><Bell size={16} /></span></div><p className="beneficiary-settings-intro">Control which updates appear in your Athar dashboard. These local preview preferences do not change email or SMS delivery.</p>
      <label className="beneficiary-setting-row"><span><strong>Aid request updates</strong><small>Review progress, decisions, or a request for more information.</small></span><input type="checkbox" checked={preferences.requestUpdates} onChange={() => toggle("requestUpdates")} /></label>
      <label className="beneficiary-setting-row"><span><strong>Distribution updates</strong><small>Preparation, scheduling, delivery, and handover confirmation.</small></span><input type="checkbox" checked={preferences.distributionUpdates} onChange={() => toggle("distributionUpdates")} /></label>
      <label className="beneficiary-setting-row"><span><strong>Community announcements</strong><small>General updates and public programme information.</small></span><input type="checkbox" checked={preferences.communityUpdates} onChange={() => toggle("communityUpdates")} /></label>
    </section>
    <section className="ath-card ath-card-pad beneficiary-settings-section"><div className="beneficiary-panel-heading"><div><p className="ath-eyebrow">PRIVACY & ACCESS</p><h2>Your information</h2></div><span className="beneficiary-profile-edit-icon"><ShieldCheck size={16} /></span></div><div className="beneficiary-privacy-list"><article><LockKeyhole size={15} /><div><strong>Private beneficiary account</strong><p>Your profile and aid request details are only visible to your account and authorized Athar staff.</p></div></article><article><Mail size={15} /><div><strong>Contact information</strong><p>Your email address is {profile.email}. For help updating access or contact details, reach out to Athar support.</p></div></article></div><div className="beneficiary-settings-links"><Link to="/privacy">Read the privacy policy</Link><Link to="/beneficiary/profile">Review your profile</Link></div></section>
    <p className="beneficiary-profile-save-note"><LockKeyhole size={13} /><span>Preference settings are stored only in this browser for the local preview.</span></p>
  </div>;
}
