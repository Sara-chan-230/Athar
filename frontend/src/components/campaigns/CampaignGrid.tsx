import { useEffect, useRef } from "react";
import gsap from "gsap";
import type { AtlasCampaign } from "../../services/atlasService";
import CampaignCard from "./CampaignCard";

interface CampaignGridProps {
  campaigns: AtlasCampaign[];
  onSelectCampaign: (campaign: AtlasCampaign) => void;
  reducedMotion: boolean;
}

export default function CampaignGrid({
  campaigns,
  onSelectCampaign,
  reducedMotion,
}: CampaignGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = gridRef.current;
    if (!el || reducedMotion) return;
    const cards = el.querySelectorAll("[data-atlas-card]");
    if (cards.length === 0) return;

    gsap.fromTo(
      cards,
      { y: 24, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.45,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "transform,opacity",
      },
    );
  }, [campaigns, reducedMotion]);

  if (campaigns.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-lg font-medium text-[#12102B]">
          No campaigns match your current filters.
        </p>
        <p className="mt-2 text-sm text-[#5d5780]">
          Try clearing your search query or selecting another category.
        </p>
      </div>
    );
  }

  const [lead, ...rest] = campaigns;

  return (
    <div ref={gridRef} className="mt-10 space-y-8">
      {/* Asymmetric Editorial Lead Panel */}
      {lead && (
        <CampaignCard
          campaign={lead}
          variant="large"
          onSelect={onSelectCampaign}
        />
      )}

      {/* Editorial Asymmetric Grid: 2-col medium + 3-col supporting */}
      {rest.length > 0 && (
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {rest.map((camp, idx) => (
            <div
              key={camp.id}
              className={idx === 0 && rest.length >= 3 ? "md:col-span-2 lg:col-span-2" : ""}
            >
              <CampaignCard
                campaign={camp}
                variant={idx === 0 && rest.length >= 3 ? "medium" : "compact"}
                onSelect={onSelectCampaign}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
