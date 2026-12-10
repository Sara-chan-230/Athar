import { useMemo, useState } from "react";
import { ArrowUpRight, MapPin, RotateCcw } from "lucide-react";
import type { AtlasCampaign } from "../../services/atlasService";
import { isWebGLAvailable, WebGLErrorBoundary } from "../../utils/webgl";
import RegionalAtlasMap3D from "./RegionalAtlasMap3D";

interface CampaignLocationExplorerProps {
  campaigns: AtlasCampaign[];
  onSelectCampaign: (campaign: AtlasCampaign) => void;
  reducedMotion?: boolean;
}

export default function CampaignLocationExplorer({
  campaigns,
  onSelectCampaign,
  reducedMotion = false,
}: CampaignLocationExplorerProps) {
  const cities = useMemo(() => {
    const map = new Map<string, AtlasCampaign[]>();
    campaigns.forEach((c) => {
      const list = map.get(c.city) ?? [];
      list.push(c);
      map.set(c.city, list);
    });
    return Array.from(map.entries()).map(([city, list]) => ({
      city,
      campaigns: list,
      count: list.length,
      coords: list[0].mapCoords,
      hasDonation: list.some((c) => c.type === "donation"),
    }));
  }, [campaigns]);

  // null = overview of all Morocco; selecting any city smoothly zooms camera onto that city!
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [webglSupported] = useState(() => isWebGLAvailable());
  const [mapFailed, setMapFailed] = useState(false);

  const visibleCampaigns = useMemo(() => {
    if (!selectedCity) return campaigns.slice(0, 4);
    return cities.find((g) => g.city === selectedCity)?.campaigns ?? [];
  }, [selectedCity, campaigns, cities]);

  return (
    <section
      id="location-explorer"
      className="bg-white px-[5vw] py-20 text-[#12102B] sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div
          data-loc-head
          className="flex flex-col justify-between gap-6 md:flex-row md:items-end"
        >
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#5B4BDB] uppercase">
              03 / Regional Distribution
            </p>
            <h2 className="mt-3 text-[clamp(30px,4.4vw,56px)] leading-[1.06] font-medium tracking-[-0.03em] text-[#12102B]">
              Initiatives across Moroccan cities.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#5d5780]">
            Select any city on the 3D relief map or city selector to zoom directly into
            its active regional campaigns.
          </p>
        </div>

        {/* City Selector Bar (above map for instant zoom control) */}
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCity(null)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition ${
              selectedCity === null
                ? "border-[#12102B] bg-[#12102B] text-white"
                : "border-[#12102B]/15 bg-[#f7f7fc] text-[#12102B] hover:border-[#5B4BDB]"
            }`}
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>All Morocco</span>
          </button>

          {cities.map((group) => {
            const active = group.city === selectedCity;
            return (
              <button
                key={group.city}
                type="button"
                onClick={() => setSelectedCity(group.city)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition ${
                  active
                    ? "border-[#FF6B4A] bg-[#FF6B4A] text-[#1a0a05]"
                    : "border-[#12102B]/15 bg-white text-[#5d5780] hover:border-[#5B4BDB] hover:text-[#12102B]"
                }`}
              >
                <MapPin size={12} aria-hidden="true" />
                <span>{group.city}</span>
                <span className="opacity-70">({group.count})</span>
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid items-start gap-10 lg:grid-cols-12">
          {/* Interactive 3D Zoomable Relief Map (like Home page) */}
          <div
            data-loc-map
            className="relative h-[400px] w-full overflow-hidden rounded-[28px] border border-[#12102B]/10 bg-[#12102B] sm:h-[460px] lg:col-span-7"
          >
            {webglSupported && !mapFailed ? (
              <WebGLErrorBoundary fallback={null} onError={() => setMapFailed(true)}>
                <RegionalAtlasMap3D
                  cities={cities}
                  selectedCity={selectedCity}
                  onSelectCity={setSelectedCity}
                  reducedMotion={reducedMotion}
                />
              </WebGLErrorBoundary>
            ) : (
              <div className="flex h-full items-center justify-center p-6 text-sm text-[#a9a3d6]">
                Select a city above to filter campaigns by location.
              </div>
            )}

            <div className="pointer-events-none absolute top-4 left-5 z-20 rounded-full border border-white/15 bg-[#12102B]/75 px-3.5 py-1 text-[11px] font-medium text-[#d4cff0] backdrop-blur-md">
              {selectedCity ? `Zoomed: ${selectedCity}` : "Overview · Click a city to zoom"}
            </div>
          </div>

          {/* Active Campaigns Preview List for Selected City */}
          <div data-loc-list className="space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#12102B]/10 pb-3">
              <p className="text-xs font-semibold tracking-wider text-[#5B4BDB] uppercase">
                {selectedCity ? `Active in ${selectedCity}` : "Featured Regional Hubs"}
              </p>
              {selectedCity && (
                <button
                  type="button"
                  onClick={() => setSelectedCity(null)}
                  className="cursor-pointer text-xs font-medium text-[#5d5780] hover:text-[#12102B]"
                >
                  Reset zoom
                </button>
              )}
            </div>

            {visibleCampaigns.map((camp) => (
              <button
                key={camp.id}
                type="button"
                onClick={() => onSelectCampaign(camp)}
                className="group flex w-full cursor-pointer items-center gap-4 rounded-2xl border border-[#12102B]/10 bg-[#f7f7fc] p-3.5 text-left transition hover:border-[#5B4BDB]/45 hover:bg-white"
              >
                <div className="aspect-square w-20 shrink-0 overflow-hidden rounded-xl bg-white">
                  <img
                    src={camp.cover_image}
                    alt={camp.title}
                    className="block h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span
                    className={`text-[10px] font-semibold tracking-wider uppercase ${
                      camp.type === "donation" ? "text-[#FF6B4A]" : "text-[#5B4BDB]"
                    }`}
                  >
                    {camp.city} · {camp.category.name}
                  </span>
                  <h3 className="mt-0.5 truncate text-base font-semibold text-[#12102B] group-hover:text-[#5B4BDB]">
                    {camp.title}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-xs text-[#5d5780]">
                    {camp.summary}
                  </p>
                </div>
                <ArrowUpRight
                  size={16}
                  className="shrink-0 text-[#5d5780] transition group-hover:text-[#5B4BDB]"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
