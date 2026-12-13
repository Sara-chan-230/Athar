import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, Clock3, HeartHandshake,
  LockKeyhole, Trash2, Upload, UserRound,
} from "lucide-react";
import { ProgressBar, StatusPill } from "../../admin/components/ui/primitives";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useHelper } from "../HelperStore";
import { HelperPageHeader } from "../components/HelperPageParts";
import {
  calculateAge,
  getVolunteerProfileProgress,
  VOLUNTEER_BLOOD_TYPES,
  VOLUNTEER_CATEGORIES,
  VOLUNTEER_LANGUAGES,
  VOLUNTEER_PROFILE_STEPS,
  VOLUNTEER_SKILLS,
  VOLUNTEER_TIME_SLOTS,
  type VolunteerCertificateFile,
  type VolunteerProfileForm,
  type VolunteerProfileStatus,
} from "../volunteerProfile";

const MAX_FILE_SIZE = 512 * 1024;
const MAX_CERTIFICATES = 3;

function readAsDataUrl(file: File): Promise<VolunteerCertificateFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error(`Could not read ${file.name}.`));
        return;
      }
      resolve({ name: file.name, type: file.type, size: file.size, dataUrl: reader.result });
    };
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

function toggleChoice(values: string[], choice: string): string[] {
  return values.includes(choice) ? values.filter((value) => value !== choice) : [...values, choice];
}

function ChoiceGroup({
  options,
  values,
  onChange,
  label,
}: {
  options: string[];
  values: string[];
  onChange: (values: string[]) => void;
  label: string;
}) {
  return <div className="helper-choice-group" role="group" aria-label={label}>
    {options.map((option) => {
      const selected = values.includes(option);
      return <button key={option} type="button" className={`helper-choice-chip${selected ? " is-selected" : ""}`} aria-pressed={selected} onClick={() => onChange(toggleChoice(values, option))}>{selected && <Check size={12} />}{option}</button>;
    })}
  </div>;
}

function Field({
  label,
  required = false,
  help,
  children,
}: {
  label: string;
  required?: boolean;
  help?: string;
  children: ReactNode;
}) {
  return <label className="helper-form-field">
    <span>{label}{required && <b className="helper-required-mark">Required</b>}</span>
    {children}
    {help && <small>{help}</small>}
  </label>;
}

function statusPresentation(status: VolunteerProfileStatus) {
  const label: Record<VolunteerProfileStatus, string> = {
    not_started: "Not Started",
    in_progress: "In Progress",
    pending_review: "Pending Admin Review",
    approved: "Approved",
    changes_requested: "Changes Requested",
  };
  const tone = status === "approved" ? "approved"
    : status === "pending_review" ? "pending"
      : status === "changes_requested" ? "rejected"
        : "ghost";
  return { label: label[status], tone };
}

