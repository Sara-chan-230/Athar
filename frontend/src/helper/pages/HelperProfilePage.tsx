import { useState, type ChangeEvent, type FormEvent } from "react";
import { Camera, LockKeyhole, Mail, MapPin, Pencil, Phone, ShieldCheck, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusPill } from "../../admin/components/ui/primitives";
import { useHelper } from "../HelperStore";
import { HelperModal, HelperPageHeader, PrototypeNotice } from "../components/HelperPageParts";

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "H";
}

function ProfileEditor({ onClose }: { onClose: () => void }) {
  const { profile, saveProfile, notify } = useHelper();
  const [values, setValues] = useState({
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
    city: profile.city,
    bio: profile.bio,
    photo: profile.photo,
  });
  const [error, setError] = useState("");

  const choosePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Profile photos must be 2 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const photo = reader.result;
      if (typeof photo === "string") {
        setValues((current) => ({ ...current, photo }));
        setError("");
      }
    };
    reader.onerror = () => notify("error", "Could not read photo", "Choose another image and try again.");
    reader.readAsDataURL(file);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (values.fullName.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (saveProfile({ ...values, fullName: values.fullName.trim(), email: values.email.trim(), phone: values.phone.trim(), city: values.city.trim(), bio: values.bio.trim() })) onClose();
  };

  return <HelperModal title="Edit personal information" description="Keep your contact details and introduction up to date." icon={<UserRound size={22} />} onClose={onClose} wide>
    <form className="helper-form" onSubmit={submit}>
      <label className="helper-photo-upload"><span className="helper-profile-photo">{values.photo ? <img src={values.photo} alt="Profile preview" /> : initials(values.fullName)}</span><span><strong>Profile picture</strong><small>JPG or PNG, up to 2 MB</small></span><span className="ath-btn ath-btn-quiet ath-btn-sm"><Camera size={14} /> Choose photo<input type="file" accept="image/*" onChange={choosePhoto} aria-label="Choose profile picture" /></span></label>
      <div className="helper-form-grid">
        <label className="helper-form-field"><span>Full name</span><input className="ath-input" autoComplete="name" value={values.fullName} onChange={(event) => setValues((current) => ({ ...current, fullName: event.target.value }))} /></label>
        <label className="helper-form-field"><span>Email address</span><input className="ath-input" type="email" autoComplete="email" value={values.email} onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))} /></label>
        <label className="helper-form-field"><span>Phone number</span><input className="ath-input" type="tel" autoComplete="tel" value={values.phone} onChange={(event) => setValues((current) => ({ ...current, phone: event.target.value }))} /></label>
        <label className="helper-form-field"><span>City</span><input className="ath-input" autoComplete="address-level2" value={values.city} onChange={(event) => setValues((current) => ({ ...current, city: event.target.value }))} /></label>
      </div>
      <label className="helper-form-field"><span>Short introduction</span><textarea className="ath-input" rows={3} maxLength={400} value={values.bio} onChange={(event) => setValues((current) => ({ ...current, bio: event.target.value }))} placeholder="Share a little about yourself..." /><small>{values.bio.length}/400 characters</small></label>
      {error && <p className="helper-form-error" role="alert">{error}</p>}
      <div className="ath-dialog-actions"><button type="button" className="ath-btn ath-btn-quiet" onClick={onClose}>Cancel</button><button type="submit" className="ath-btn ath-btn-primary">Save changes</button></div>
    </form>
  </HelperModal>;
}

export default function HelperProfilePage() {
  const { profile } = useHelper();
  const [editing, setEditing] = useState(false);
  return <div className="helper-page">
    <HelperPageHeader eyebrow="ACCOUNT" title="My Profile" description="Manage the personal information connected to your Athar account." actions={<button type="button" className="ath-btn ath-btn-primary ath-btn-sm" onClick={() => setEditing(true)}><Pencil size={14} /> Edit profile</button>} />
    <PrototypeNotice>Profile updates are saved to this browser in the current prototype. They are not synced with a server.</PrototypeNotice>
    <div className="helper-profile-grid">
      <section data-enter className="ath-card ath-card-pad helper-profile-identity">
        <div className="helper-profile-avatar-large">{profile.photo ? <img src={profile.photo} alt="" /> : initials(profile.fullName)}</div>
        <div><h2>{profile.fullName}</h2><p>{profile.bio || "Add a short introduction to your profile."}</p></div>
        <div className="helper-profile-location">{profile.city ? <><MapPin size={14} />{profile.city}</> : <span>City not added</span>}</div>
        <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => setEditing(true)}><Camera size={14} /> Update profile picture</button>
      </section>
      <section data-enter className="ath-card ath-card-pad">
        <div className="helper-panel-heading"><div><p className="ath-eyebrow">PERSONAL INFORMATION</p><h2>Contact details</h2></div><button type="button" className="helper-icon-link" aria-label="Edit contact details" onClick={() => setEditing(true)}><Pencil size={15} /></button></div>
        <div className="helper-contact-list"><div><Mail size={15} /><span><small>Email address</small><strong>{profile.email}</strong></span></div><div><Phone size={15} /><span><small>Phone number</small><strong>{profile.phone || "Not provided"}</strong></span></div><div><MapPin size={15} /><span><small>City</small><strong>{profile.city || "Not provided"}</strong></span></div></div>
      </section>
    </div>
    {profile.volunteerProfileStatus !== "not_started" && <section data-enter className="ath-card ath-card-pad helper-profile-volunteer">
      <div className="helper-panel-heading"><div><p className="ath-eyebrow">VOLUNTEER PROFILE</p><h2>Volunteer information</h2></div><Link to="/helper/volunteer-profile" className="helper-text-link">Manage profile <Pencil size={13} /></Link></div>
      <div className="helper-volunteer-profile-summary"><StatusPill status={profile.volunteerProfileStatus === "pending_review" ? "pending" : profile.volunteerProfileStatus === "changes_requested" ? "rejected" : profile.volunteerProfileStatus === "approved" ? "approved" : "draft"} label={profile.volunteerProfileStatus.replace("_", " ")} /><span>{profile.skills.length ? profile.skills.join(" · ") : "No skills provided"}</span><span>{profile.availability || "Availability not set"}</span></div>
      <p className="helper-modal-note">Volunteer profile approval and confirmation for individual volunteering sessions are handled separately.</p>
    </section>}
    <section data-enter className="ath-card ath-card-pad helper-security-card">
      <div className="helper-security-icon"><ShieldCheck size={18} /></div><div><p className="ath-eyebrow">ACCOUNT SECURITY</p><h2>Password & security</h2><p>Password changes are not connected to an account service in this build.</p></div><Link className="ath-btn ath-btn-quiet ath-btn-sm" to="/helper/settings"><LockKeyhole size={14} /> Security settings</Link>
    </section>
    {editing && <ProfileEditor onClose={() => setEditing(false)} />}
  </div>;
}
