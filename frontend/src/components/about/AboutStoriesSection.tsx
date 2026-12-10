const STORIES = [
  {
    src: "/images/life.jpg",
    alt: "A donor offering support to a local campaign",
    caption: "Someone chooses to give.",
    tag: "Direct giving",
  },
  {
    src: "/images/volunteering.jpg",
    alt: "Volunteers mobilizing in neighborhood relief efforts",
    caption: "Someone chooses to help.",
    tag: "Active volunteering",
  },
  {
    src: encodeURI("/images/help and assistance.jpg"),
    alt: "Families receiving vital supplies with dignity",
    caption: "Someone finds the support they need.",
    tag: "Human solidarity",
  },
  {
    src: "/images/education.jpg",
    alt: "Communities advancing through shared learning",
    caption: "Together, something changes.",
    tag: "Lasting trace",
  },
];

export default function AboutStoriesSection({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <section
      id="sto"
      data-header-theme="dark"
      className="relative h-screen overflow-hidden bg-[#12102B] text-white"
    >
      {STORIES.map((story, idx) => (
        <div key={story.tag} className="about-sto-im absolute inset-0 overflow-hidden">
          <div className="about-sto-inner absolute -inset-[6%] overflow-hidden bg-[#12102B]">
            <img
              src={story.src}
              alt={story.alt}
              className="block h-full w-full object-cover object-center"
            />
            <span className="pointer-events-none absolute bottom-4 left-[5vw] z-[1] text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
              {story.tag}
            </span>
          </div>
          {idx === 0 && <span className="sr-only">{story.alt}</span>}
        </div>
      ))}

      <div
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-[#12102B]/90 via-[#12102B]/35 to-transparent"
        aria-hidden="true"
      />

      <div className="about-sto-in2 pointer-events-none absolute right-[5vw] top-28 z-[2] hidden h-[28vh] w-[min(22vw,280px)] overflow-hidden rounded-3xl bg-[#12102B] shadow-2xl lg:block">
        <img
          src="/images/health.jpg"
          alt="Healthcare volunteers preparing community kits"
          className="block h-full w-full object-cover object-center"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#12102B]/80 to-transparent"
          aria-hidden="true"
        />
        <span className="pointer-events-none absolute bottom-3 left-4 z-[1] text-[10px] font-semibold uppercase tracking-[0.14em] text-white/90">
          On the ground
        </span>
      </div>

      <div className="pointer-events-none absolute inset-x-[5vw] bottom-14 z-[2] mx-auto max-w-7xl">
        <div className="relative h-24 max-w-2xl sm:h-32">
          {STORIES.map((story, idx) => (
            <div
              key={story.caption}
              className={`about-sto-line absolute bottom-0 left-0 w-full text-[clamp(30px,4.6vw,64px)] leading-[1.04] font-medium tracking-[-0.03em] text-white ${
                reducedMotion && idx === 0 ? "opacity-100" : "opacity-0"
              }`}
            >
              {story.caption}
            </div>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute right-[5vw] bottom-10 z-[2] hidden max-w-xs text-right text-xs leading-relaxed text-white/75 sm:block">
        Field moments capturing donors, volunteers, and Moroccan families moving forward together.
      </div>
    </section>
  );
}