function maxDateForAdult(): string {
  const date = new Date();
  date.setFullYear(date.getFullYear() - 18);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function VolunteerProfilePage() {
  const navigate = useNavigate();
  const { profile, cities, volunteerProgress, saveVolunteerDraft, submitVolunteerProfile, notify } = useHelper();
  const [values, setValues] = useState<VolunteerProfileForm>(profile.volunteerForm);
  const [step, setStep] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [savedLabel, setSavedLabel] = useState("");
  const [formError, setFormError] = useState("");
  const [fileError, setFileError] = useState("");
  const [saving, setSaving] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  const latestValues = useRef(values);
  const progress = useMemo(() => getVolunteerProfileProgress(values), [values]);
  const age = calculateAge(values.dateOfBirth);
  const status = statusPresentation(profile.volunteerProfileStatus);

  useEffect(() => {
    if (!dirty) return;
    const snapshot = values;
    const timeout = window.setTimeout(() => {
      void saveVolunteerDraft(snapshot, true).then((saved) => {
        if (saved && latestValues.current === snapshot) {
          setDirty(false);
          setSavedLabel("Saved to Athar");
        }
      });
    }, 850);
    return () => window.clearTimeout(timeout);
  }, [dirty, saveVolunteerDraft, values]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const context = gsap.context(() => {
      gsap.fromTo(section, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.28, ease: "power2.out" });
    }, section);
    return () => context.revert();
  }, [step]);

  const update = <K extends keyof VolunteerProfileForm>(key: K, value: VolunteerProfileForm[K]) => {
    setValues((current) => {
      const next = { ...current, [key]: value };
      latestValues.current = next;
      return next;
    });
    setDirty(true);
    setSavedLabel("");
    setConfirmed(false);
    setFormError("");
  };

  const saveProgress = async () => {
    setSaving(true);
    if (await saveVolunteerDraft(values)) {
      setDirty(false);
      setSavedLabel("Saved to Athar");
    }
    setSaving(false);
  };

  const changeStep = async (nextStep: number) => {
    if (dirty && await saveVolunteerDraft(values, true)) {
      setDirty(false);
      setSavedLabel("Saved to Athar");
    }
    setStep(Math.max(0, Math.min(VOLUNTEER_PROFILE_STEPS.length - 1, nextStep)));
  };

  const choosePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFileError("Choose an image file.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFileError("Choose an image smaller than 512 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        update("profilePhoto", reader.result);
        setFileError("");
      }
    };
    reader.onerror = () => notify("error", "Could not read profile photo", "Choose another image and try again.");
    reader.readAsDataURL(file);
  };

  const addCertificates = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    if (values.certifications.length + files.length > MAX_CERTIFICATES) {
      setFileError(`You can add up to ${MAX_CERTIFICATES} certificates.`);
      return;
    }
    const invalid = files.find((file) => !(file.type === "application/pdf" || file.type.startsWith("image/")) || file.size > MAX_FILE_SIZE);
    if (invalid) {
      setFileError("Certificates must be PDF or image files under 512 KB each.");
      return;
    }
    try {
      const uploaded = await Promise.all(files.map(readAsDataUrl));
      update("certifications", [...values.certifications, ...uploaded]);
      setFileError("");
    } catch (error) {
      notify("error", "Could not read certificate", error instanceof Error ? error.message : "Choose another file and try again.");
    }
  };

  const submit = async () => {
    if (!progress.isComplete) {
      setFormError(`Complete the required fields: ${progress.missingFields.slice(0, 4).join(", ")}.`);
      return;
    }
    if (!confirmed) {
      setFormError("Confirm that your information is accurate before submitting.");
      return;
    }
    setSaving(true);
    if (await submitVolunteerProfile(values, confirmed)) {
      setDirty(false);
      setSavedLabel("");
      navigate("/helper/volunteering");
    }
    setSaving(false);
  };

  const renderPersonalInformation = () => <section className="ath-card ath-card-pad helper-profile-form-card">
    <SectionTitle icon={<UserRound size={17} />} eyebrow="SECTION A" title="Personal information" description="Your identity details help the team confirm eligibility and coordinate local activities." />
    <div className="helper-form-grid">
      <Field label="Full name"><input className="ath-input" value={profile.fullName} readOnly aria-readonly="true" /></Field>
      <Field label="Date of birth" required help={age === null ? "You must be at least 18 to submit a volunteer profile." : `Age ${age} · Only used to confirm eligibility.`}><input className="ath-input" type="date" max={maxDateForAdult()} value={values.dateOfBirth} onChange={(event) => update("dateOfBirth", event.target.value)} /></Field>
      <Field label="Gender" help="Optional. Used only if a specific activity has a relevant requirement."><select className="ath-input" value={values.gender} onChange={(event) => update("gender", event.target.value)}><option value="">Prefer not to say</option><option>Woman</option><option>Man</option></select></Field>
      <Field label="City in Morocco" required help="Enter any Moroccan city. Suggestions include cities already in Athar."><input className="ath-input" list="helper-moroccan-cities" autoComplete="address-level2" value={values.city} onChange={(event) => update("city", event.target.value)} placeholder="Start typing a city" /></Field>
      <datalist id="helper-moroccan-cities">{cities.map((city) => <option key={city.id} value={city.name} />)}</datalist>
      <Field label="Full address" help="Optional. Your address is visible only to authorized staff."><input className="ath-input" autoComplete="street-address" value={values.address} onChange={(event) => update("address", event.target.value)} placeholder="Street, district, city" /></Field>
      <div className="helper-form-field"><span>Profile photo <small>Optional · Image up to 512 KB</small></span><div className="helper-volunteer-photo-picker">{values.profilePhoto ? <img src={values.profilePhoto} alt="Volunteer profile preview" /> : <span><UserRound size={20} /></span>}<label className="ath-btn ath-btn-quiet ath-btn-sm"><Upload size={13} /> Choose photo<input type="file" accept="image/*" onChange={choosePhoto} aria-label="Upload volunteer profile photo" /></label></div></div>
    </div>
    {fileError && <p className="helper-form-error" role="alert">{fileError}</p>}
  </section>;

  const renderHealthInformation = () => <section className="ath-card ath-card-pad helper-profile-form-card">
    <SectionTitle icon={<LockKeyhole size={17} />} eyebrow="SECTION B" title="Health & emergency information" description="Health details are optional unless an activity requires them. This information is private and intended only for authorized Athar administrators responsible for volunteer safety." />
    <div className="helper-profile-privacy-note"><LockKeyhole size={14} /><span>These details are not displayed publicly and are stored with your volunteer profile for authorized Athar staff.</span></div>
    <div className="helper-form-grid">
      <Field label="Blood type" help="Optional"><select className="ath-input" value={values.bloodType} onChange={(event) => update("bloodType", event.target.value)}><option value="">Not provided</option>{VOLUNTEER_BLOOD_TYPES.map((bloodType) => <option key={bloodType}>{bloodType}</option>)}</select></Field>
      <Field label="Emergency contact full name" required><input className="ath-input" autoComplete="name" value={values.emergencyContactName} onChange={(event) => update("emergencyContactName", event.target.value)} placeholder="Contact name" /></Field>
      <Field label="Emergency contact phone" required help="Enter 7 to 15 digits, including your country code where applicable."><input className="ath-input" type="tel" autoComplete="tel" value={values.emergencyContactPhone} onChange={(event) => update("emergencyContactPhone", event.target.value)} placeholder="+212 ..." /></Field>
      <Field label="Relationship" required><input className="ath-input" value={values.emergencyContactRelationship} onChange={(event) => update("emergencyContactRelationship", event.target.value)} placeholder="Parent, spouse, friend..." /></Field>
      <Field label="Relevant medical conditions" help="Optional"><textarea className="ath-input" rows={3} value={values.medicalConditions} onChange={(event) => update("medicalConditions", event.target.value)} placeholder="Share only what may affect safe participation." /></Field>
      <Field label="Allergies" help="Optional"><textarea className="ath-input" rows={3} value={values.allergies} onChange={(event) => update("allergies", event.target.value)} placeholder="Optional" /></Field>
      <Field label="Physical limitations or accessibility requirements" help="Optional"><textarea className="ath-input" rows={3} value={values.accessibilityNeeds} onChange={(event) => update("accessibilityNeeds", event.target.value)} placeholder="Let us know how to make activities accessible." /></Field>
    </div>
  </section>;

  const renderSkillsAndExperience = () => <section className="ath-card ath-card-pad helper-profile-form-card">
    <SectionTitle icon={<HeartHandshake size={17} />} eyebrow="SECTION C" title="Skills & experience" description="Select the skills you can contribute. You can update these later." />
    <div className="helper-profile-form-stack">
      <div className="helper-form-field"><span>Skills <b className="helper-required-mark">Choose at least one</b></span><ChoiceGroup options={VOLUNTEER_SKILLS} values={values.skills} onChange={(skills) => update("skills", skills)} label="Volunteer skills" />{values.skills.includes("Other") && <input className="ath-input" value={values.otherSkills} onChange={(event) => update("otherSkills", event.target.value)} placeholder="Describe another skill" />}</div>
      <fieldset className="helper-form-field helper-radio-field"><legend>Previous volunteering experience <b className="helper-required-mark">Required</b></legend><div className="helper-radio-options"><label><input type="radio" name="volunteer-experience" checked={values.hasVolunteerExperience === "yes"} onChange={() => update("hasVolunteerExperience", "yes")} /> Yes</label><label><input type="radio" name="volunteer-experience" checked={values.hasVolunteerExperience === "no"} onChange={() => update("hasVolunteerExperience", "no")} /> No</label></div></fieldset>
      {values.hasVolunteerExperience === "yes" && <Field label="Experience description" help="Optional"><textarea className="ath-input" rows={3} maxLength={700} value={values.experienceDescription} onChange={(event) => update("experienceDescription", event.target.value)} placeholder="Tell us about relevant experience." /></Field>}
      <div className="helper-form-field"><span>Languages spoken <b className="helper-required-mark">Choose at least one</b></span><ChoiceGroup options={VOLUNTEER_LANGUAGES} values={values.languages} onChange={(languages) => update("languages", languages)} label="Languages spoken" />{values.languages.includes("Other") && <input className="ath-input" value={values.otherLanguages} onChange={(event) => update("otherLanguages", event.target.value)} placeholder="Add another language" />}</div>
      <div className="helper-form-field"><span>Certifications <small>Optional · Up to {MAX_CERTIFICATES} PDF or image files, 512 KB each</small></span><label className="ath-btn ath-btn-quiet ath-btn-sm helper-file-picker"><Upload size={13} /> Add certificates<input type="file" accept="application/pdf,image/*" multiple onChange={addCertificates} aria-label="Upload volunteer certificates" /></label>
        {values.certifications.length > 0 && <ul className="helper-certificate-list">{values.certifications.map((certificate, index) => <li key={`${certificate.name}-${index}`}>{certificate.type.startsWith("image/") && certificate.dataUrl ? <img src={certificate.dataUrl} alt={`Preview of ${certificate.name}`} /> : <span className="helper-certificate-file-icon"><Upload size={14} /></span>}<span>{certificate.dataUrl ? <a href={certificate.dataUrl} target="_blank" rel="noreferrer">{certificate.name}</a> : certificate.name}<small>{Math.ceil(certificate.size / 1024)} KB</small></span><button type="button" aria-label={`Remove ${certificate.name}`} onClick={() => update("certifications", values.certifications.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={14} /></button></li>)}</ul>}
      </div>
    </div>
    {fileError && <p className="helper-form-error" role="alert">{fileError}</p>}
  </section>;

  const renderPreferences = () => <section className="ath-card ath-card-pad helper-profile-form-card">
    <SectionTitle icon={<Clock3 size={17} />} eyebrow="SECTION D" title="Volunteering preferences" description="Your preferences help us recommend activities that fit your schedule and location." />
    <div className="helper-profile-form-stack">
      <div className="helper-form-field"><span>Preferred volunteering categories <b className="helper-required-mark">Choose at least one</b></span><ChoiceGroup options={VOLUNTEER_CATEGORIES} values={values.preferredCategories} onChange={(preferredCategories) => update("preferredCategories", preferredCategories)} label="Preferred volunteering categories" />{values.preferredCategories.includes("Other") && <input className="ath-input" value={values.otherCategory} onChange={(event) => update("otherCategory", event.target.value)} placeholder="Add another category" />}</div>
      <fieldset className="helper-form-field helper-radio-field"><legend>Availability <b className="helper-required-mark">Required</b></legend><div className="helper-radio-options"><label><input type="radio" name="availability" checked={values.availability === "weekdays"} onChange={() => update("availability", "weekdays")} /> Weekdays</label><label><input type="radio" name="availability" checked={values.availability === "weekends"} onChange={() => update("availability", "weekends")} /> Weekends</label><label><input type="radio" name="availability" checked={values.availability === "both"} onChange={() => update("availability", "both")} /> Both</label></div></fieldset>
      <div className="helper-form-field"><span>Preferred time slots <b className="helper-required-mark">Choose at least one</b></span><ChoiceGroup options={VOLUNTEER_TIME_SLOTS} values={values.preferredTimeSlots} onChange={(preferredTimeSlots) => update("preferredTimeSlots", preferredTimeSlots)} label="Preferred time slots" /></div>
      <Field label="Preferred volunteering locations" help="Optional · Add cities or nearby areas separated by commas"><input className="ath-input" value={values.preferredLocations} onChange={(event) => update("preferredLocations", event.target.value)} placeholder="Marrakech, Al Haouz..." /></Field>
      <Field label="Maximum travel distance (km)" help="Optional"><input className="ath-input" type="number" min="0" max="500" value={values.maxTravelDistanceKm} onChange={(event) => update("maxTravelDistanceKm", event.target.value)} placeholder="e.g. 25" /></Field>
      <fieldset className="helper-form-field helper-radio-field"><legend>Transportation available <small>Optional</small></legend><div className="helper-radio-options"><label><input type="radio" name="transportation" checked={values.hasTransportation === "yes"} onChange={() => update("hasTransportation", "yes")} /> Yes</label><label><input type="radio" name="transportation" checked={values.hasTransportation === "no"} onChange={() => update("hasTransportation", "no")} /> No</label></div></fieldset>
    </div>
  </section>;

  const renderReview = () => <section className="ath-card ath-card-pad helper-profile-form-card">
    <SectionTitle icon={<CheckCircle2 size={17} />} eyebrow="SECTION E" title="Review & confirmation" description="Check your information before sending your profile to the Athar team." />
    <div className="helper-review-sections">
      {[
        { title: "Personal information", step: 0, details: [`Full name: ${profile.fullName}`, `Date of birth: ${values.dateOfBirth || "Not provided"}`, `Gender: ${values.gender || "Not provided"}`, `City: ${values.city || "Not provided"}`, `Address: ${values.address || "Not provided"}`, `Profile photo: ${values.profilePhoto ? "Added" : "Not provided"}`] },
        { title: "Health & emergency", step: 1, details: [`Emergency contact: ${values.emergencyContactName || "Not provided"}`, `Phone: ${values.emergencyContactPhone || "Not provided"}`, `Relationship: ${values.emergencyContactRelationship || "Not provided"}`, `Blood type: ${values.bloodType || "Not provided"}`, `Medical conditions: ${values.medicalConditions || "Not provided"}`, `Allergies: ${values.allergies || "Not provided"}`, `Accessibility: ${values.accessibilityNeeds || "Not provided"}`] },
        { title: "Skills & experience", step: 2, details: [`Skills: ${[...values.skills.filter((skill) => skill !== "Other"), values.otherSkills].filter(Boolean).join(", ") || "Not provided"}`, `Previous volunteering: ${values.hasVolunteerExperience || "Not selected"}`, `Experience details: ${values.experienceDescription || "Not provided"}`, `Languages: ${[...values.languages.filter((language) => language !== "Other"), values.otherLanguages].filter(Boolean).join(", ") || "Not provided"}`, `Certificates: ${values.certifications.map((certificate) => certificate.name).join(", ") || "None"}`] },
        { title: "Volunteering preferences", step: 3, details: [`Categories: ${[...values.preferredCategories.filter((category) => category !== "Other"), values.otherCategory].filter(Boolean).join(", ") || "Not provided"}`, `Availability: ${values.availability || "Not selected"}`, `Time slots: ${values.preferredTimeSlots.join(", ") || "Not selected"}`, `Locations: ${values.preferredLocations || "Not provided"}`, `Maximum travel distance: ${values.maxTravelDistanceKm ? `${values.maxTravelDistanceKm} km` : "Not provided"}`, `Transportation: ${values.hasTransportation || "Not provided"}`] },
      ].map((section) => <article className="helper-review-section" key={section.title}><div><h3>{section.title}</h3><button type="button" className="helper-text-link" onClick={() => changeStep(section.step)}>Edit section</button></div><ul>{section.details.map((detail) => <li key={detail}>{detail}</li>)}</ul></article>)}
    </div>
    {progress.missingFields.length > 0 && <div className="helper-missing-fields" role="status"><strong>Required information still missing</strong><ul>{progress.missingFields.map((field) => <li key={field}>{field}</li>)}</ul></div>}
    <label className="helper-confirmation-check"><input type="checkbox" checked={confirmed} onChange={(event) => { setConfirmed(event.target.checked); setFormError(""); }} /><span>I confirm that the information provided is accurate and complete.</span></label>
    {formError && <p className="helper-form-error" role="alert">{formError}</p>}
    <div className="helper-profile-submit-row"><p>Submitting sends your volunteer profile for admin review. It does not approve any individual session request.</p><button type="button" className="ath-btn ath-btn-primary" disabled={!progress.isComplete || !confirmed || saving} aria-label={saving ? "Submitting volunteer profile for review" : undefined} onClick={submit}>{saving ? <LoadingSpinner label="Submitting volunteer profile for review" size="sm" /> : <>Submit Volunteer Profile for Review <ArrowRight size={14} /></>}</button></div>
  </section>;

  const stepContent = [
    renderPersonalInformation,
    renderHealthInformation,
    renderSkillsAndExperience,
    renderPreferences,
    renderReview,
  ][step]();

  return <div className="helper-page helper-volunteer-profile-page">
    <HelperPageHeader eyebrow="MY CONTRIBUTIONS" title="Volunteer Profile" description="Complete your profile so Athar can review your eligibility and match you with volunteering opportunities." actions={<button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => { void saveProgress(); }} disabled={saving} aria-label={saving ? "Saving volunteer profile progress" : undefined}>{saving ? <LoadingSpinner label="Saving volunteer profile progress" size="sm" /> : "Save progress"}</button>} />
    <section className="ath-card ath-card-pad helper-profile-progress-card">
      <div className="helper-profile-progress-heading"><div><p className="ath-eyebrow">PROFILE COMPLETION</p><h2>{status.label}</h2><p>{volunteerProgress.completedSections} of {volunteerProgress.totalSections} required sections complete</p></div><StatusPill status={status.tone} label={status.label} /></div>
      <ProgressBar value={volunteerProgress.percentage} height={8} />
      <div className="helper-profile-progress-foot"><span>{volunteerProgress.completedFields} / {volunteerProgress.totalFields} required fields</span><span aria-live="polite">{dirty || saving ? <LoadingSpinner label="Saving volunteer profile progress" size="sm" /> : savedLabel || "Progress syncs automatically"}</span></div>
    </section>
    {profile.volunteerReviewNote && <div className="helper-profile-feedback" role="note"><strong>Administrator feedback</strong><p>{profile.volunteerReviewNote}</p></div>}
    <nav className="helper-profile-stepper" aria-label="Volunteer profile sections">
      {VOLUNTEER_PROFILE_STEPS.map((title, index) => <button key={title} type="button" className={index === step ? "is-current" : index < 4 && progress.sections[index]?.missing.length === 0 ? "is-complete" : ""} aria-label={title} aria-current={index === step ? "step" : undefined} onClick={() => { void changeStep(index); }}><span>{index < 4 && progress.sections[index]?.missing.length === 0 ? <Check size={13} /> : index + 1}</span><small>{title}</small></button>)}
    </nav>
    <div ref={sectionRef} className="helper-profile-step-content">{stepContent}</div>
    <div className="helper-profile-step-controls">
      <button type="button" className="ath-btn ath-btn-quiet" onClick={() => { void changeStep(step - 1); }} disabled={step === 0 || saving}><ArrowLeft size={14} /> Back</button>
      <div>{step > 0 && <span className="helper-profile-step-count">Step {step + 1} of {VOLUNTEER_PROFILE_STEPS.length}</span>}</div>
      {step < VOLUNTEER_PROFILE_STEPS.length - 1
        ? <button type="button" className="ath-btn ath-btn-primary" onClick={() => { void changeStep(step + 1); }} disabled={saving}>Continue <ArrowRight size={14} /></button>
        : <button type="button" className="ath-btn ath-btn-quiet" onClick={() => { void saveProgress(); }} disabled={saving}>Save draft <CheckCircle2 size={14} /></button>}
    </div>
  </div>;
}

function SectionTitle({ icon, eyebrow, title, description }: { icon: ReactNode; eyebrow: string; title: string; description: string }) {
  return <div className="helper-profile-section-title"><span>{icon}</span><div><p className="ath-eyebrow">{eyebrow}</p><h2>{title}</h2><p>{description}</p></div></div>;
}
