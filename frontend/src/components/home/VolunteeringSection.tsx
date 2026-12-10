import type { RefObject } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Users } from "lucide-react";

interface VolunteeringSectionProps {
  enableBall3D: boolean;
  dot2Ref: RefObject<HTMLSpanElement | null>;
}

export default function VolunteeringSection({
  enableBall3D,
  dot2Ref,
}: VolunteeringSectionProps) {
  return (
    <section
      id="direct-impact"
      className="relative overflow-hidden bg-white px-[5vw] py-[14vh] text-[#16103a]"
    >
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div data-vol-head>
            <div className="text-[12px] font-medium tracking-[0.2em] text-[#5d5780] uppercase">
              07 / Volunteering With Athar
            </div>
            <h2 className="mt-4 text-[clamp(36px,6.2vw,88px)] leading-none font-medium tracking-[-0.04em] text-[#16103a]">
              Stand w
              <span className="relative inline-block">
                <span className={enableBall3D ? "i-dotless-stem" : ""}>i</span>
                <span
                  ref={dot2Ref}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[0.175em] left-1/2 h-[0.16em] w-[0.16em] -translate-x-1/2 -translate-y-1/2"
                />
              </span>
              th our volunteers.
            </h2>
          </div>

          <p
            data-vol-head
            className="max-w-md text-base leading-relaxed text-[#5d5780] sm:text-lg"
          >
            We welcome anyone who wants to volunteer with us—give an afternoon or a
            weekend helping pack boxes, welcome families, and support local communities
            across Morocco.
          </p>
        </div>

        {/* Wide Cinema Frame filled edge-to-edge by volunteering photography */}
        <div
          data-vol-banner
          className="relative mt-12 aspect-[16/10] w-full overflow-hidden rounded-[32px] bg-[#0b0820] will-change-transform sm:aspect-[21/9]"
        >
          <img
            src="/images/volunteering.jpg"
            alt="Athar field volunteer handing a support package to a smiling child"
            data-vol-banner-img
            className="block h-full w-full object-cover object-center will-change-transform"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0820]/90 via-[#0b0820]/30 to-transparent" />

          <div
            data-vol-cta
            className="absolute inset-x-0 bottom-0 flex flex-col justify-between gap-5 p-6 text-white sm:flex-row sm:items-end sm:p-10"
          >
            <div className="max-w-lg">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#ff6b4a] uppercase">
                Open Hands Welcome
              </p>
              <p className="mt-2 text-lg leading-snug font-medium text-white sm:text-2xl">
                Ready to step in and lend a hand alongside people who care?
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/contact"
                data-mag
                data-cursor-hover
                className="inline-flex items-center gap-2 rounded-full bg-[#ff6b4a] px-7 py-3.5 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105"
              >
                <Users size={15} aria-hidden="true" />
                <span>Offer Your Time</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
              <Link
                to="/about"
                data-cursor-hover
                className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/35 px-5 py-3.5 text-sm font-medium text-white backdrop-blur-md transition hover:border-white"
              >
                <span>About Athar</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
