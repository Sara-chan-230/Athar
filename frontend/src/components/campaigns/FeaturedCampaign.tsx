import { ArrowUpRight, MapPin } from "lucide-react";
import type { AtlasCampaign } from "../../services/atlasService";
import { useAuthUser } from "../../hooks/useAuthUser";

interface FeaturedCampaignProps {
  campaign: AtlasCampaign;
  onSelect: (campaign: AtlasCampaign) => void;
}

export default function FeaturedCampaign({
  campaign,
  onSelect,
}: FeaturedCampaignProps) {
  const isDonation = campaign.type === "donation";
  const isBeneficiary = useAuthUser()?.role === "beneficiary";

  return (
    <section
      id="featured-story"
      className="bg-[#f7f7fc] px-[5vw] py-20 text-[#12102B] sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <p className="text-[11px] font-semibold tracking-[0.2em] text-[#5B4BDB] uppercase">
          02 / Featured Story
        </p>

        <div className="mt-8 grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <div
            data-atlas-reveal
            className="aspect-[4/3] w-full overflow-hidden rounded-[32px] bg-[#12102B] lg:col-span-7"
          >
            <img
              data-featured-img
              src={campaign.cover_image}
              alt={campaign.title}
              className="block h-full w-full object-cover object-center will-change-transform"
            />
          </div>

          <div data-featured-copy className="lg:col-span-5">
            <div className="flex items-center gap-3 text-xs font-semibold tracking-wider uppercase">
              <span className="text-[#5B4BDB]">{campaign.category.name}</span>
              <span className="text-[#5d5780]">·</span>
              <span className="inline-flex items-center gap-1 text-[#5d5780]">
                <MapPin size={12} className="text-[#FF6B4A]" aria-hidden="true" />
                {campaign.city}
              </span>
            </div>

            <h2 className="mt-4 text-[clamp(32px,4.2vw,54px)] leading-[1.06] font-medium tracking-[-0.03em] text-[#12102B]">
              {campaign.title}
            </h2>

            <p className="mt-4 text-base leading-relaxed text-[#5d5780]">
              {campaign.description}
            </p>

            {isDonation ? (
              <div className="mt-6 rounded-2xl border border-[#12102B]/10 bg-white p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#12102B]">
                  <span>
                    {(campaign.collected_amount ?? 0).toLocaleString()} {campaign.currency}{" "}
                    collected
                  </span>
                  <span className="text-[#FF6B4A]">{campaign.progress_pct}%</span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#FF6B4A]/15">
                  <div
                    className="h-full rounded-full bg-[#FF6B4A]"
                    style={{ width: `${campaign.progress_pct ?? 0}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[#5d5780]">
                  Goal: {(campaign.goal_amount ?? 0).toLocaleString()} {campaign.currency}
                </p>
                {(campaign.demo_donation_count ?? 0) > 0 && (
                  <p className="mt-1 text-[10px] leading-relaxed text-[#746e87]">
                    Includes local demo submissions · no money transferred
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-[#5B4BDB]/20 bg-white p-5 text-xs text-[#5d5780]">
                <p className="font-semibold text-[#5B4BDB]">
                  {campaign.sessions.length} open volunteering sessions
                </p>
                <p className="mt-1">{campaign.requirements}</p>
              </div>
            )}

            {isBeneficiary && isDonation ? (
              <p
                role="note"
                className="mt-7 rounded-2xl border border-[#FF6B4A]/25 bg-white px-5 py-4 text-sm leading-relaxed text-[#5d5780]"
              >
                Beneficiary accounts cannot donate to campaigns, but you can still explore
                this campaign and its progress.
              </p>
            ) : (
              <button
                type="button"
                onClick={() => onSelect(campaign)}
                className="mt-7 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FF6B4A] px-7 py-3.5 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105"
              >
                <span>
                  {isDonation ? "Support this campaign" : "Explore volunteering details"}
                </span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
