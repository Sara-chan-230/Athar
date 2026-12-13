import type { AtlasCampaign } from "../../services/atlasService";
import { getAtlasStats } from "../../services/atlasService";

interface CampaignOverviewProps {
  campaigns: AtlasCampaign[];
}

export default function CampaignOverview({ campaigns }: CampaignOverviewProps) {
  const stats = getAtlasStats(campaigns);

  const items = [
    {
      label: "Active campaigns",
      value: stats.activeCount,
      suffix: "",
      note: "Verified initiatives currently open across Morocco.",
    },
    {
      label: "Total amount collected",
      value: stats.totalCollectedMad,
      suffix: " MAD",
      note: "Direct community contributions recorded in local currency.",
      demoNote: stats.demoCollectedMad > 0
        ? `Includes ${stats.demoCollectedMad.toLocaleString()} MAD in local academic demo submissions. No real money was transferred.`
        : undefined,
    },
    {
      label: "Volunteer opportunities",
      value: stats.volunteerSessionsCount,
      suffix: "",
      note: "Scheduled field sessions open for helper participation.",
    },
    {
      label: "Moroccan cities represented",
      value: stats.citiesCount,
      suffix: "",
      note: "Regional hubs from Tangier in the north to Dakhla in the south.",
    },
  ];

  return (
    <section
      id="atlas-overview"
      className="border-y border-[#12102B]/10 bg-[#f7f7fc] px-[5vw] py-16 text-[#12102B] sm:py-24"
    >
      <div className="mx-auto max-w-7xl">
        <div data-overview-head className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#5B4BDB] uppercase">
            01 / Campaign Overview
          </p>
          <h2 className="mt-3 text-[clamp(30px,4.2vw,52px)] leading-[1.06] font-medium tracking-[-0.03em] text-[#12102B]">
            Real actions. Real people. Real change.
          </h2>
        </div>

        <div
          data-overview-line
          className="mt-12 h-px w-full origin-left bg-[#12102B]/15"
        />

        <div className="grid divide-y divide-[#12102B]/10 sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.label}
              data-overview-col
              className="py-6 sm:px-6 first:sm:pl-0 last:sm:pr-0"
            >
              <div className="text-[clamp(34px,3.6vw,48px)] leading-none font-medium tracking-[-0.03em] text-[#12102B] tabular-nums">
                <span data-atlas-counter={item.value}>
                  {item.value.toLocaleString()}
                </span>
                <span className="text-xl font-semibold text-[#FF6B4A]">{item.suffix}</span>
              </div>
              <p className="mt-2.5 text-xs font-semibold tracking-wider text-[#5B4BDB] uppercase">
                {item.label}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5d5780]">{item.note}</p>
              {item.demoNote && (
                <p className="mt-1.5 text-[10px] leading-relaxed text-[#746e87]">{item.demoNote}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
