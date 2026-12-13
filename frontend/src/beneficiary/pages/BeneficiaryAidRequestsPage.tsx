import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, CheckCircle2, Download, Eye, FileText,
  Info, Plus, Search, ShieldCheck, Upload, X,
} from "lucide-react";
import Drawer from "../../admin/components/ui/Drawer";
import { EmptyState, StatusPill } from "../../admin/components/ui/primitives";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import type { AidDocument, AidRequest } from "../../admin/types";
import { useBeneficiary } from "../BeneficiaryStore";
import {
  AID_CATEGORIES, BENEFICIARY_ASSISTANCE_OPTIONS,
} from "../data/beneficiaryMockData";
import {
  BeneficiaryNotice, BeneficiaryPageHeader, formatBeneficiaryDate,
  formatBeneficiaryDateTime, formatBeneficiaryMoney, RequestStatus,
} from "../components/BeneficiaryPageParts";

const FILTERS: Array<{ key: "all" | AidRequest["status"]; label: string }> = [
  { key: "all", label: "All requests" },
  { key: "pending", label: "Submitted" },
  { key: "in_review", label: "Under Review" },
  { key: "need_info", label: "Information Needed" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "fulfilled", label: "Completed" },
];

const emptyForm = {
  category: "" as AidRequest["category"] | "",
  title: "",
  description: "",
  whyNeeded: "",
  assistanceType: "",
  requestedQuantity: "",
  amount: "",
  documents: [] as AidDocument[],
};

function isAllowedSupportFile(file: File) {
  return file.type === "application/pdf" || file.type.startsWith("image/")
    || /\.pdf$/i.test(file.name) || /\.(png|jpe?g|gif|webp)$/i.test(file.name);
}

function readAidDocument(file: File, category: AidRequest["category"]): Promise<AidDocument> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error(`Could not read ${file.name}.`));
        return;
      }
      const isImage = file.type.startsWith("image/") || /\.(png|jpe?g|gif|webp)$/i.test(file.name);
      resolve({
        id: `upload-${Date.now()}-${crypto.randomUUID()}`,
        name: file.name,
        docType: isImage ? "Evidence Photo" : category === "Medical" ? "Medical" : "Certificate",
        format: isImage ? "image" : "pdf",
        uploadedAt: new Date().toISOString(),
        size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        verified: false,
        previewUrl: reader.result,
        notes: "",
      });
    };
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

