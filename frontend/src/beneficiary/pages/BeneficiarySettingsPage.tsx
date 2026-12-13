import { useState } from "react";
import { Bell, Check, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useBeneficiary } from "../BeneficiaryStore";

interface NotificationPreferences {
  requestUpdates: boolean;
  distributionUpdates: boolean;
  communityUpdates: boolean;
}

export default function BeneficiarySettingsPage() {
  const { profile, preferences: savedPreferences, updatePreferences } = useBeneficiary();
  const [preferences, setPreferences] = useState(savedPreferences);

  const save = () => { void updatePreferences(preferences); };
  const toggle = (key: keyof NotificationPreferences) => {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
  };

  return <div className="beneficiary-page">
    <div className="beneficiary-page-header"><div><p className="ath-eyebrow">ACCOUNT</p><h1>Settings</h1><p>Choose the updates you want to see and review your privacy information.</p></div><button type="button" className="ath-btn ath-btn-primary" onClick={save}><Check size={14} /> Save preferences</button></div>
    <section className="ath-card ath-card-pad beneficiary-settings-section"><div className="beneficiary-panel-heading"><div><p className="ath-eyebrow">NOTIFICATIONS</p><h2>Updates in your account</h2></div><span className="beneficiary-profile-edit-icon"><Bell size={16} /></span></div><p className="beneficiary-settings-intro">Choose which request, distribution, and community updates appear in your Athar account.</p>
      <label className="beneficiary-setting-row"><span><strong>Aid request updates</strong><small>Review progress, decisions, or a request for more information.</small></span><input type="checkbox" checked={preferences.requestUpdates} onChange={() => toggle("requestUpdates")} /></label>
      <label className="beneficiary-setting-row"><span><strong>Distribution updates</strong><small>Preparation, scheduling, delivery, and handover confirmation.</small></span><input type="checkbox" checked={preferences.distributionUpdates} onChange={() => toggle("distributionUpdates")} /></label>
      <label className="beneficiary-setting-row"><span><strong>Community announcements</strong><small>General updates and public programme information.</small></span><input type="checkbox" checked={preferences.communityUpdates} onChange={() => toggle("communityUpdates")} /></label>
    </section>
    <section className="ath-card ath-card-pad beneficiary-settings-section"><div className="beneficiary-panel-heading"><div><p className="ath-eyebrow">PRIVACY & ACCESS</p><h2>Your information</h2></div><span className="beneficiary-profile-edit-icon"><ShieldCheck size={16} /></span></div><div className="beneficiary-privacy-list"><article><LockKeyhole size={15} /><div><strong>Private beneficiary account</strong><p>Your profile and aid request details are only visible to your account and authorized Athar staff.</p></div></article><article><Mail size={15} /><div><strong>Contact information</strong><p>Your email address is {profile.email}. For help updating access or contact details, reach out to Athar support.</p></div></article></div><div className="beneficiary-settings-links"><Link to="/privacy">Read the privacy policy</Link><Link to="/beneficiary/profile">Review your profile</Link></div></section>
    <p className="beneficiary-profile-save-note"><LockKeyhole size={13} /><span>Your preferences are securely stored with your Athar account.</span></p>
  </div>;
}
