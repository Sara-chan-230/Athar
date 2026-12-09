import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  HeartHandshake,
  MapPin,
  Send,
  Users,
} from "lucide-react";
import {
  fetchCampaigns,
  getStaticCampaigns,
  submitDonation,
  submitVolunteerApplication,
  type Campaign,
  type CampaignKind,
} from "../services/campaignsService";
import { experienceStore } from "../state/experienceStore";
import { waterAudio } from "../utils/audio";
import PageShell from "../components/ui/PageShell";

const PRESET_AMOUNTS = [25, 50, 100, 250];

export default function CampaignsPage() {
  const [searchParams] = useSearchParams();
  const typeParam = searchParams.get("type");
  const cityParam = searchParams.get("city");
  const idParam = searchParams.get("id");

  const initialType: "all" | CampaignKind =
    typeParam === "donation" || typeParam === "volunteer" ? typeParam : "all";

  const [campaigns, setCampaigns] = useState<Campaign[]>(() => getStaticCampaigns());
  const [selectedType, setSelectedType] = useState<"all" | CampaignKind>(initialType);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(() => {
    if (idParam) return idParam;
    if (cityParam) {
      const match = getStaticCampaigns().find(
        (c) => c.city.toLowerCase() === cityParam.toLowerCase(),
      );
      if (match) return match.id;
    }
    if (initialType === "volunteer") {
      const vol = getStaticCampaigns().find((c) => c.type === "volunteer");
      if (vol) return vol.id;
    }
    return "marrakech";
  });

  // Donation form state
  const [amount, setAmount] = useState<number>(100);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [donorName, setDonorName] = useState("");
  const [donorEmail, setDonorEmail] = useState("");

  // Volunteer application state
  const [volName, setVolName] = useState("");
  const [volEmail, setVolEmail] = useState("");
  const [availability, setAvailability] = useState("Weekends");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submittedMode, setSubmittedMode] = useState<CampaignKind | null>(null);
  const supportPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void fetchCampaigns().then((data) => {
      if (active && data.length > 0) setCampaigns(data);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeParam === "donation" || typeParam === "volunteer") {
      setSelectedType(typeParam);
      const match = campaigns.find((c) => c.type === typeParam);
      if (match && !idParam && !cityParam) {
        setSelectedCampaignId(match.id);
      }
    } else if (typeParam === null) {
      setSelectedType("all");
    }

    if (idParam) {
      const byId = campaigns.find((c) => c.id === idParam);
      if (byId) setSelectedCampaignId(byId.id);
    } else if (cityParam) {
      const byCity = campaigns.find(
        (c) => c.city.toLowerCase() === cityParam.toLowerCase(),
      );
      if (byCity) setSelectedCampaignId(byCity.id);
    }
  }, [typeParam, cityParam, idParam, campaigns]);

  const categories = ["All", ...Array.from(new Set(campaigns.map((c) => c.category)))];

  const filteredCampaigns = campaigns.filter((c) => {
    const matchType = selectedType === "all" || c.type === selectedType;
    const matchCat = selectedCategory === "All" || c.category === selectedCategory;
    return matchType && matchCat;
  });

  const activeCampaign =
    campaigns.find((c) => c.id === selectedCampaignId) ??
    filteredCampaigns[0] ??
    campaigns[0];

  const finalAmount = customAmount.trim() ? Math.max(1, Number(customAmount) || 0) : amount;

  const handleSelectCampaign = (id: string) => {
    setSelectedCampaignId(id);
    setSubmittedMode(null);
    supportPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleDonationSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeCampaign || submitting) return;
    setSubmitting(true);
    try {
      await submitDonation({
        campaignId: activeCampaign.id,
        campaignCity: activeCampaign.city,
        amount: finalAmount,
        donorName,
        donorEmail,
      });
      setSubmittedMode("donation");
      if (experienceStore.soundEnabled) {
        waterAudio.playDrop();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVolunteerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeCampaign || submitting) return;
    setSubmitting(true);
    try {
      await submitVolunteerApplication({
        campaignId: activeCampaign.id,
        city: activeCampaign.city,
        fullName: volName,
        email: volEmail,
        availability,
        notes,
      });
      setSubmittedMode("volunteer");
      if (experienceStore.soundEnabled) {
        waterAudio.playDrop();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell
      eyebrow="04 / Campaigns"
      title="Support a cause or step onto the field."
      subtitle="Every Athar campaign is organized for direct impact—either raising funds with zero fees or recruiting verified local volunteers across Morocco."
    >
      {/* Type Filter Tabs + Category Pills */}
      <div className="flex flex-col gap-4 border-b border-[#16103a]/10 pb-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "All Campaigns" },
            { id: "donation", label: "Donation Campaigns" },
            { id: "volunteer", label: "Volunteer Campaigns" },
          ].map((tab) => {
            const active = selectedType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedType(tab.id as "all" | CampaignKind)}
                className={`cursor-pointer rounded-full px-5 py-2.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#5b2ee5] text-white"
                    : "bg-[#f7f7fc] text-[#16103a] hover:bg-[#efe9ff]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-[#16103a] bg-[#16103a] text-white"
                    : "border-[#16103a]/15 bg-white text-[#5d5780] hover:border-[#5b2ee5]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Grid of Donation + Volunteer Campaigns */}
      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredCampaigns.map((camp) => {
          const isSelected = activeCampaign?.id === camp.id;
          const isVolunteer = camp.type === "volunteer";

          return (
            <article
              key={camp.id}
              className={`flex flex-col justify-between overflow-hidden rounded-3xl border bg-white transition ${
                isSelected
                  ? "border-[#ff6b4a] ring-2 ring-[#ff6b4a]/25"
                  : "border-[#16103a]/10 hover:border-[#5b2ee5]/40"
              }`}
            >
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#efe9ff]">
                  <img
                    src={camp.imagePath}
                    alt={camp.imageAlt}
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <span
                    className={`absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-semibold tracking-wider uppercase ${
                      isVolunteer
                        ? "bg-[#5b2ee5] text-white"
                        : "bg-[#ff6b4a] text-[#1a0a05]"
                    }`}
                  >
                    {isVolunteer ? (
                      <>
                        <Users size={11} aria-hidden="true" />
                        <span>Volunteer</span>
                      </>
                    ) : (
                      <>
                        <HeartHandshake size={11} aria-hidden="true" />
                        <span>Donation</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="p-6">
                  <div className="flex items-center justify-between text-xs font-semibold tracking-wider text-[#5b2ee5] uppercase">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} className="text-[#ff6b4a]" aria-hidden="true" />
                      <span>{camp.city}</span>
                    </span>
                    <span className="text-[#5d5780]">{camp.category}</span>
                  </div>
                  <h2 className="mt-2 text-xl font-semibold text-[#16103a]">{camp.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#5d5780]">
                    {camp.description}
                  </p>

                  {/* Metric Bar tailored to Campaign Type */}
                  <div className="mt-5">
                    {isVolunteer ? (
                      <>
                        <div className="flex items-center justify-between text-xs font-medium text-[#16103a]">
                          <span>{camp.volunteersJoined} volunteers joined</span>
                          <span className="text-[#5b2ee5]">
                            Goal {camp.volunteersNeeded} stewards
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#efe9ff]">
                          <div
                            className="h-full rounded-full bg-[#5b2ee5] transition-all duration-500"
                            style={{ width: `${camp.progressPct}%` }}
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs font-medium text-[#16103a]">
                          <span>${camp.raisedAmount.toLocaleString()} raised</span>
                          <span className="text-[#5d5780]">
                            Goal ${camp.goalAmount.toLocaleString()} · {camp.progressPct}%
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#efe9ff]">
                          <div
                            className="h-full rounded-full bg-[#ff6b4a] transition-all duration-500"
                            style={{ width: `${camp.progressPct}%` }}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#16103a]/8 px-6 py-4">
                <span className="text-xs text-[#5d5780]">
                  {isVolunteer
                    ? camp.schedule ?? "Flexible shifts"
                    : "$0 platform fee"}
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectCampaign(camp.id)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-4 py-2 text-xs font-semibold transition ${
                    isSelected
                      ? "bg-[#16103a] text-white"
                      : "bg-[#f7f7fc] text-[#16103a] hover:bg-[#16103a] hover:text-white"
                  }`}
                >
                  <span>
                    {isSelected
                      ? "Selected"
                      : isVolunteer
                        ? "Apply to Join"
                        : "Donate Now"}
                  </span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Interactive Participation Panel (Adapts to Donation or Volunteer Campaign) */}
      {activeCampaign && (
        <div
          ref={supportPanelRef}
          className="mt-14 scroll-mt-28 rounded-3xl border border-[#16103a]/10 bg-[#f7f7fc] p-6 sm:p-10"
        >
          {submittedMode ? (
            <div className="mx-auto max-w-xl py-4 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#efe9ff] text-[#5b2ee5]">
                <CheckCircle2 size={28} aria-hidden="true" />
              </span>
              <h2 className="mt-5 text-3xl font-medium tracking-tight text-[#16103a]">
                {submittedMode === "volunteer"
                  ? `Application received${volName ? `, ${volName}` : ""}`
                  : `Thank you${donorName ? `, ${donorName}` : ""}`}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#5d5780]">
                {submittedMode === "volunteer" ? (
                  <>
                    You applied for <strong>{activeCampaign.title}</strong> in{" "}
                    <strong>{activeCampaign.city}</strong> ({availability}). Our regional
                    coordinator will reach out with dispatch dates.
                  </>
                ) : (
                  <>
                    Your <strong>${finalAmount}</strong> contribution to{" "}
                    <strong>{activeCampaign.title}</strong> ({activeCampaign.city}) has been
                    recorded with zero platform fees.
                  </>
                )}
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setSubmittedMode(null)}
                  className="cursor-pointer rounded-full border border-[#16103a]/20 bg-white px-6 py-3 text-sm font-medium text-[#16103a] transition hover:border-[#5b2ee5]"
                >
                  Back to campaign
                </button>
                <Link
                  to="/"
                  className="rounded-full bg-[#16103a] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#5b2ee5]"
                >
                  Return Home
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold tracking-wider uppercase ${
                    activeCampaign.type === "volunteer"
                      ? "bg-[#5b2ee5] text-white"
                      : "bg-[#ff6b4a] text-[#1a0a05]"
                  }`}
                >
                  {activeCampaign.type === "volunteer"
                    ? "Volunteer Campaign"
                    : "Donation Campaign"}
                </span>
                <h3 className="mt-3 text-2xl font-semibold text-[#16103a]">
                  {activeCampaign.title}
                </h3>
                <p className="mt-1 text-xs font-medium tracking-wider text-[#5b2ee5] uppercase">
                  {activeCampaign.city} · {activeCampaign.category}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#5d5780]">
                  {activeCampaign.description}
                </p>

                <div className="mt-5 overflow-hidden rounded-2xl border border-[#16103a]/10 bg-white">
                  <div className="aspect-[16/9] w-full overflow-hidden bg-[#efe9ff]">
                    <img
                      src={activeCampaign.imagePath}
                      alt={activeCampaign.imageAlt}
                      className="block h-full w-full object-cover object-center"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 p-4 text-xs text-[#16103a]">
                    <span>{activeCampaign.impactNote}</span>
                    {activeCampaign.schedule && (
                      <span className="inline-flex shrink-0 items-center gap-1 font-medium text-[#5b2ee5]">
                        <Calendar size={13} aria-hidden="true" />
                        {activeCampaign.schedule}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {activeCampaign.type === "volunteer" ? (
                <form
                  onSubmit={handleVolunteerSubmit}
                  className="space-y-4 rounded-3xl border border-[#16103a]/10 bg-white p-6 sm:p-8 lg:col-span-7"
                >
                  <div className="border-b border-[#16103a]/10 pb-3">
                    <h4 className="text-lg font-semibold text-[#16103a]">
                      Volunteer for this campaign
                    </h4>
                    <p className="mt-1 text-xs text-[#5d5780]">
                      Join {activeCampaign.volunteersJoined} active volunteers in{" "}
                      {activeCampaign.city} ({activeCampaign.volunteersNeeded - activeCampaign.volunteersJoined}{" "}
                      spots open).
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="vol-name"
                        className="block text-xs font-medium text-[#5d5780]"
                      >
                        Full name
                      </label>
                      <input
                        id="vol-name"
                        type="text"
                        required
                        value={volName}
                        onChange={(e) => setVolName(e.target.value)}
                        placeholder="Youssef Benali"
                        className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#5b2ee5]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="vol-email"
                        className="block text-xs font-medium text-[#5d5780]"
                      >
                        Email address
                      </label>
                      <input
                        id="vol-email"
                        type="email"
                        required
                        value={volEmail}
                        onChange={(e) => setVolEmail(e.target.value)}
                        placeholder="you@example.org"
                        className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#5b2ee5]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="vol-avail"
                      className="block text-xs font-medium text-[#5d5780]"
                    >
                      Availability
                    </label>
                    <select
                      id="vol-avail"
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#5b2ee5]"
                    >
                      <option>Weekends</option>
                      <option>Weekdays</option>
                      <option>4+ hrs / week</option>
                      <option>Monthly dispatches</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="vol-notes"
                      className="block text-xs font-medium text-[#5d5780]"
                    >
                      Skills & notes
                    </label>
                    <textarea
                      id="vol-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="First aid training, Arabic/French fluency, logistics..."
                      className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#5b2ee5]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#5b2ee5] px-7 py-4 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send size={15} aria-hidden="true" />
                    <span>
                      {submitting
                        ? "Submitting application..."
                        : `Apply to Volunteer in ${activeCampaign.city}`}
                    </span>
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={handleDonationSubmit}
                  className="rounded-3xl border border-[#16103a]/10 bg-white p-6 sm:p-8 lg:col-span-7"
                >
                  <div>
                    <label className="block text-xs font-semibold tracking-wider text-[#5d5780] uppercase">
                      Contribution Amount (USD)
                    </label>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {PRESET_AMOUNTS.map((val) => {
                        const selected = !customAmount && amount === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => {
                              setAmount(val);
                              setCustomAmount("");
                            }}
                            className={`cursor-pointer rounded-2xl border py-3 text-base font-semibold transition ${
                              selected
                                ? "border-[#ff6b4a] bg-[#ff6b4a] text-[#1a0a05]"
                                : "border-[#16103a]/12 bg-[#f7f7fc] text-[#16103a] hover:border-[#5b2ee5]"
                            }`}
                          >
                            ${val}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      type="number"
                      min={1}
                      placeholder="Or enter a custom amount..."
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      className="mt-3 w-full rounded-2xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#5b2ee5]"
                    />
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="camp-name"
                        className="block text-xs font-medium text-[#5d5780]"
                      >
                        Full name
                      </label>
                      <input
                        id="camp-name"
                        type="text"
                        required
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        placeholder="Salma Idrissi"
                        className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#5b2ee5]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="camp-email"
                        className="block text-xs font-medium text-[#5d5780]"
                      >
                        Receipt email
                      </label>
                      <input
                        id="camp-email"
                        type="email"
                        required
                        value={donorEmail}
                        onChange={(e) => setDonorEmail(e.target.value)}
                        placeholder="you@example.org"
                        className="mt-1.5 w-full rounded-xl border border-[#16103a]/14 bg-[#f7f7fc] px-4 py-3 text-sm text-[#16103a] outline-none focus:border-[#5b2ee5]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#ff6b4a] px-7 py-4 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <HeartHandshake size={17} aria-hidden="true" />
                    <span>
                      {submitting
                        ? "Recording contribution..."
                        : `Contribute $${finalAmount} to ${activeCampaign.city}`}
                    </span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </PageShell>
  );
}