function RequestDetail({ request, onClose }: { request: AidRequest; onClose: () => void }) {
  const { respondToRequest, notify } = useBeneficiary();
  const [preview, setPreview] = useState<AidDocument | null>(null);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [followUpNote, setFollowUpNote] = useState("");
  const [followUpDocuments, setFollowUpDocuments] = useState<AidDocument[]>([]);
  const [followUpError, setFollowUpError] = useState("");
  const [followUpSaved, setFollowUpSaved] = useState(false);
  const [uploadingFollowUp, setUploadingFollowUp] = useState(false);
  const [savingFollowUp, setSavingFollowUp] = useState(false);
  const download = (document: AidDocument) => {
    if (!document.previewUrl) {
      notify("info", "Sample document only", "The original sample file is not included in this local preview.");
      return;
    }
    const anchor = window.document.createElement("a");
    anchor.href = document.previewUrl;
    anchor.download = document.name;
    anchor.click();
  };
  const addFollowUpFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    if (files.some((file) => !isAllowedSupportFile(file))) {
      setFollowUpError("Choose PDF or image files only.");
      return;
    }
    if (files.some((file) => file.size > 1024 * 1024)) {
      setFollowUpError("Each file must be 1 MB or smaller.");
      return;
    }
    if (followUpDocuments.length + files.length > 3) {
      setFollowUpError("You can attach up to three files.");
      return;
    }
    setUploadingFollowUp(true);
    try {
      const documents = await Promise.all(files.map((file) => readAidDocument(file, request.category)));
      setFollowUpDocuments((current) => [...current, ...documents]);
      setFollowUpError("");
    } catch (reason) {
      notify("error", "File upload failed", reason instanceof Error ? reason.message : "Choose another file.");
    } finally {
      setUploadingFollowUp(false);
    }
  };
  const submitFollowUp = async () => {
    if (!followUpNote.trim() && followUpDocuments.length === 0) {
      setFollowUpError("Add a short response or attach at least one document.");
      return;
    }
    setSavingFollowUp(true);
    try {
      if (await respondToRequest(request.id, followUpNote, followUpDocuments)) {
        setFollowUpSaved(true);
        setFollowUpOpen(false);
        setFollowUpNote("");
        setFollowUpDocuments([]);
        setFollowUpError("");
      }
    } finally {
      setSavingFollowUp(false);
    }
  };
  return <Drawer open onClose={onClose} labelledBy="beneficiary-request-title" className="athar-admin beneficiary-admin">
    <div className="beneficiary-drawer-heading beneficiary-detail-hero">
      <p className="ath-eyebrow">AID REQUEST DETAILS</p>
      <h2 id="beneficiary-request-title">{request.title}</h2>
      <div className="beneficiary-drawer-meta"><code>{request.reference}</code><RequestStatus status={request.status} /></div>
    </div>
    {request.status === "need_info" && request.additionalInfo && <div className="beneficiary-detail-alert"><Info size={15} /><span><strong>Action requested</strong><small>{request.additionalInfo}</small></span></div>}
    {request.status === "rejected" && request.decisionHistory.at(-1)?.note && <div className="beneficiary-detail-alert is-rejected"><Info size={15} /><span><strong>Review decision</strong><small>{request.decisionHistory.at(-1)?.note}</small></span></div>}
    {request.status === "need_info" && <section className="beneficiary-followup-section">
      {followUpSaved && <div className="beneficiary-detail-alert"><CheckCircle2 size={14} /><span><strong>Your response was submitted</strong><small>The request remains Information Needed until Athar reviews your update.</small></span></div>}
      {!followUpOpen && <button type="button" className="ath-btn ath-btn-primary ath-btn-sm" onClick={() => setFollowUpOpen(true)}><Upload size={13} /> Provide requested information</button>}
      {followUpOpen && <div className="beneficiary-followup-form"><h3>Respond to the review team</h3><p>Your update is private and will be added to the request history. Its status will not change until the review team responds.</p><label className="beneficiary-field"><span>Response <small>Optional if you attach a document</small></span><textarea className="ath-input" rows={3} maxLength={700} value={followUpNote} onChange={(event) => setFollowUpNote(event.target.value)} placeholder="Add a note about the information you are providing." /></label><label className="beneficiary-upload-inline" aria-busy={uploadingFollowUp}><Upload size={14} /><span>{uploadingFollowUp ? <LoadingSpinner label="Reading supporting files" size="sm" /> : "Attach PDF or image files · 1 MB each · max 3"}</span><input type="file" accept=".pdf,image/*" multiple disabled={uploadingFollowUp || savingFollowUp} onChange={addFollowUpFiles} /></label>{followUpDocuments.map((document) => <div className="beneficiary-followup-file" key={document.id}><FileText size={13} /><span>{document.name} · {document.size}</span><button type="button" disabled={savingFollowUp} onClick={() => setFollowUpDocuments((current) => current.filter((item) => item.id !== document.id))} aria-label={`Remove ${document.name}`}><X size={13} /></button></div>)}{followUpError && <p className="beneficiary-form-error" role="alert">{followUpError}</p>}<div className="beneficiary-followup-actions"><button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" disabled={savingFollowUp} onClick={() => { setFollowUpOpen(false); setFollowUpError(""); }}>Cancel</button><button type="button" className="ath-btn ath-btn-primary ath-btn-sm" disabled={uploadingFollowUp || savingFollowUp} aria-label={savingFollowUp ? "Submitting information update" : undefined} onClick={() => { void submitFollowUp(); }}>{savingFollowUp ? <LoadingSpinner label="Submitting information update" size="sm" /> : <>Submit update <ArrowRight size={13} /></>}</button></div></div>}
    </section>}
    <section className="beneficiary-detail-section"><h3>Request overview</h3><dl className="beneficiary-detail-grid">
      <div><dt>Category</dt><dd>{request.category}</dd></div><div><dt>Assistance</dt><dd>{request.assistanceType}</dd></div>
      <div><dt>Requested</dt><dd>{request.requestedQuantity}</dd></div><div><dt>Estimated value</dt><dd>{formatBeneficiaryMoney(request.amount)}</dd></div>
      <div><dt>Household</dt><dd>{request.household} people</dd></div><div><dt>Submitted</dt><dd>{formatBeneficiaryDateTime(request.submittedAt)}</dd></div>
    </dl><div className="beneficiary-detail-narrative"><h4>Your situation</h4><p>{request.situation}</p><h4>Why assistance is needed</h4><p>{request.whyNeeded}</p></div></section>
    <section className="beneficiary-detail-section"><h3>Supporting documents</h3>{request.documents.length ? <><ul className="beneficiary-document-list">{request.documents.map((document) => <li key={document.id}><span className="beneficiary-document-icon">{document.format === "image" ? document.previewUrl ? <img src={document.previewUrl} alt="" /> : <Eye size={14} /> : <FileText size={14} />}</span><span className="beneficiary-document-copy"><strong>{document.name}</strong><small>{document.docType} · {document.format.toUpperCase()} · {document.size}</small></span>{document.format === "image" && document.previewUrl && <button type="button" className="beneficiary-document-action" onClick={() => setPreview(document)} aria-label={`Preview ${document.name}`}><Eye size={14} /></button>}{document.previewUrl ? <button type="button" className="beneficiary-document-action" onClick={() => download(document)} aria-label={`Download ${document.name}`}><Download size={14} /></button> : null}</li>)}</ul>{request.documents.some((document) => !document.previewUrl) && <p className="beneficiary-sample-file-note">Some document entries are sample metadata only; the original sample file is not included.</p>}</> : <p className="beneficiary-empty-copy">No supporting documents were attached.</p>}</section>
    <section className="beneficiary-detail-section"><h3>Status history</h3><div className="beneficiary-timeline">{request.decisionHistory.map((entry) => <article key={entry.id}><span className="beneficiary-timeline-dot" /><div><time>{formatBeneficiaryDateTime(entry.at)}</time><strong>{entry.decision}</strong>{entry.note && <p>{entry.note}</p>}</div></article>)}</div></section>
    <p className="beneficiary-detail-privacy"><ShieldCheck size={13} /> Private information is visible only to you and authorized Athar staff.</p>
    <div className="ath-drawer-actions"><button type="button" className="ath-btn ath-btn-quiet" onClick={onClose}>Close</button></div>
    {preview && <div className="beneficiary-preview-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreview(null); }}><div className="beneficiary-image-preview" role="dialog" aria-modal="true" aria-label="Document image preview"><button type="button" onClick={() => setPreview(null)} aria-label="Close preview"><X size={16} /></button><img src={preview.previewUrl} alt={preview.name} /><p>{preview.name}</p></div></div>}
  </Drawer>;
}

function RequestForm({ onClose }: { onClose: () => void }) {
  const { profile, submitRequest, notify } = useBeneficiary();
  const draftKey = `athar.beneficiary.request-draft.${profile.email.toLowerCase()}`;
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [submittedReference, setSubmittedReference] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draftError, setDraftError] = useState("");
  const categoryOptions = form.category ? BENEFICIARY_ASSISTANCE_OPTIONS[form.category] : [];

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (raw) {
        const draft = JSON.parse(raw) as Partial<typeof emptyForm>;
        if (draft && typeof draft === "object") {
          setForm({
            ...emptyForm,
            ...draft,
            category: AID_CATEGORIES.includes(draft.category as (typeof AID_CATEGORIES)[number]) ? draft.category as AidRequest["category"] : "",
            documents: Array.isArray(draft.documents) ? draft.documents.slice(0, 3) : [],
          });
        }
      }
    } catch {
      setDraftError("A saved request draft could not be read. You can continue with a new draft.");
      notify("error", "Draft could not be loaded", "The saved draft is unavailable or malformed.");
    } finally {
      setDraftLoaded(true);
    }
  }, [draftKey, notify]);

  useEffect(() => {
    if (!draftLoaded || submittedReference) return;
    try {
      window.localStorage.setItem(draftKey, JSON.stringify(form));
      setDraftError("");
    } catch {
      setDraftError("Your browser could not save this draft. Remove large attachments or use Save Draft to retry.");
    }
  }, [draftKey, draftLoaded, form, submittedReference]);

  const setField = <K extends keyof typeof emptyForm>(key: K, value: (typeof emptyForm)[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  };

  const addFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    const remaining = 3 - form.documents.length;
    const selected = files.slice(0, remaining);
    const invalid = selected.find((file) => file.size > 1024 * 1024 || !isAllowedSupportFile(file));
    if (files.length > remaining || invalid) {
      setError(invalid ? (invalid.size > 1024 * 1024 ? `${invalid.name} is larger than 1 MB.` : `${invalid.name} is not a PDF or image.`) : "You can attach up to three files.");
      return;
    }
    setUploading(true);
    try {
      const documents = await Promise.all(selected.map((file) => readAidDocument(file, form.category as AidRequest["category"])));
      setField("documents", [...form.documents, ...documents]);
    } catch (reason) {
      notify("error", "File upload failed", reason instanceof Error ? reason.message : "Choose another file.");
    } finally {
      setUploading(false);
    }
  };

  const continueStep = () => {
    if (step === 0 && !form.category) {
      setError("Choose an assistance category to continue.");
      return;
    }
    if (step === 1 && (form.title.trim().length < 4 || form.description.trim().length < 20 || form.whyNeeded.trim().length < 15 || !form.assistanceType || !form.requestedQuantity.trim() || (form.amount !== "" && Number(form.amount) < 0))) {
      setError("Complete the required request details. Descriptions should include enough context to review your request.");
      return;
    }
    if (step < 3) setStep((current) => current + 1);
  };

  const submit = async () => {
    if (!confirmed) {
      setError("Confirm that the information is accurate before submitting.");
      return;
    }
    setSubmitting(true);
    try {
      const reference = await submitRequest({
        category: form.category as AidRequest["category"],
        title: form.title,
        description: form.description,
        whyNeeded: form.whyNeeded,
        assistanceType: form.assistanceType,
        requestedQuantity: form.requestedQuantity,
        amount: Number(form.amount) || 0,
        documents: form.documents,
      });
      if (reference) {
        setSubmittedReference(reference);
        try {
          window.localStorage.removeItem(draftKey);
        } catch {
          notify("error", "Draft cleanup failed", "Your request was submitted, but the saved draft could not be removed from this browser.");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return <Drawer open onClose={onClose} labelledBy="beneficiary-request-form-title" className="athar-admin beneficiary-admin">
    <div className="beneficiary-drawer-heading"><p className="ath-eyebrow">MY ASSISTANCE · STEP {submittedReference ? "COMPLETE" : `${step + 1} OF 4`}</p><h2 id="beneficiary-request-form-title">{submittedReference ? "Request received" : "Submit an Aid Request"}</h2><p>{submittedReference ? "Your request is now in the Athar review queue." : "Share the information needed to understand your situation. You can review it before submission."}</p></div>
    {submittedReference ? <div className="beneficiary-submission-confirmation"><span><CheckCircle2 size={22} /></span><p className="ath-eyebrow">REFERENCE NUMBER</p><strong>{submittedReference}</strong><p>We will notify you when the review team updates your request. You can follow its status from My Aid Requests.</p><button type="button" className="ath-btn ath-btn-primary" onClick={onClose}>Done</button></div> : <>
      <div className="beneficiary-wizard-progress" role="progressbar" aria-valuenow={(step + 1) * 25} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${(step + 1) * 25}%` }} /></div>
      <nav className="beneficiary-wizard-steps" aria-label="Request form steps">{["Category", "Details", "Documents", "Review"].map((label, index) => <button key={label} type="button" className={index === step ? "is-current" : index < step ? "is-done" : ""} onClick={() => { if (index < step) setStep(index); }}><span>{index < step ? <CheckCircle2 size={13} /> : index + 1}</span><small>{label}</small></button>)}</nav>
      {step === 0 && <section className="beneficiary-form-section"><h3>What kind of assistance do you need?</h3><p>Select the category that best matches your situation.</p><div className="beneficiary-category-grid">{AID_CATEGORIES.map((category) => <button key={category} type="button" className={form.category === category ? "is-selected" : ""} onClick={() => { setField("category", category); setField("assistanceType", ""); }}><span>{category === "Medical" ? "Health" : category === "Education" ? "Learning" : category}</span><small>{category === "Food" ? "Food, groceries, or infant supplies" : category === "Medical" ? "Medication, equipment, or transport" : category === "Education" ? "School supplies or transport" : category === "Housing" ? "Repairs, shelter, or rent support" : "Work equipment or training"}</small></button>)}</div></section>}
      {step === 1 && <section className="beneficiary-form-section"><h3>Tell us about your request</h3><p>Clear details help the team understand what support may be appropriate.</p><div className="beneficiary-form-grid">
        <label className="beneficiary-field beneficiary-field-wide"><span>Request title <b>Required</b></span><input className="ath-input" maxLength={100} value={form.title} onChange={(event) => setField("title", event.target.value)} placeholder="A short summary of the assistance needed" /></label>
        <label className="beneficiary-field"><span>Assistance type <b>Required</b></span><select className="ath-input" value={form.assistanceType} onChange={(event) => setField("assistanceType", event.target.value)}><option value="">Choose assistance type</option>{categoryOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label className="beneficiary-field"><span>Requested items / quantity <b>Required</b></span><input className="ath-input" value={form.requestedQuantity} onChange={(event) => setField("requestedQuantity", event.target.value)} placeholder="Items, quantity, or scope" /></label>
        <label className="beneficiary-field"><span>Estimated amount (MAD) <small>Optional</small></span><input className="ath-input" type="number" min="0" max="500000" value={form.amount} onChange={(event) => setField("amount", event.target.value)} placeholder="If known" /></label>
        <label className="beneficiary-field beneficiary-field-wide"><span>Describe your situation <b>Required</b></span><textarea className="ath-input" rows={4} maxLength={1500} value={form.description} onChange={(event) => setField("description", event.target.value)} placeholder="Explain what is happening and who in your household is affected." /></label>
        <label className="beneficiary-field beneficiary-field-wide"><span>Why is this assistance needed now? <b>Required</b></span><textarea className="ath-input" rows={3} maxLength={1000} value={form.whyNeeded} onChange={(event) => setField("whyNeeded", event.target.value)} placeholder="What would this support help you address?" /></label>
      </div></section>}
      {step === 2 && <section className="beneficiary-form-section"><h3>Supporting documents</h3><p>Attach relevant evidence if available. Requirements vary by request and documents are reviewed privately by authorized staff.</p><div className="beneficiary-upload-box"><Upload size={19} /><strong>Add supporting files</strong><small>PDF or image · up to 1 MB each · 3 files maximum</small><label className="ath-btn ath-btn-quiet ath-btn-sm" aria-busy={uploading}>{uploading ? <LoadingSpinner label="Reading supporting file" size="sm" /> : "Choose files"}<input type="file" accept=".pdf,image/*" multiple disabled={uploading} onChange={addFiles} aria-label="Choose supporting documents" /></label></div>
        {form.documents.length > 0 && <ul className="beneficiary-document-list beneficiary-upload-list">{form.documents.map((document, index) => <li key={document.id}>{document.format === "image" && document.previewUrl ? <img src={document.previewUrl} alt="" /> : <span className="beneficiary-document-icon"><FileText size={14} /></span>}<span className="beneficiary-document-copy"><strong>{document.name}</strong><small>{document.size} · Ready to attach</small></span><button type="button" className="beneficiary-document-action" onClick={() => setField("documents", form.documents.filter((_, fileIndex) => fileIndex !== index))} aria-label={`Remove ${document.name}`}><X size={14} /></button></li>)}</ul>}
      </section>}
      {step === 3 && <section className="beneficiary-form-section"><h3>Review before submitting</h3><p>Your request is private to your account. The team will review it and contact you if more information is required.</p><dl className="beneficiary-review-summary"><div><dt>Category</dt><dd>{form.category}</dd></div><div><dt>Title</dt><dd>{form.title}</dd></div><div><dt>Assistance</dt><dd>{form.assistanceType} · {form.requestedQuantity}</dd></div><div><dt>Estimated amount</dt><dd>{form.amount ? formatBeneficiaryMoney(Number(form.amount)) : "Not provided"}</dd></div><div><dt>Household size</dt><dd>{profile.householdSize} people</dd></div><div><dt>Documents</dt><dd>{form.documents.length ? form.documents.map((document) => document.name).join(", ") : "No files attached"}</dd></div></dl><label className="beneficiary-confirm-check"><input type="checkbox" checked={confirmed} onChange={(event) => { setConfirmed(event.target.checked); setError(""); }} /><span>I confirm that the information I provided is accurate to the best of my knowledge.</span></label></section>}
      {draftError && <p className="beneficiary-form-error" role="alert">{draftError}</p>}
      {error && <p className="beneficiary-form-error" role="alert">{error}</p>}
      <div className="beneficiary-wizard-actions"><button type="button" className="ath-btn ath-btn-quiet" disabled={step === 0 || submitting} onClick={() => setStep((current) => Math.max(0, current - 1))}><ArrowLeft size={14} /> Back</button><button type="button" className="ath-btn ath-btn-quiet beneficiary-save-draft" disabled={submitting} onClick={() => { try { window.localStorage.setItem(draftKey, JSON.stringify(form)); setDraftError(""); notify("success", "Draft saved", "You can continue this request later in this browser."); } catch { setDraftError("Browser storage is unavailable. Your draft was not saved."); notify("error", "Draft not saved", "Browser storage is unavailable."); } }}>Save Draft</button>{step < 3 ? <button type="button" className="ath-btn ath-btn-primary" disabled={uploading || submitting} onClick={continueStep}>Continue <ArrowRight size={14} /></button> : <button type="button" className="ath-btn ath-btn-primary" disabled={!confirmed || submitting} aria-label={submitting ? "Submitting aid request" : undefined} onClick={() => { void submit(); }}>{submitting ? <LoadingSpinner label="Submitting aid request" size="sm" /> : <>Submit Request <ArrowRight size={14} /></>}</button>}</div>
    </>}
  </Drawer>;
}

export default function BeneficiaryAidRequestsPage() {
  const { profile, requests, notify } = useBeneficiary();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<"all" | AidRequest["status"]>("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const pageSize = 5;
  const requestQuery = searchParams.get("request");
  const selected = requests.find((request) => request.id === requestQuery || request.reference === requestQuery) ?? null;
  const isNewOpen = searchParams.get("new") === "1";
  const closeDrawers = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("request");
    next.delete("new");
    setSearchParams(next, { replace: true });
  };
  const openNew = () => {
    if (profile.verificationStatus !== "approved") {
      notify("info", "Account verification required", "You can submit a request after your beneficiary account is approved.");
      return;
    }
    const next = new URLSearchParams(searchParams);
    next.set("new", "1");
    next.delete("request");
    setSearchParams(next);
  };
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return [...requests].filter((request) => {
      if (filter !== "all" && request.status !== filter) return false;
      if (category !== "all" && request.category !== category) return false;
      if (normalized && !`${request.reference} ${request.title} ${request.category} ${request.assistanceType}`.toLowerCase().includes(normalized)) return false;
      return true;
    }).sort((a, b) => sort === "oldest"
      ? new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
      : new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }, [category, filter, query, requests, sort]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return <div className="beneficiary-page">
    <BeneficiaryPageHeader eyebrow="MY ASSISTANCE" title="My Aid Requests" description="Follow your requests, review decisions, and respond when the Athar team needs more information." actions={<button type="button" className={`ath-btn ${profile.verificationStatus === "approved" ? "ath-btn-primary" : "ath-btn-quiet"}`} onClick={openNew}><Plus size={15} /> Submit Aid Request</button>} />
    {profile.verificationStatus !== "approved" && <BeneficiaryNotice>Your account verification is pending. You can view existing requests, but new requests are available after approval. <StatusPill status="pending" label="Verification pending" /></BeneficiaryNotice>}
    <div className="ath-filter-toolbar beneficiary-filter-toolbar"><div className="ath-tabs" role="tablist" aria-label="Filter requests by status">{FILTERS.map((item) => <button type="button" role="tab" aria-selected={filter === item.key} className={`ath-tab${filter === item.key ? " is-active" : ""}`} key={item.key} onClick={() => { setFilter(item.key); setPage(1); }}>{item.label}<span className="ath-tab-count">{item.key === "all" ? requests.length : requests.filter((request) => request.status === item.key).length}</span></button>)}</div></div>
    <section className="ath-card ath-card-flat beneficiary-request-list-card">
      <div className="beneficiary-table-toolbar"><div className="ath-search"><Search size={14} /><input className="ath-input" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search reference, title, or category" aria-label="Search aid requests" /></div><label>Category<select className="ath-select" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}><option value="all">All categories</option>{AID_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label><label>Sort<select className="ath-select" value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label></div>
      {pageRows.length ? <div className="ath-table-wrap"><table className="ath-table beneficiary-request-table"><thead><tr><th>Request</th><th>Submitted</th><th>Requested assistance</th><th>Last updated</th><th>Status</th><th>Details</th></tr></thead><tbody>{pageRows.map((request) => <tr key={request.id}><td><strong className="beneficiary-table-primary">{request.reference}</strong><small className="beneficiary-table-secondary">{request.title}</small><small className="beneficiary-table-secondary">{request.category}</small></td><td>{formatBeneficiaryDate(request.submittedAt)}</td><td>{request.assistanceType}<small className="beneficiary-table-secondary">{request.requestedQuantity}</small>{request.amount > 0 && <small className="beneficiary-table-secondary">{formatBeneficiaryMoney(request.amount)}</small>}</td><td>{formatBeneficiaryDate(request.decisionHistory.at(-1)?.at ?? request.submittedAt)}</td><td><RequestStatus status={request.status} />{request.status === "need_info" && request.additionalInfo && <small className="beneficiary-row-note">{request.additionalInfo}</small>}</td><td><button type="button" className="beneficiary-icon-action" onClick={() => { const next = new URLSearchParams(searchParams); next.set("request", request.id); next.delete("new"); setSearchParams(next); }} aria-label={`View details for ${request.reference}`}><Eye size={14} /></button></td></tr>)}</tbody></table></div> : <EmptyState icon={<FileText size={21} />} title={requests.length ? "No requests match these filters" : "No aid requests yet"} description={requests.length ? "Try a different status, category, or search term." : "Once submitted, your aid requests and their review history will appear here."} action={profile.verificationStatus === "approved" && requests.length === 0 ? <button type="button" className="ath-btn ath-btn-primary ath-btn-sm" onClick={openNew}>Submit an Aid Request</button> : undefined} />}
      <footer className="beneficiary-table-footer"><span>{filtered.length ? `Showing ${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filtered.length)} of ${filtered.length} requests` : "0 requests"}</span><div><button type="button" className="ath-btn ath-btn-quiet ath-btn-icon" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} aria-label="Previous page"><ArrowLeft size={13} /></button><span>Page {currentPage} of {totalPages}</span><button type="button" className="ath-btn ath-btn-quiet ath-btn-icon" disabled={currentPage >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} aria-label="Next page"><ArrowRight size={13} /></button></div></footer>
    </section>
    {selected && <RequestDetail request={selected} onClose={closeDrawers} />}
    {isNewOpen && (profile.verificationStatus === "approved" ? <RequestForm onClose={closeDrawers} /> : <Drawer open onClose={closeDrawers} labelledBy="beneficiary-verification-title" className="athar-admin beneficiary-admin"><h2 id="beneficiary-verification-title">Account verification required</h2><p>Request submission is available once your beneficiary account has been approved.</p><div className="ath-drawer-actions"><button type="button" className="ath-btn ath-btn-primary" onClick={closeDrawers}>Close</button></div></Drawer>)}
  </div>;
}
