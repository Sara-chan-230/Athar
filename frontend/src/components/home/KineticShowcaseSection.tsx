import { Link } from "react-router-dom";
import { ArrowUpRight, CheckCircle2, HeartHandshake } from "lucide-react";

const TRUST_STEPS = [
  {
    step: "01",
    title: "Regional Field Verification",
    body: "Local coordinators confirm household or classroom needs directly before anything goes live.",
  },
  {
    step: "02",
    title: "Zero-Fee Direct Routing",
    body: "Contributions support real needs directly—with zero intermediaries or platform deductions.",
  },
  {
    step: "03",
    title: "Open Follow-Through",
    body: "Clear delivery milestones and hands-on stewardship from collection through handover.",
  },
];

const IMPACT_COUNTERS = [
  {
    value: 100,
    suffix: "%",
    label: "Direct field delivery",
    note: "Every contributed dirham & supply kit reaches verified households.",
  },
  {
    value: 890,
    suffix: "+",
    label: "Active volunteers",
    note: "Neighborhood stewards, doctors, teachers, and helpers across Morocco.",
  },
  {
    value: 12400,
    suffix: "+",
    label: "Families supported",
    note: "Emergency rations, solar lamps, clean water, and warm clothing.",
  },
  {
    value: 5,
    suffix: "",
    label: "Moroccan hubs",
    note: "Connected dispatch centers from Tangier to Dakhla.",
  },
];

