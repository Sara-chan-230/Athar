import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import gsap from "gsap";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleDollarSign,
  HeartHandshake,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Header from "../components/ui/Header";
import { LoadingSpinner, PageLoader } from "../components/ui/LoadingSpinner";
import { useAuthUser } from "../hooks/useAuthUser";
import { fetchLiveAtlasCampaigns, type AtlasCampaign } from "../services/atlasService";
import { submitDonation } from "../services/campaignsService";
import { useToast } from "../context/ToastContext";
import { downloadDemoDonationConfirmationPdf } from "../admin/services/pdfReceipt";
import type { DonationRecord } from "../admin/types";
import "./donation-page.css";

const AMOUNT_OPTIONS = [50, 100, 200, 500];
const HELPER_PROFILE_PREFIX = "athar.helper.dashboard.";

interface DonorDetails {
  fullName: string;
  email: string;
  phone: string;
}

function profileDetails(email: string): Partial<DonorDetails> {
  try {
    const raw = window.localStorage.getItem(`${HELPER_PROFILE_PREFIX}${email.toLowerCase()}`);
    if (!raw) return {};
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return {};
    const profile = saved as Record<string, unknown>;
    return {
      fullName: typeof profile.fullName === "string" ? profile.fullName : undefined,
      email: typeof profile.email === "string" ? profile.email : undefined,
      phone: typeof profile.phone === "string" ? profile.phone : undefined,
    };
  } catch (error) {
    console.error("Could not read the saved Helper profile for donation prefill.", error);
    return {};
  }
}

function formatMad(amount: number): string {
  return `${amount.toLocaleString("en-US")} MAD`;
}

