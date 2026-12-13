import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import CampaignClosingCTA from "../components/campaigns/CampaignClosingCTA";
import CampaignDetails from "../components/campaigns/CampaignDetails";
import CampaignFilters, { type SortOption } from "../components/campaigns/CampaignFilters";
import CampaignGrid from "../components/campaigns/CampaignGrid";
import CampaignHero from "../components/campaigns/CampaignHero";
import CampaignLocationExplorer from "../components/campaigns/CampaignLocationExplorer";
import CampaignOverview from "../components/campaigns/CampaignOverview";
import FeaturedCampaign from "../components/campaigns/FeaturedCampaign";
import CustomCursor from "../components/ui/CustomCursor";
import Header from "../components/ui/Header";
import { PageLoader } from "../components/ui/LoadingSpinner";
import {
  fetchLiveAtlasCampaigns,
  type AtlasCampaign,
  type AtlasCampaignType,
} from "../services/atlasService";

gsap.registerPlugin(ScrollTrigger);

export default function CampaignsPage() {
  const [searchParams] = useSearchParams();
  const rootRef = useRef<HTMLDivElement>(null);

  const [allCampaigns, setAllCampaigns] = useState<AtlasCampaign[]>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(true);
  const [campaignsError, setCampaignsError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const categories = useMemo(
    () => [...new Map(allCampaigns.map((campaign) => [campaign.category_id, campaign.category])).values()],
    [allCampaigns],
  );

  useEffect(() => {
    let active = true;
    setCampaignsLoading(true);
    setCampaignsError(null);
    void fetchLiveAtlasCampaigns(false)
      .then((campaigns) => {
        if (active) setAllCampaigns(campaigns);
      })
      .catch((error: unknown) => {
        if (active) {
          setAllCampaigns([]);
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
  }, [reloadToken]);

  const initialTypeParam = searchParams.get("type");
  const [selectedType, setSelectedType] = useState<"all" | AtlasCampaignType>(
    initialTypeParam === "donation" || initialTypeParam === "volunteering"
      ? initialTypeParam
      : "all",
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [activeCampaign, setActiveCampaign] = useState<AtlasCampaign | null>(null);

  useEffect(() => {
    const idParam = searchParams.get("id");
    if (idParam) {
      setActiveCampaign(
        allCampaigns.find((campaign) => String(campaign.id) === idParam || campaign.slug === idParam) ?? null,
      );
      return;
    }
    const cityParam = searchParams.get("city");
    if (cityParam) {
      setActiveCampaign(
        allCampaigns.find((campaign) => campaign.city.toLowerCase() === cityParam.toLowerCase()) ?? null,
      );
      return;
    }
    setActiveCampaign(null);
  }, [allCampaigns, searchParams]);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const filteredCampaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allCampaigns.filter((c) => {
      if (selectedType !== "all" && c.type !== selectedType) return false;
      if (selectedCategoryId !== "all" && c.category_id !== selectedCategoryId) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.city.toLowerCase().includes(q) &&
        !c.summary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === "ending_soon") {
        return new Date(a.ends_at).getTime() - new Date(b.ends_at).getTime();
      }
      if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [allCampaigns, selectedType, selectedCategoryId, searchQuery, sortBy]);

  const featuredCampaign = useMemo(
    () => allCampaigns.find((c) => c.is_featured) ?? allCampaigns[0],
    [allCampaigns],
  );

  useEffect(() => {
    if (reducedMotion || !rootRef.current) return;
    const ctx = gsap.context(() => {
      // 1. Hero staggered text entrance + subtle scroll parallax
      gsap.from("[data-atlas-hero]", {
        y: 28,
        opacity: 0,
        duration: 0.78,
        stagger: 0.08,
        ease: "power3.out",
      });

      gsap.to("#hero-copy-col", {
        y: -48,
        opacity: 0.25,
        ease: "none",
        scrollTrigger: {
          trigger: "#campaigns-hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      gsap.to("#hero-visual-col", {
        y: -24,
        scale: 0.94,
        ease: "none",
        scrollTrigger: {
          trigger: "#campaigns-hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      // 2. Overview section hairline draw + column stagger + counters
      gsap.from("[data-overview-head]", {
        y: 26,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#atlas-overview",
          start: "top 82%",
          once: true,
        },
      });

      gsap.fromTo(
        "[data-overview-line]",
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "#atlas-overview",
            start: "top 80%",
            once: true,
          },
        },
      );

      gsap.from("[data-overview-col]", {
        y: 28,
        opacity: 0,
        duration: 0.65,
        stagger: 0.09,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#atlas-overview",
          start: "top 78%",
          once: true,
        },
      });

      gsap.utils.toArray<HTMLElement>("[data-atlas-counter]").forEach((el) => {
        const target = Number(el.dataset.atlasCounter || 0);
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target,
          duration: 1.5,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
          onUpdate: () => {
            el.textContent = Math.round(obj.val).toLocaleString();
          },
        });
      });

      // 3. Discovery filter header reveal
      gsap.from("#campaign-discovery", {
        y: 26,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#campaign-discovery",
          start: "top 86%",
          once: true,
        },
      });

      // 4. Featured campaign editorial clip + image Ken Burns + right-to-left copy glide
      gsap.fromTo(
        "[data-atlas-reveal]",
        { clipPath: "inset(10% 0% 10% 0% round 32px)", scale: 0.96 },
        {
          clipPath: "inset(0% 0% 0% 0% round 32px)",
          scale: 1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#featured-story",
            start: "top 84%",
            end: "top 24%",
            scrub: 0.5,
          },
        },
      );

      gsap.fromTo(
        "[data-featured-img]",
        { scale: 1.16 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "#featured-story",
            start: "top 90%",
            end: "bottom 20%",
            scrub: true,
          },
        },
      );

      gsap.fromTo(
        "[data-featured-copy]",
        { x: 65, opacity: 0.15 },
        {
          x: 0,
          opacity: 1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#featured-story",
            start: "top 80%",
            end: "top 30%",
            scrub: 0.55,
          },
        },
      );

      // 5. Location explorer regional map + city preview list glide
      gsap.from("[data-loc-head]", {
        y: 28,
        opacity: 0,
        duration: 0.75,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#location-explorer",
          start: "top 82%",
          once: true,
        },
      });

      gsap.fromTo(
        "[data-loc-map]",
        { x: -55, opacity: 0.2, scale: 0.96 },
        {
          x: 0,
          opacity: 1,
          scale: 1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#location-explorer",
            start: "top 80%",
            end: "top 30%",
            scrub: 0.55,
          },
        },
      );

      gsap.fromTo(
        "[data-loc-list]",
        { x: 65, opacity: 0.2 },
        {
          x: 0,
          opacity: 1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#location-explorer",
            start: "top 80%",
            end: "top 30%",
            scrub: 0.55,
          },
        },
      );

      // 6. Closing CTA decorative contour line draw + copy reveal
      gsap.utils.toArray<SVGPathElement>("[data-geo-line]").forEach((path) => {
        const len = path.getTotalLength ? path.getTotalLength() : 1400;
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(path, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: "#atlas-closing",
            start: "top 88%",
            end: "top 25%",
            scrub: 0.6,
          },
        });
      });

      gsap.from("[data-closing-copy]", {
        y: 34,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#atlas-closing",
          start: "top 80%",
          once: true,
        },
      });
    }, rootRef);

    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, [reducedMotion]);

  const scrollToDiscovery = () => {
    document
      .getElementById("campaign-discovery")
      ?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  };

  return (
    <div ref={rootRef} className="min-h-screen bg-white text-[#12102B]">
      <CustomCursor reducedMotion={reducedMotion} />
      <Header reducedMotion={reducedMotion} />

      <main>
        <CampaignHero
          onDiscoverClick={scrollToDiscovery}
          reducedMotion={reducedMotion}
        />

        {campaignsLoading ? (
          <PageLoader label="Loading campaigns" className="bg-white" />
        ) : campaignsError ? (
          <section className="mx-auto my-16 max-w-2xl rounded-3xl border border-[#12102B]/10 px-6 py-12 text-center" role="alert">
            <h2 className="text-2xl font-medium tracking-[-0.03em]">Campaigns couldn’t load</h2>
            <p className="mt-3 text-sm text-[#5d5780]">{campaignsError}</p>
            <button
              type="button"
              onClick={() => {
                setCampaignsLoading(true);
                setReloadToken((token) => token + 1);
              }}
              className="mt-6 cursor-pointer rounded-full bg-[#12102B] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5B4BDB]"
            >
              Try again
            </button>
          </section>
        ) : (
          <>
            <CampaignOverview campaigns={allCampaigns} />

            <section className="bg-white px-[5vw] py-20 sm:py-28">
              <div className="mx-auto max-w-7xl">
                <CampaignFilters
                  selectedType={selectedType}
                  onTypeChange={setSelectedType}
                  categories={categories}
                  selectedCategoryId={selectedCategoryId}
                  onCategoryChange={setSelectedCategoryId}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  resultCount={filteredCampaigns.length}
                />

                <CampaignGrid
                  campaigns={filteredCampaigns}
                  onSelectCampaign={setActiveCampaign}
                  reducedMotion={reducedMotion}
                />
              </div>
            </section>

            {featuredCampaign && (
              <FeaturedCampaign
                campaign={featuredCampaign}
                onSelect={setActiveCampaign}
              />
            )}

            <CampaignLocationExplorer
              campaigns={allCampaigns}
              onSelectCampaign={setActiveCampaign}
              reducedMotion={reducedMotion}
            />
          </>
        )}

        <CampaignClosingCTA onExploreClick={scrollToDiscovery} />
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[#12102B]/10 bg-white px-[5vw] py-8 text-[13px] text-[#5d5780]">
        <span>© {new Date().getFullYear()} Athar. Leave a positive trace.</span>
        <div className="flex flex-wrap items-center gap-6">
          <Link to="/privacy" className="transition hover:text-[#12102B]">
            Privacy policy
          </Link>
          <Link to="/terms" className="transition hover:text-[#12102B]">
            Terms of use
          </Link>
        </div>
      </footer>

      <CampaignDetails
        campaign={activeCampaign}
        onClose={() => setActiveCampaign(null)}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}
