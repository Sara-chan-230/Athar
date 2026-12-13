import { Link } from "react-router-dom";
import { useMemo } from "react";
import { ArrowUpRight } from "lucide-react";
import { getAtlasCampaigns, getAtlasStats } from "../../services/atlasService";

export default function AboutCommunityAndEnd() {
  const stats = useMemo(() => {
    const campaigns = getAtlasCampaigns();
    return getAtlasStats(campaigns);
  }, []);

  const metrics = [
    {
      value: String(stats.activeCount),
      suffix: "",
      label: "Active campaigns",
      note: "Verified initiatives currently open across Morocco.",
    },
    {
      value: stats.totalCollectedMad.toLocaleString(),
      suffix: " MAD",
      label: "Total committed",
      note: "Direct community contributions recorded in local currency.",
      demoNote: stats.demoCollectedMad > 0
        ? `Includes ${stats.demoCollectedMad.toLocaleString()} MAD in local academic demo submissions. No real money was transferred.`
        : undefined,
    },
    {
      value: String(stats.volunteerSessionsCount),
      suffix: "",
      label: "Volunteer sessions",
      note: "Scheduled field opportunities open for helper participation.",
    },
    {
      value: String(stats.citiesCount),
      suffix: "",
      label: "Moroccan cities",
      note: "Regional presence connecting Tangier to Dakhla.",
    },
  ];

  return (
    <>
      <section
        id="com"
        data-header-theme="light"
        className="border-y border-[#12102B]/10 bg-[#f7f7fc] px-[5vw] py-20 text-[#12102B] sm:py-28"
      >
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B4BDB]">
                05 / A growing community
              </p>
              <h2 className="mt-3 text-[clamp(30px,4.2vw,52px)] leading-[1.06] font-medium tracking-[-0.03em] text-[#12102B]">
                What we are building, step by step.
              </h2>
            </div>

            <span className="inline-block rounded-full border border-[#FF6B4A]/35 bg-[#FF6B4A]/10 px-4 py-1.5 text-xs font-semibold text-[#FF6B4A]">
              Live seed campaign ledger metrics
            </span>
          </div>

          <div className="mt-12 h-px w-full bg-[#12102B]/15" />

          <div className="grid divide-y divide-[#12102B]/10 sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className="about-com-item py-6 sm:px-6 first:sm:pl-0 last:sm:pr-0"
              >
                <div className="text-[clamp(34px,3.6vw,48px)] leading-none font-medium tracking-[-0.03em] text-[#12102B] tabular-nums">
                  {metric.value}
                  {metric.suffix && (
                    <span className="text-xl font-semibold text-[#FF6B4A]">
                      {metric.suffix}
                    </span>
                  )}
                </div>
                <p className="mt-2.5 text-xs font-semibold tracking-wider text-[#5B4BDB] uppercase">
                  {metric.label}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5d5780]">{metric.note}</p>
                {metric.demoNote && (
                  <p className="mt-1.5 text-[10px] leading-relaxed text-white/65">{metric.demoNote}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="end"
        data-header-theme="dark"
        className="relative grid min-h-[82vh] place-content-center overflow-hidden bg-[#12102B] px-[5vw] py-20 text-center text-white sm:py-28"
      >
        <div className="about-end-ph pointer-events-none absolute -inset-y-[8%] inset-x-0 overflow-hidden">
          <img
            src="/images/volunteering.jpg"
            alt="Collective solidarity across Morocco"
            className="block h-full w-full object-cover object-center"
          />
        </div>
        <div
          className="pointer-events-none absolute inset-0 bg-[#12102B]/75"
          aria-hidden="true"
        />

        <div className="about-end-z relative z-[2] mx-auto max-w-3xl">
          <h2 className="text-[clamp(36px,5.6vw,72px)] leading-[1.04] font-medium tracking-[-0.035em] text-white">
            Every act matters. Every person counts.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            Join a community that believes meaningful change begins when we choose to help one
            another.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/campaigns"
              className="inline-flex items-center gap-2 rounded-full bg-[#FF6B4A] px-8 py-4 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#5B4BDB]"
            >
              <span>Explore campaigns</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-8 py-4 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#5B4BDB]"
            >
              <span>Become part of Athar</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