export default function DonationPage() {
  const { campaignId = "" } = useParams();
  const user = useAuthUser();
  const toast = useToast();
  const rootRef = useRef<HTMLElement>(null);
  const submissionLockRef = useRef(false);
  const submissionTimerRef = useRef<number | null>(null);
  const [campaigns, setCampaigns] = useState<AtlasCampaign[]>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(true);
  const [campaignsError, setCampaignsError] = useState<string | null>(null);
  const [campaignRetry, setCampaignRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setCampaignsLoading(true);
    setCampaignsError(null);
    void fetchLiveAtlasCampaigns(false)
      .then((result) => {
        if (active) setCampaigns(result);
      })
      .catch((error: unknown) => {
        if (active) {
          setCampaigns([]);
          setCampaignsError(
            error instanceof Error ? error.message : "Campaigns could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setCampaignsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [campaignRetry]);
  const campaign = useMemo(
    () => campaigns.find((item) => String(item.id) === campaignId || item.slug === campaignId) ?? null,
    [campaignId, campaigns],
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [activeStep, setActiveStep] = useState(0);
  const [selectedAmount, setSelectedAmount] = useState("100");
  const [customAmount, setCustomAmount] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [message, setMessage] = useState("");
  const [donor, setDonor] = useState<DonorDetails>(() => {
    if (!user) return { fullName: "", email: "", phone: "" };
    const saved = profileDetails(user.email);
    return {
      fullName: saved.fullName || user.full_name,
      email: saved.email || user.email,
      phone: saved.phone || user.phone || "",
    };
  });
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedDonation, setSubmittedDonation] = useState<DonationRecord | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const amount = selectedAmount === "custom" ? Number(customAmount) : Number(selectedAmount);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => () => {
    if (submissionTimerRef.current !== null) {
      window.clearTimeout(submissionTimerRef.current);
    }
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || reducedMotion) return;
    const context = gsap.context(() => {
      gsap.fromTo(
        "[data-donation-intro]",
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, stagger: 0.07, ease: "power3.out" },
      );
      gsap.fromTo(
        ".donation-step-panel",
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.34, ease: "power2.out" },
      );
    }, root);
    return () => context.revert();
  }, [activeStep, reducedMotion, submittedDonation]);

  const loginReturn = `/donate/${campaignId}`;

  if (!user || user.role !== "helper") {
    const needsHelper = Boolean(user && user.role !== "helper");
    return (
      <>
        <Header reducedMotion={reducedMotion} />
        <main className="donation-page donation-gate">
          <section className="donation-gate-card">
            <span className="donation-kicker">ATHAR · DEMO DONATION</span>
            <span className="donation-gate-icon"><LockKeyhole size={21} /></span>
            <h1>{needsHelper ? "Helper access required" : "Sign in to continue"}</h1>
            <p>
              {needsHelper
                ? "This donation record can only be linked to a Helper account. Sign in with a Helper account to continue."
                : "This academic donation flow is available to signed-in Helpers. Guest donations are not enabled in the current platform rules."}
            </p>
            <div className="donation-gate-actions">
              {!needsHelper && (
                <>
                  <Link className="donation-button donation-button-primary" to="/login" state={{ from: loginReturn }}>
                    Sign in as a Helper <ArrowRight size={16} />
                  </Link>
                  <Link className="donation-button donation-button-secondary" to="/register" state={{ from: loginReturn }}>
                    Create a Helper account
                  </Link>
                </>
              )}
              <Link className="donation-back-link" to="/campaigns">
                <ArrowLeft size={15} /> Return to campaigns
              </Link>
            </div>
          </section>
        </main>
      </>
    );
  }

  if (campaignsLoading) {
    return (
      <>
        <Header reducedMotion={reducedMotion} />
        <main className="min-h-[65vh] bg-white px-6 py-10">
          <PageLoader label="Loading campaign" />
        </main>
      </>
    );
  }

  if (campaignsError) {
    return (
      <>
        <Header reducedMotion={reducedMotion} />
        <main className="flex min-h-[65vh] items-center justify-center bg-white px-6 py-10 text-[#12102B]">
          <section className="max-w-lg text-center" role="alert">
            <h1 className="text-2xl font-medium">Campaign couldn’t load</h1>
            <p className="mt-3 text-sm text-[#5d5780]">{campaignsError}</p>
            <button
              type="button"
              onClick={() => {
                setCampaignsLoading(true);
                setCampaignRetry((retry) => retry + 1);
              }}
              className="mt-6 cursor-pointer rounded-full bg-[#12102B] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5B4BDB]"
            >
              Try again
            </button>
          </section>
        </main>
      </>
    );
  }

  if (!campaign || campaign.type !== "donation") {
    return (
      <>
        <Header reducedMotion={reducedMotion} />
        <main className="donation-page donation-gate">
          <section className="donation-gate-card">
            <span className="donation-kicker">CAMPAIGN NOT AVAILABLE</span>
            <h1>We couldn&apos;t find that campaign.</h1>
            <p>Choose an active financial campaign to start a demo donation record.</p>
            <Link className="donation-button donation-button-primary" to="/campaigns?type=donation">
              Browse campaigns <ArrowRight size={16} />
            </Link>
          </section>
        </main>
      </>
    );
  }

  const progress = campaign.progress_pct ?? 0;
  const visibleDonorName = isAnonymous ? "Anonymous" : donor.fullName.trim();

  const continueStep = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (activeStep === 0) {
      if (!Number.isFinite(amount) || amount <= 0 || !/^\d+(\.\d{1,2})?$/.test(String(amount))) {
        setError("Enter a positive amount in MAD (up to two decimal places).");
        return;
      }
      setActiveStep(1);
      return;
    }

    if (activeStep === 1) {
      if (donor.fullName.trim().length < 2) {
        setError("Enter your full name.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(donor.email.trim())) {
        setError("Enter a valid email address.");
        return;
      }
      setActiveStep(2);
      return;
    }

    if (!confirmed) {
      setError("Please confirm the information before submitting this demo record.");
      return;
    }
    if (submissionLockRef.current || submitting || submittedDonation) return;
    submissionLockRef.current = true;
    setSubmitting(true);

    try {
      const response = await submitDonation({
        campaignId: String(campaign.id),
        campaignCity: campaign.city,
        amount,
        donorName: isAnonymous ? "Anonymous" : donor.fullName.trim(),
        donorEmail: donor.email.trim(),
        donorPhone: donor.phone.trim() || undefined,
        donorCity: user.city || undefined,
        isAnonymous,
        message: message.trim() || undefined,
      });
      if (!response.ok || !response.donation.reference) {
        throw new Error("The donation service did not confirm the record.");
      }
      const savedDonation = response.donation;

      const record: DonationRecord = {
        id: String(savedDonation.id),
        reference: savedDonation.reference,
        transactionRef: savedDonation.reference,
        campaignId: String(campaign.id),
        campaignTitle: campaign.title,
        donorName: savedDonation.donor_name,
        donorEmail: savedDonation.donor_email,
        donorAccountEmail: user.email,
        donorPhone: savedDonation.donor_phone ?? undefined,
        donorCity: savedDonation.donor_city ?? undefined,
        isAnonymous: savedDonation.is_anonymous,
        message: savedDonation.message ?? undefined,
        amount: Number(savedDonation.amount),
        currency: savedDonation.currency,
        method: "demo",
        status: savedDonation.status,
        date: savedDonation.submitted_at,
        receiptIssued: Boolean(savedDonation.receipt_issued_at),
        receiptNumber: savedDonation.receipt_number ?? undefined,
      };

      toast.success("Donation recorded", `${formatMad(amount)} logged for ${campaign.title} (${savedDonation.reference}).`);
      submissionTimerRef.current = window.setTimeout(() => {
        setSubmittedDonation(record);
        submissionTimerRef.current = null;
        submissionLockRef.current = false;
        setSubmitting(false);
      }, reducedMotion ? 0 : 280);
    } catch (submissionError) {
      submissionLockRef.current = false;
      setSubmitting(false);
      const msg =
        submissionError instanceof Error
          ? submissionError.message
          : "Could not save this donation record. Please try again.";
      setError(msg);
      toast.error("Donation failed", msg);
    }
  };

  const chooseAmount = (value: string) => {
    setSelectedAmount(value);
    setError("");
  };

  return (
    <>
      <Header reducedMotion={reducedMotion} />
      <main className="donation-page" ref={rootRef}>
        <div className="donation-container">
          <div className="donation-breadcrumb" data-donation-intro>
            <Link to={`/campaigns?id=${campaign.id}`}><ArrowLeft size={15} /> Campaign details</Link>
            <span>Donation demo</span>
          </div>

          <header className="donation-page-heading" data-donation-intro>
            <span className="donation-kicker">A SMALL ACT, PART OF SOMETHING LARGER</span>
            <h1>Make a meaningful contribution.</h1>
            <p>This is an academic demonstration. No payment details or real money are involved.</p>
          </header>

          {submittedDonation ? (
            <section className="donation-success donation-step-panel" aria-live="polite">
              <span className="donation-success-mark"><CheckCircle2 size={30} /></span>
              <span className="donation-kicker">YOUR CONTRIBUTION IS RECORDED IN ATHAR</span>
              <h2>Donation Submitted – Demo Mode</h2>
              <p className="donation-success-lead">
                {formatMad(submittedDonation.amount)} for <strong>{campaign.title}</strong>
              </p>
              <div className="donation-disclaimer">
                Your donation has been recorded in this academic demonstration. No real money was transferred.
              </div>
              <div className="donation-success-meta">
                <div><span>Donor</span><strong>{submittedDonation.isAnonymous ? "Anonymous" : submittedDonation.donorName}</strong></div>
                <div><span>Reference</span><strong>{submittedDonation.reference}</strong></div>
                <div><span>Submitted</span><strong>{new Date(submittedDonation.date).toLocaleString()}</strong></div>
              </div>
              {showDetails && (
                <div className="donation-extra-details">
                  <div><span>Campaign</span><strong>{submittedDonation.campaignTitle}</strong></div>
                  <div><span>Record status</span><strong>Demo only · no payment processed</strong></div>
                  {submittedDonation.message && <div><span>Your message</span><strong>{submittedDonation.message}</strong></div>}
                </div>
              )}
              <div className="donation-success-actions">
                <button type="button" className="donation-button donation-button-primary" onClick={() => downloadDemoDonationConfirmationPdf(submittedDonation)}>
                  <CircleDollarSign size={17} /> Download demo confirmation
                </button>
                <button type="button" className="donation-button donation-button-secondary" onClick={() => setShowDetails((value) => !value)} aria-expanded={showDetails}>
                  {showDetails ? "Hide donation details" : "View Donation Details"}
                </button>
                <Link className="donation-back-link" to={`/campaigns?id=${campaign.id}`}>
                  Back to Campaign <ArrowRight size={15} />
                </Link>
              </div>
            </section>
          ) : (
            <>
              <div className="donation-progress" aria-label={`Step ${activeStep + 1} of 3`} data-donation-intro>
                {["Choose amount", "Your details", "Review"].map((label, index) => (
                  <div className={`donation-progress-step ${index <= activeStep ? "is-active" : ""}`} key={label}>
                    <span>{index < activeStep ? <Check size={14} /> : index + 1}</span>
                    <strong>{label}</strong>
                  </div>
                ))}
                <div className="donation-progress-track"><span style={{ width: `${(activeStep / 2) * 100}%` }} /></div>
              </div>

              <div className="donation-layout">
                <section className="donation-form-column">
                  <form className="donation-form donation-step-panel" onSubmit={continueStep} noValidate>
                    {activeStep === 0 && (
                      <>
                        <div className="donation-section-title">
                          <span className="donation-section-icon"><HeartHandshake size={18} /></span>
                          <div><span>STEP 1</span><h2>Choose your donation</h2></div>
                        </div>
                        <p className="donation-copy">Every contribution brings this campaign closer to its goal.</p>
                        <fieldset className="donation-amount-fieldset">
                          <legend>Choose an amount <span>(MAD)</span></legend>
                          <div className="donation-amount-grid">
                            {AMOUNT_OPTIONS.map((value) => (
                              <button
                                type="button"
                                className={`donation-amount-choice ${selectedAmount === String(value) ? "is-selected" : ""}`}
                                key={value}
                                onClick={() => chooseAmount(String(value))}
                                aria-pressed={selectedAmount === String(value)}
                              >
                                {value} <small>MAD</small>
                              </button>
                            ))}
                            <button
                              type="button"
                              className={`donation-amount-choice donation-custom-choice ${selectedAmount === "custom" ? "is-selected" : ""}`}
                              onClick={() => chooseAmount("custom")}
                              aria-pressed={selectedAmount === "custom"}
                            >
                              Custom amount
                            </button>
                          </div>
                          {selectedAmount === "custom" && (
                            <label className="donation-field donation-custom-field">
                              <span>Custom amount in MAD</span>
                              <div className="donation-input-wrap donation-currency-input">
                                <input
                                  autoFocus
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  value={customAmount}
                                  onChange={(event) => setCustomAmount(event.target.value)}
                                  placeholder="Enter amount"
                                  aria-label="Custom donation amount in MAD"
                                />
                                <span>MAD</span>
                              </div>
                            </label>
                          )}
                        </fieldset>

                        <fieldset className="donation-type-fieldset">
                          <legend>Donor display</legend>
                          <label className={`donation-radio-card ${!isAnonymous ? "is-selected" : ""}`}>
                            <input type="radio" name="donor-type" checked={!isAnonymous} onChange={() => setIsAnonymous(false)} />
                            <UserRound size={17} />
                            <span><strong>Donate as an individual</strong><small>Your name appears as the donor.</small></span>
                          </label>
                          <label className={`donation-radio-card ${isAnonymous ? "is-selected" : ""}`}>
                            <input type="radio" name="donor-type" checked={isAnonymous} onChange={() => setIsAnonymous(true)} />
                            <ShieldCheck size={17} />
                            <span><strong>Donate anonymously</strong><small>Your public donor name will be hidden.</small></span>
                          </label>
                          <p className="donation-private-note">Your Helper account remains linked privately to this record for your history and administration.</p>
                        </fieldset>

                        <label className="donation-field">
                          <span>Encouraging message <small>Optional</small></span>
                          <textarea maxLength={240} rows={3} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Leave a note for this campaign." />
                          <small className="donation-character-count">{message.length}/240</small>
                        </label>
                      </>
                    )}

                    {activeStep === 1 && (
                      <>
                        <div className="donation-section-title">
                          <span className="donation-section-icon"><UserRound size={18} /></span>
                          <div><span>STEP 2</span><h2>Your details</h2></div>
                        </div>
                        <p className="donation-copy">We prefilled details available from your Helper profile. You can update them for this record.</p>
                        <div className="donation-account-note"><LockKeyhole size={15} /><span>Privately linked to your Helper account: <strong>{user.email}</strong></span></div>
                        <label className="donation-field">
                          <span>Full name</span>
                          <input autoComplete="name" value={donor.fullName} onChange={(event) => setDonor({ ...donor, fullName: event.target.value })} />
                        </label>
                        <label className="donation-field">
                          <span>Email address</span>
                          <input type="email" autoComplete="email" value={donor.email} onChange={(event) => setDonor({ ...donor, email: event.target.value })} />
                        </label>
                        <label className="donation-field">
                          <span>Phone number <small>Optional</small></span>
                          <input type="tel" autoComplete="tel" value={donor.phone} onChange={(event) => setDonor({ ...donor, phone: event.target.value })} />
                        </label>
                        {isAnonymous && <div className="donation-anonymous-note">Your donor name will be shown as <strong>Anonymous</strong> in public-facing campaign lists. Your account link remains private.</div>}
                      </>
                    )}

                    {activeStep === 2 && (
                      <>
                        <div className="donation-section-title">
                          <span className="donation-section-icon"><ShieldCheck size={18} /></span>
                          <div><span>STEP 3</span><h2>Review your donation</h2></div>
                        </div>
                        <div className="donation-review-list">
                          <div><span>Campaign</span><strong>{campaign.title}</strong></div>
                          <div><span>Amount</span><strong>{formatMad(amount)}</strong></div>
                          <div><span>Donor identity</span><strong>{visibleDonorName}</strong></div>
                          <div><span>Contact email</span><strong>{donor.email}</strong></div>
                          <div><span>Donation date</span><strong>{new Date().toLocaleDateString()}</strong></div>
                          {message.trim() && <div><span>Message</span><strong>{message.trim()}</strong></div>}
                        </div>
                        <div className="donation-disclaimer">
                          This is an academic demonstration. No real payment will be collected or transferred.
                        </div>
                        <label className="donation-confirm-check">
                          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
                          <span>I confirm that the information provided is correct and I want to submit this donation record.</span>
                        </label>
                      </>
                    )}

                    {error && <p className="donation-form-error" role="alert">{error}</p>}
                    <div className="donation-form-actions">
                      {activeStep > 0 && (
                        <button type="button" className="donation-button donation-button-secondary" onClick={() => { setError(""); setActiveStep((step) => step - 1); }}>
                          <ArrowLeft size={15} /> Back
                        </button>
                      )}
                      <button type="submit" className="donation-button donation-button-primary" disabled={submitting} aria-label={submitting ? "Recording donation" : undefined}>
                        {activeStep === 2
                          ? submitting ? <LoadingSpinner label="Recording donation" size="sm" /> : "Confirm Donation"
                          : <>Continue <ArrowRight size={15} /></>}
                      </button>
                    </div>
                  </form>
                </section>

                <aside className="donation-campaign-summary" data-donation-intro>
                  <div className="donation-campaign-image">
                    <img src={campaign.cover_image} alt={campaign.title} />
                    <span>Campaign summary</span>
                  </div>
                  <div className="donation-campaign-content">
                    <span className="donation-campaign-category">{campaign.category.name} · {campaign.city}</span>
                    <h2>{campaign.title}</h2>
                    <p className="donation-organizer">Organized by <strong>{campaign.organizer_name ?? "Athar Community Team"}</strong></p>
                    <div className="donation-campaign-progress">
                      <div><span>Raised</span><strong>{formatMad(campaign.collected_amount ?? 0)}</strong></div>
                      <div><span>Goal</span><strong>{formatMad(campaign.goal_amount ?? 0)}</strong></div>
                      <div className="donation-progress-bar" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                        <span style={{ width: `${progress}%` }} />
                      </div>
                      <small>{progress}% of the campaign goal</small>
                      {(campaign.demo_donation_count ?? 0) > 0 && (
                        <small className="donation-demo-progress-note">
                          Includes {formatMad(campaign.demo_collected_amount ?? 0)} in local demo submissions. No real money was transferred.
                        </small>
                      )}
                    </div>
                    <div className="donation-privacy-note"><ShieldCheck size={16} /><span>Securely linked to your Helper account. No card or banking details are requested.</span></div>
                    <Link className="donation-summary-link" to={`/campaigns?id=${campaign.id}`}>View campaign details <ArrowRight size={14} /></Link>
                  </div>
                </aside>
              </div>
              <p className="donation-footer-note"><LockKeyhole size={13} /> Academic demo only · No payment gateway · No funds transferred</p>
            </>
          )}
        </div>
      </main>
    </>
  );
}
