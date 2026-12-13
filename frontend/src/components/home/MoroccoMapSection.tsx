import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ArrowUpRight, X } from "lucide-react";
import type { Campaign } from "../../services/campaignsService";
import { fetchLiveAtlasCampaigns, getAtlasCampaigns, type AtlasCampaign } from "../../services/atlasService";
import { getMoroccoMapLocation } from "../../services/moroccoCitiesService";
import MoroccoContourMap3D from "../scene/MoroccoContourMap3D";
import { WebGLErrorBoundary } from "../../utils/webgl";

interface MoroccoMapSectionProps {
  showFallback: boolean;
  reducedMotion: boolean;
}

export default function MoroccoMapSection({
  showFallback,
  reducedMotion,
}: MoroccoMapSectionProps) {
  const [atlasCampaigns, setAtlasCampaigns] = useState<AtlasCampaign[]>(() => getAtlasCampaigns());

  useEffect(() => {
    let active = true;
    void fetchLiveAtlasCampaigns().then((live) => {
      if (active && live.length > 0) setAtlasCampaigns(live);
    });
    return () => {
      active = false;
    };
  }, []);

  const mapCampaigns = useMemo<Campaign[]>(() => {
    const latestCampaigns = [...atlasCampaigns]
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .slice(0, 6);

    return latestCampaigns.map((campaign) => {
      const location = getMoroccoMapLocation(campaign.city) ?? {
        city: campaign.city,
        mapX: 0.1,
        mapZ: 0.15,
        latitude: 31.63,
        longitude: -7.98,
      };

      const isVolunteer = campaign.type === "volunteering";
      const volunteersJoined = campaign.sessions.reduce(
        (total, session) => total + session.participations_count,
        0,
      );
      const volunteersNeeded = campaign.sessions.reduce(
        (total, session) => total + session.capacity,
        0,
      );

      return {
        id: String(campaign.id),
        type: isVolunteer ? "volunteer" : "donation",
        city: campaign.city,
        countryLabel: `MOROCCO · ${campaign.city.toUpperCase()}`,
        category: campaign.category.name,
        title: campaign.title,
        description: campaign.description,
        progressPct: campaign.progress_pct ?? 0,
        raisedAmount: campaign.collected_amount ?? 0,
        demoDonationCount: campaign.demo_donation_count ?? 0,
        goalAmount: campaign.goal_amount ?? 0,
        volunteersJoined,
        volunteersNeeded,
        imagePath: campaign.cover_image,
        imageAlt: campaign.title,
        showOnMap: true,
        mapX: location.mapX,
        mapZ: location.mapZ,
        elevationLabel: `${location.latitude.toFixed(2)}° N · ${Math.abs(location.longitude).toFixed(2)}° W`,
        impactNote: campaign.summary,
      };
    });
  }, [atlasCampaigns]);
  const [activeSpotId, setActiveSpotId] = useState<string | null>(null);
  const [cardCoords, setCardCoords] = useState<{ left: number; top: number } | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [mapFailed, setMapFailed] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const mapStageRef = useRef<HTMLDivElement>(null);
  const pinRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hoverCardRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const activeSpot = activeSpotId
    ? mapCampaigns.find((c) => c.id === activeSpotId) ?? null
    : null;

  // Compute viewport-elastic coordinates so the full card always fits cleanly inside the visible screen
  const computeCardPosition = useCallback(
    (spotId: string) => {
      if (typeof window === "undefined") return;
      const idx = mapCampaigns.findIndex((c) => c.id === spotId);
      const pinEl = idx >= 0 ? pinRefs.current[idx] : null;
      if (!pinEl) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pRect = pinEl.getBoundingClientRect();
      const pinX = pRect.left + pRect.width * 0.5;
      const pinY = pRect.top + pRect.height * 0.5;

      const cardW = hoverCardRef.current?.offsetWidth || Math.min(348, vw - 32);
      const cardH = hoverCardRef.current?.offsetHeight || 420;
      const gap = 26;

      // Horizontal flip & viewport clamp
      const safeLeft = 16;
      const safeRight = Math.max(safeLeft, vw - cardW - 16);
      const placeRight = pinX + gap + cardW <= vw - 20;
      const rawLeft = placeRight ? pinX + gap : pinX - gap - cardW;
      const left = Math.max(safeLeft, Math.min(rawLeft, safeRight));

      // Vertical elastic clamp: keep strictly below fixed top header (88px) and above bottom viewport edge (16px)
      const safeTop = 88;
      const safeBottom = Math.max(safeTop, vh - cardH - 16);
      const rawTop = pinY - cardH * 0.44;
      const top = Math.max(safeTop, Math.min(rawTop, safeBottom));

      setCardCoords({ left, top });
    },
    [mapCampaigns],
  );

  useLayoutEffect(() => {
    if (activeSpotId) {
      computeCardPosition(activeSpotId);
    }
  }, [activeSpotId, computeCardPosition]);

  // Keep open card elastically anchored inside the viewport if user scrolls or resizes
  useEffect(() => {
    if (!activeSpotId) return;
    const syncPosition = () => computeCardPosition(activeSpotId);
    window.addEventListener("scroll", syncPosition, { passive: true });
    window.addEventListener("resize", syncPosition, { passive: true });
    return () => {
      window.removeEventListener("scroll", syncPosition);
      window.removeEventListener("resize", syncPosition);
    };
  }, [activeSpotId, computeCardPosition]);

  const openSpot = (id: string) => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (activeSpotId !== id) {
      setBurstKey((k) => k + 1);
    }
    setActiveSpotId(id);
    computeCardPosition(id);
  };

  const scheduleClose = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setActiveSpotId(null);
    }, 180);
  };

  const cancelClose = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-map-head]", {
        y: 34,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start: "top 82%",
          once: true,
        },
      });

      gsap.from("[data-map-pin-btn]", {
        scale: 0.45,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "back.out(1.7)",
        scrollTrigger: {
          trigger: mapStageRef.current ?? el,
          start: "top 75%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [reducedMotion]);

  useEffect(() => {
    const card = hoverCardRef.current;
    if (!card || !activeSpot || reducedMotion) return;

    gsap.fromTo(
      card,
      { y: 14, scale: 0.9, opacity: 0 },
      { y: 0, scale: 1, opacity: 1, duration: 0.48, ease: "elastic.out(1, 0.72)" },
    );
  }, [activeSpot, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="map-s"
      className="relative bg-[#0b0820] pt-20 pb-24 text-[#f4f1ff] sm:pt-28 sm:pb-32"
    >
      {/* Clear Editorial Section Title & Copy cleanly above the open map stage */}
      <div className="mx-auto max-w-7xl px-[5vw]">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div data-map-head>
            <div className="text-[12px] tracking-[0.2em] text-[#a9a3d6] uppercase">
              02 / Field Map
            </div>
            <h2 className="mt-3 text-[clamp(34px,5.4vw,72px)] leading-[1.02] font-medium tracking-[-0.04em] text-white">
              Campaigns across Morocco.
            </h2>
          </div>

          <div data-map-head className="max-w-md space-y-3">
            <p className="text-sm leading-relaxed text-[#a9a3d6] sm:text-base">
              Hover any city marker on the sculpted relief map to inspect live donation
              drives or active field volunteer dispatches.
            </p>
            <div className="flex flex-wrap items-center gap-5 text-xs text-[#d4cff0]">
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff6b4a]" />
                <span>Donation Campaign</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#8b73ff]" />
                <span>Volunteer Campaign</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width Open Relief Stage */}
      <div
        ref={mapStageRef}
        className="relative mt-10 h-[560px] w-full sm:h-[640px] lg:h-[680px]"
      >
        <div className="absolute inset-0 overflow-hidden">
          {!showFallback && !mapFailed ? (
            <WebGLErrorBoundary fallback={null} onError={() => setMapFailed(true)}>
              <MoroccoContourMap3D
                campaigns={mapCampaigns}
                activeId={activeSpotId}
                burstKey={burstKey}
                pinRefs={pinRefs}
                onHoverSpot={openSpot}
                onLeaveSpot={scheduleClose}
              />
            </WebGLErrorBoundary>
          ) : (
            <div
              className="absolute inset-0 opacity-45"
              style={{
                background:
                  "repeating-radial-gradient(circle at 46% 48%, transparent 0 22px, rgba(139,115,255,0.22) 23px 24px)",
              }}
            />
          )}
        </div>

        {/* Spaced Overhead City Dots + Labels */}
        <div className="pointer-events-none absolute inset-0 z-20">
          {mapCampaigns.map((spot, idx) => {
            const isSelected = spot.id === activeSpotId;
            const isVolunteer = spot.type === "volunteer";
            const dotColor = isVolunteer ? "bg-[#8b73ff]" : "bg-[#ff6b4a]";
            const fallbackLeft = `${Math.max(14, Math.min(84, 50 + spot.mapX * 8))}%`;
            const fallbackTop = `${Math.max(18, Math.min(80, 50 + spot.mapZ * 14))}%`;

            return (
              <div
                key={spot.id}
                ref={(el) => {
                  pinRefs.current[idx] = el;
                }}
                style={{ left: fallbackLeft, top: fallbackTop }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
              >
                <button
                  type="button"
                  data-map-pin-btn
                  data-cursor-hover
                  onMouseEnter={() => openSpot(spot.id)}
                  onPointerEnter={() => openSpot(spot.id)}
                  onMouseLeave={scheduleClose}
                  onFocus={() => openSpot(spot.id)}
                  onClick={() => openSpot(spot.id)}
                  aria-label={`Inspect campaign in ${spot.city}`}
                  className="group relative flex cursor-pointer items-center gap-2.5 px-4 py-3"
                >
                  <span className="relative flex items-center justify-center">
                    <span
                      className={`pin-halo absolute h-8 w-8 rounded-full ${
                        isSelected
                          ? "bg-white/55"
                          : isVolunteer
                            ? "bg-[#8b73ff]/30"
                            : "bg-[#ff6b4a]/30"
                      }`}
                    />
                    <span
                      className={`relative block rounded-full transition-all duration-200 ${
                        isSelected
                          ? "h-4 w-4 scale-115 bg-white shadow-[0_0_22px_rgba(255,255,255,0.95)]"
                          : `h-3 w-3 ${dotColor} group-hover:scale-125 group-hover:bg-white`
                      }`}
                    />
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs tracking-tight whitespace-nowrap transition-all duration-200 sm:text-sm ${
                      isSelected
                        ? "bg-white font-semibold text-[#111116] shadow-lg"
                        : "bg-[#0b0820]/80 font-medium text-[#e7e4fb] backdrop-blur-sm group-hover:bg-white group-hover:text-[#111116]"
                    }`}
                  >
                    {spot.city}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Elastic Viewport-Clamped Campaign Card (Never clips off top or bottom regardless of scroll position) */}
        {activeSpot && (
          <div
            ref={hoverCardRef}
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
            style={
              cardCoords && typeof window !== "undefined" && window.innerWidth >= 768
                ? { left: `${cardCoords.left}px`, top: `${cardCoords.top}px` }
                : undefined
            }
            className="fixed right-4 bottom-4 left-4 z-[35] max-h-[calc(100vh-104px)] overflow-y-auto rounded-[22px] shadow-[0_32px_90px_-14px_rgba(0,0,0,0.95)] transition-[left,top] duration-200 ease-out md:right-auto md:bottom-auto md:w-[348px]"
          >
            <article className="overflow-hidden rounded-[22px] bg-white p-2.5 text-[#111116]">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[14px] bg-[#efe9ff]">
                <img
                  src={activeSpot.imagePath}
                  alt={activeSpot.imageAlt}
                  className="block h-full w-full object-cover object-center"
                />
                <button
                  type="button"
                  onClick={() => setActiveSpotId(null)}
                  aria-label="Close campaign card"
                  className="absolute top-2.5 right-2.5 grid size-7 cursor-pointer place-items-center rounded-full bg-white/90 text-[#111116] shadow md:hidden"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>

              <div className="px-2.5 pt-3 pb-2">
                <p className="text-[11px] font-semibold tracking-[0.12em] text-[#6d6a7c] uppercase">
                  {activeSpot.countryLabel} ·{" "}
                  {activeSpot.type === "volunteer" ? "Volunteer Campaign" : "Donation Campaign"}
                </p>

                <Link
                  to={`/campaigns?id=${encodeURIComponent(activeSpot.id)}`}
                  data-cursor-hover
                  className="mt-1.5 block text-[22px] leading-[1.15] font-semibold tracking-[-0.02em] text-[#111116] underline decoration-2 underline-offset-4 transition hover:text-[#5b2ee5]"
                >
                  {activeSpot.title}
                </Link>

                <p className="mt-2.5 text-xs leading-relaxed text-[#524f63]">
                  {activeSpot.description}
                </p>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-black/10 pt-3">
                  <span className="text-xs font-medium text-[#524f63]">
                    {activeSpot.type === "volunteer"
                      ? `${activeSpot.volunteersNeeded - activeSpot.volunteersJoined} volunteer spots open`
                      : `${activeSpot.progressPct}% funded`}
                  </span>
                  <Link
                    to={`/campaigns?id=${encodeURIComponent(activeSpot.id)}`}
                    data-cursor-hover
                    className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold transition hover:brightness-105 ${
                      activeSpot.type === "volunteer"
                        ? "bg-[#5b2ee5] text-white"
                        : "bg-[#ff6b4a] text-[#1a0a05]"
                    }`}
                  >
                    <span>
                      {activeSpot.type === "volunteer" ? "Apply to Join" : "Back Campaign"}
                    </span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </Link>
                </div>
                {activeSpot.type === "donation" && (activeSpot.demoDonationCount ?? 0) > 0 && (
                  <p className="mt-2 text-[10px] leading-relaxed text-[#746e87]">
                    Includes local academic demo submissions · no money transferred
                  </p>
                )}
              </div>
            </article>
          </div>
        )}
      </div>
    </section>
  );
}
