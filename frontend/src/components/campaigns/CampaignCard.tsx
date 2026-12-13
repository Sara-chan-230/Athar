import { ArrowUpRight, Calendar, MapPin, ShieldCheck, Users } from "lucide-react";
import { formatShortDate, type AtlasCampaign } from "../../services/atlasService";

interface CampaignCardProps {
  campaign: AtlasCampaign;
  variant?: "large" | "medium" | "compact";
  onSelect: (campaign: AtlasCampaign) => void;
}

export default function CampaignCard({
  campaign,
  variant = "medium",
  onSelect,
}: CampaignCardProps) {
  const isDonation = campaign.type === "donation";
  const nextSession = campaign.sessions[0];
  const totalCapacity = campaign.sessions.reduce((sum, s) => sum + s.capacity, 0);

  return (
    <article
      data-atlas-card
      onClick={() => onSelect(campaign)}
      className={`group flex cursor-pointer flex-col justify-between overflow-hidden rounded-[26px] border border-[#12102B]/10 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#5B4BDB]/40 hover:shadow-[0_24px_60px_-20px_rgba(18,16,43,0.16)] ${
        variant === "large" ? "lg:grid lg:grid-cols-12" : ""
      }`}
    >
      {/* Documentary Cover Image */}
      <div
        className={`relative overflow-hidden bg-[#f7f7fc] ${
          variant === "large"
            ? "aspect-[16/10] lg:col-span-7 lg:aspect-auto lg:h-full"
            : variant === "compact"
              ? "aspect-[16/9]"
              : "aspect-[16/10]"
        }`}
      >
        <img
          src={campaign.cover_image}
          alt={campaign.title}
          className="block h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
        />
        <span
          className={`absolute top-4 left-4 rounded-full px-3 py-1 text-[10px] font-semibold tracking-wider uppercase ${
            isDonation
              ? "bg-[#FF6B4A] text-[#1a0a05]"
              : "bg-[#5B4BDB] text-white"
          }`}
        >
          {isDonation ? "Donation" : "Volunteering"}
        </span>
      </div>

      {/* Editorial Body */}
      <div
        className={`flex flex-1 flex-col justify-between p-6 ${
          variant === "large" ? "lg:col-span-5 lg:p-8" : ""
        }`}
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold tracking-wider text-[#5d5780] uppercase">
            <span className="text-[#5B4BDB]">{campaign.category.name}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin size={11} className="text-[#FF6B4A]" aria-hidden="true" />
              {campaign.city}
            </span>
          </div>

          <h3
            className={`mt-2.5 font-medium tracking-[-0.02em] text-[#12102B] transition-colors group-hover:text-[#5B4BDB] ${
              variant === "large"
                ? "text-2xl leading-[1.15] sm:text-3xl"
                : "text-xl leading-snug"
            }`}
          >
            {campaign.title}
          </h3>

          <p className="mt-2.5 text-sm leading-relaxed text-[#5d5780]">
            {campaign.summary}
          </p>
        </div>

        {/* Conditional Rendering: Donation (Coral) vs Volunteering (Purple) */}
        <div className="mt-6 border-t border-[#12102B]/8 pt-4">
          {isDonation ? (
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#12102B]">
                <span>
                  {(campaign.collected_amount ?? 0).toLocaleString()} {campaign.currency}
                </span>
                <span className="text-[#5d5780]">
                  Goal {(campaign.goal_amount ?? 0).toLocaleString()} {campaign.currency} ·{" "}
                  {campaign.progress_pct}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#FF6B4A]/15">
                <div
                  className="h-full rounded-full bg-[#FF6B4A] transition-all duration-500"
                  style={{ width: `${campaign.progress_pct ?? 0}%` }}
                />
              </div>
              {(campaign.demo_donation_count ?? 0) > 0 && (
                <p className="mt-2 text-[10px] leading-relaxed text-[#746e87]">
                  Includes local demo submissions · no money transferred
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-1.5 text-xs text-[#5d5780]">
              <div className="flex items-center justify-between font-medium text-[#12102B]">
                <span className="inline-flex items-center gap-1.5 text-[#5B4BDB]">
                  <Users size={13} aria-hidden="true" />
                  {campaign.sessions.length}{" "}
                  {campaign.sessions.length === 1 ? "session" : "sessions"} ·{" "}
                  {totalCapacity} capacity
                </span>
                {campaign.requires_approval && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#5d5780]">
                    <ShieldCheck size={12} className="text-[#5B4BDB]" aria-hidden="true" />
                    Approval
                  </span>
                )}
              </div>
              {nextSession && (
                <p className="inline-flex items-center gap-1.5 text-[11px]">
                  <Calendar size={11} className="text-[#5B4BDB]" aria-hidden="true" />
                  Next: {formatShortDate(nextSession.starts_at)} · {nextSession.location}
                </p>
              )}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="text-[#5d5780]">
              Ends {formatShortDate(campaign.ends_at)}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#12102B] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-[#5B4BDB]">
              <span>View details</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