export default function KineticShowcaseSection() {
  return (
    <>
      {/* 03 / ZOOM-IN PORTAL SECTION — Expands smoothly from a framed window into full-width edge-to-edge on scroll */}
      <section id="mission-sweep" className="relative overflow-hidden bg-[#0b0820] py-8 sm:py-12">
        <div
          id="zoom-surface"
          className="relative mx-auto w-full overflow-hidden bg-[#5b2ee5] px-[5vw] py-20 text-white will-change-transform sm:py-28"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
            <div data-zoom-copy className="lg:col-span-6">
              <div className="text-[12px] font-medium tracking-[0.2em] text-[#e5dcff] uppercase">
                03 / Education &amp; Care
              </div>
              <h2 className="mt-4 text-[clamp(36px,5.6vw,78px)] leading-[1.02] font-medium tracking-[-0.04em] text-white">
                Urgent relief paired with lasting tools.
              </h2>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#eae4ff] sm:text-lg">
                Athar bridges immediate aid and long-term dignity—equipping High Atlas
                classrooms with solar lighting alongside pediatric clinics and clean-water
                outreach.
              </p>
              <div className="mt-8">
                <Link
                  to="/campaigns"
                  data-mag
                  data-cursor-hover
                  className="inline-flex items-center gap-2 rounded-full bg-[#ff6b4a] px-7 py-3.5 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105"
                >
                  <span>Explore Campaigns</span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 items-start gap-5 lg:col-span-6">
              <div
                data-zoom-col-a
                className="aspect-[4/5] w-full overflow-hidden rounded-[28px] border border-white/20 bg-[#3a189e]"
              >
                <img
                  src="/images/education.jpg"
                  alt="Young student writing thoughtfully inside a sunlit classroom"
                  data-zoom-img
                  className="block h-full w-full object-cover object-center will-change-transform"
                />
              </div>
              <div
                data-zoom-col-b
                className="mt-10 aspect-[4/5] w-full overflow-hidden rounded-[28px] border border-white/20 bg-[#3a189e]"
              >
                <img
                  src="/images/health.jpg"
                  alt="Healthcare worker comforting a young child in a ward"
                  data-zoom-img
                  className="block h-full w-full object-cover object-center will-change-transform"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 04 / VISIBLE SECTION — Warm Light Accountability Sweep (rows slide in from the right) */}
      <section
        id="transparency-sweep"
        className="relative overflow-hidden bg-[#f8f7ff] px-[5vw] py-24 text-[#16103a] sm:py-32"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
          <div
            data-from-left
            className="order-2 grid grid-cols-12 items-start gap-4 lg:order-1 lg:col-span-6"
          >
            <div
              data-acc-img-a
              className="col-span-7 aspect-[3/4] w-full overflow-hidden rounded-[28px] border border-[#16103a]/10 bg-[#efe9ff]"
            >
              <img
                src="/images/life.jpg"
                alt="Vibrant green seedling growing inside dark soil"
                className="block h-full w-full object-cover object-center"
              />
            </div>
            <div
              data-acc-img-b
              className="col-span-5 mt-12 aspect-[3/4] w-full overflow-hidden rounded-[28px] border border-[#16103a]/10 bg-[#efe9ff]"
            >
              <img
                src={encodeURI("/images/help and assistance.jpg")}
                alt="Two hands reaching out against warm sunlight"
                className="block h-full w-full object-cover object-center"
              />
            </div>
          </div>

          <div data-from-right className="order-1 lg:order-2 lg:col-span-6">
            <div className="text-[12px] font-medium tracking-[0.2em] text-[#5d5780] uppercase">
              04 / Clean Accountability
            </div>
            <h2 className="mt-4 text-[clamp(36px,5.2vw,72px)] leading-[1.02] font-medium tracking-[-0.04em] text-[#16103a]">
              Transparent from click to doorstep.
            </h2>

            <div className="mt-8 divide-y divide-[#16103a]/12 border-y border-[#16103a]/12">
              {TRUST_STEPS.map((row) => (
                <div key={row.step} data-trust-row className="flex items-start gap-5 py-5">
                  <span
                    data-trust-badge
                    className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-[#ff6b4a] text-xs font-bold text-[#1a0a05]"
                  >
                    {row.step}
                  </span>
                  <div>
                    <h3 className="flex items-center gap-2 text-lg font-semibold text-[#16103a]">
                      <span>{row.title}</span>
                      <CheckCircle2 size={15} className="text-[#5b2ee5]" aria-hidden="true" />
                    </h3>
                    <p className="mt-1 text-sm text-[#5d5780]">{row.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 05 / VISIBLE SECTION — Dual Opposing Scroll Marquees & Animated Stat Counters */}
      <section
        id="momentum-band"
        className="relative overflow-hidden bg-[#0b0820] py-20 text-[#f4f1ff] sm:py-24"
      >
        <div className="mb-10 px-[5vw]">
          <div className="mx-auto flex max-w-7xl items-center justify-between text-[12px] tracking-[0.2em] text-[#a9a3d6] uppercase">
            <span>05 / Real Momentum</span>
            <span className="inline-flex items-center gap-1.5 text-[#ff6b4a]">
              <HeartHandshake size={14} aria-hidden="true" />
              Across Morocco
            </span>
          </div>
        </div>

        <div className="space-y-2 overflow-hidden border-y border-white/10 py-6">
          <div className="overflow-hidden whitespace-nowrap">
            <div
              id="marquee-left"
              className="inline-block text-[clamp(28px,4.2vw,54px)] font-medium tracking-[-0.03em] text-white/90"
            >
              Tangier ✦ Fès ✦ Marrakech ✦ Agadir ✦ Dakhla ✦ Education ✦ Water ✦ Medical Relief ✦ Tangier ✦ Fès ✦ Marrakech ✦ Agadir ✦ Dakhla ✦{" "}
            </div>
          </div>
          <div className="overflow-hidden whitespace-nowrap">
            <div
              id="marquee-right"
              className="inline-block -translate-x-1/4 text-[clamp(28px,4.2vw,54px)] font-medium tracking-[-0.03em] text-[#ff6b4a]"
            >
              Zero Fees ✦ Verified Stewards ✦ Direct Giving ✦ Open Volunteering ✦ Community First ✦ Zero Fees ✦ Verified Stewards ✦{" "}
            </div>
          </div>
        </div>

        <div className="mx-auto mt-16 max-w-7xl px-[5vw]">
          <div className="grid grid-cols-1 gap-10 border-b border-white/12 pb-12 sm:grid-cols-2 lg:grid-cols-4">
            {IMPACT_COUNTERS.map((stat, idx) => (
              <div key={stat.label} data-stat-item className="space-y-2">
                <div className="text-[clamp(44px,5.2vw,68px)] leading-none font-medium tracking-[-0.04em] text-white tabular-nums">
                  <span data-counter={stat.value} data-counter-idx={idx}>
                    {stat.value.toLocaleString()}
                  </span>
                  <span className="text-[#ff6b4a]">{stat.suffix}</span>
                </div>
                <p className="text-sm font-semibold tracking-wide text-[#d4cff0] uppercase">
                  {stat.label}
                </p>
                <p className="text-xs leading-relaxed text-[#a9a3d6]">{stat.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
