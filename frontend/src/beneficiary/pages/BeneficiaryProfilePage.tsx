import { useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, LockKeyhole, MapPin, Save, ShieldCheck, UserRound } from "lucide-react";
import { StatusPill } from "../../admin/components/ui/primitives";
import { BeneficiaryNotice, BeneficiaryPageHeader } from "../components/BeneficiaryPageParts";
import { useBeneficiary } from "../BeneficiaryStore";

export default function BeneficiaryProfilePage() {
  const { profile, cities, updateProfile } = useBeneficiary();
  const [form, setForm] = useState({
    fullName: profile.fullName,
    phone: profile.phone,
    city: profile.city,
    address: profile.address,
    householdSize: String(profile.householdSize),
    situation: profile.situation,
  });
  const [error, setError] = useState("");
  const changed = useMemo(() => form.fullName !== profile.fullName
    || form.phone !== profile.phone
    || form.city !== profile.city
    || form.address !== profile.address
    || Number(form.householdSize) !== profile.householdSize
    || form.situation !== profile.situation, [form, profile]);

  const update = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const householdSize = Number(form.householdSize);
    if (form.fullName.trim().length < 3 || !form.city.trim()) {
      setError("Enter your full name and city.");
      return;
    }
    if (!Number.isInteger(householdSize) || householdSize < 1 || householdSize > 30) {
      setError("Household size must be a whole number between 1 and 30.");
      return;
    }
    if (form.phone && form.phone.replace(/\D/g, "").length < 8) {
      setError("Enter a valid phone number or leave the field blank.");
      return;
    }
    if (await updateProfile({
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      address: form.address.trim(),
      householdSize,
      situation: form.situation.trim(),
    })) {
      setError("");
    }
  };
  const verificationLabel = profile.verificationStatus === "approved" ? "Verified" : profile.verificationStatus === "changes_requested" ? "Information Needed" : "Pending review";
  const verificationPill = profile.verificationStatus === "approved" ? "verified" : profile.verificationStatus === "changes_requested" ? "need_info" : "pending";

  return <div className="beneficiary-page">
    <BeneficiaryPageHeader eyebrow="ACCOUNT" title="My Profile" description="Keep your contact and household information current so Athar can coordinate assistance with you." />
    <BeneficiaryNotice>Your verification is managed by the Athar team. Updating your contact details does not change your verification status or any aid request decision.</BeneficiaryNotice>
    <div className="beneficiary-profile-layout">
      <aside className="ath-card ath-card-pad beneficiary-profile-summary-card">
        <div className="beneficiary-profile-avatar overflow-hidden">{profile.photo ? <img src={profile.photo} alt="" className="h-full w-full object-cover" /> : <UserRound size={25} />}</div><h2>{profile.fullName}</h2><p>{profile.email}</p><StatusPill status={verificationPill} label={verificationLabel} />
        <div className="beneficiary-profile-summary-list"><span><MapPin size={14} />{profile.city || "City not provided"}</span><span><UserRound size={14} />Household of {profile.householdSize}</span><span><ShieldCheck size={14} />Member since {profile.joinedAt}</span></div>
        <div className="beneficiary-profile-privacy"><LockKeyhole size={14} /><p>Your contact, address, and household details are private to authorized Athar staff.</p></div>
      </aside>
      <form className="ath-card ath-card-pad beneficiary-profile-form" onSubmit={save}>
        <div className="beneficiary-panel-heading"><div><p className="ath-eyebrow">PERSONAL INFORMATION</p><h2>Contact and household</h2></div><span className="beneficiary-profile-edit-icon"><UserRound size={16} /></span></div>
        <div className="beneficiary-form-grid">
          <label className="beneficiary-field"><span>Full name <b>Required</b></span><input className="ath-input" value={form.fullName} onChange={(event) => update("fullName", event.target.value)} autoComplete="name" maxLength={100} /></label>
          <label className="beneficiary-field"><span>Email address <small>Contact support to change</small></span><input className="ath-input" value={profile.email} readOnly aria-readonly="true" /></label>
          <label className="beneficiary-field"><span>Phone number <small>Optional</small></span><input className="ath-input" type="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} autoComplete="tel" placeholder="+212 ..." /></label>
          <label className="beneficiary-field"><span>City <b>Required</b></span><select className="ath-input" value={form.city} onChange={(event) => update("city", event.target.value)} autoComplete="address-level2"><option value="">Choose your city</option>{form.city && !cities.some((city) => city.name === form.city) && <option value={form.city}>{form.city}</option>}{cities.map((city) => <option key={city.id} value={city.name}>{city.name}</option>)}</select></label>
          <label className="beneficiary-field beneficiary-field-wide"><span>Full address <small>Optional · visible only to authorized staff</small></span><input className="ath-input" value={form.address} onChange={(event) => update("address", event.target.value)} autoComplete="street-address" maxLength={200} placeholder="Street, neighborhood, and city" /></label>
          <label className="beneficiary-field"><span>Household size <b>Required</b></span><input className="ath-input" type="number" min="1" max="30" step="1" value={form.householdSize} onChange={(event) => update("householdSize", event.target.value)} /><small>Include all people in your household.</small></label>
          <label className="beneficiary-field beneficiary-field-wide"><span>Brief household situation <small>Optional · private</small></span><textarea className="ath-input" rows={4} maxLength={1000} value={form.situation} onChange={(event) => update("situation", event.target.value)} placeholder="Share relevant context to help the Athar team understand your circumstances." /></label>
        </div>
        {error && <p className="beneficiary-form-error" role="alert">{error}</p>}
        <div className="beneficiary-profile-form-footer"><p>{changed ? "You have unsaved changes." : "Your profile is up to date."}</p><button className="ath-btn ath-btn-primary" type="submit" disabled={!changed}><Save size={14} /> Save changes</button></div>
        <div className="beneficiary-profile-save-note"><CheckCircle2 size={13} /><span>Your profile changes are saved to your Athar account.</span></div>
      </form>
    </div>
  </div>;
}
