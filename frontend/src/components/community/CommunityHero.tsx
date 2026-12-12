import { ArrowDown } from "lucide-react";

const stills = [
  {
    src: "/images/volunteering.jpg",
    alt: "Athar volunteer in a purple shirt handing an aid parcel to a smiling child",
    className: "left-0 top-6 h-[78%] w-[48%]",
  },
  {
    src: "/images/education.jpg",
    alt: "A student writing in a sunlit classroom notebook",
    className: "right-0 top-0 h-[58%] w-[46%]",
  },
  {
    src: "/images/health.jpg",
    alt: "A doctor comforting a young child in a hospital ward",
    className: "bottom-0 left-[24%] h-[42%] w-[44%] ring-4 ring-[#12102B]",
  },
];

interface CommunityHeroProps {
  onReadLatest: () => void;
}

export default function CommunityHero({ onReadLatest }: CommunityHeroProps) {
  return (
    <section
      id="community-hero"
      data-header-theme="dark"
      className="relative overflow-hidden bg-[#12102B] px-[5vw] pt-28 pb-14 text-white sm:pt-32 sm:pb-16"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[12%] h-72 w-72 rounded-full bg-[#5B4BDB]/30 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[8%] h-56 w-56 rounded-full bg-[#FF6B4A]/15 blur-[100px]"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6">
          <p
            data-community-hero
            className="text-[11px] font-semibold tracking-[0.22em] text-[#FF6B4A] uppercase"
          >
            Community · Latest updates
          </p>
          <h1
            data-community-hero
            className="mt-4 max-w-xl text-[clamp(40px,5.4vw,68px)] leading-[1.02] font-medium tracking-[-0.04em]"
          >
            Every act of kindness has a story.
          </h1>
          <p
            data-community-hero
            className="mt-5 max-w-lg text-base leading-relaxed text-[#c9c4e6] sm:text-lg"
          >
            Discover the latest moments, updates, and stories from the Athar community. Every
            update reflects the people and actions making a difference.
          </p>
          <div data-community-hero className="mt-7 flex flex-wrap items-center gap-4">
            <p className="inline-flex items-center gap-2 text-xs text-[#a9a3d6]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF6B4A]" aria-hidden="true" />
              Official Athar feed · Published by the administration
            </p>
            <button
              type="button"
              onClick={onReadLatest}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-white transition hover:border-[#FF6B4A] hover:text-[#FF6B4A]"
            >
              Read the latest
              <ArrowDown size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <p className="mb-3 text-[11px] font-semibold tracking-[0.18em] text-[#a9a3d6] uppercase lg:text-right">
            Moments from the field
          </p>
          <div className="grid grid-cols-3 gap-2.5 lg:hidden">
            {stills.map((still) => (
              <img
                key={still.src}
                data-hero-still
                src={still.src}
                alt={still.alt}
                className="aspect-[3/4] w-full rounded-2xl object-cover"
                loading="eager"
                decoding="async"
              />
            ))}
          </div>
          <div className="relative hidden h-[340px] lg:block">
            {stills.map((still) => (
              <img
                key={still.src}
                data-hero-still
                src={still.src}
                alt={still.alt}
                className={`absolute rounded-[28px] object-cover shadow-[0_24px_60px_-28px_rgba(0,0,0,0.7)] ${still.className}`}
                loading="eager"
                decoding="async"
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
