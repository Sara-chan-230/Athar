const PROCESS_STEPS = [
  {
    num: "01",
    title: "Discover",
    description: "Explore campaigns and identify opportunities to help.",
    src: "/images/education.jpg",
    alt: "Discover active Moroccan campaigns across communities",
    caption: "Discover",
  },
  {
    num: "02",
    title: "Participate",
    description: "Donate, volunteer, or request assistance.",
    src: "/images/volunteering.jpg",
    alt: "Donate or volunteer time where it helps most",
    caption: "Participate",
  },
  {
    num: "03",
    title: "Connect",
    description: "Bring people and initiatives together.",
    src: encodeURI("/images/help and assistance.jpg"),
    alt: "Connect local aid networks with real needs",
    caption: "Connect",
  },
  {
    num: "04",
    title: "Make an impact",
    description: "Turn collective actions into meaningful support for communities.",
    src: "/images/life.jpg",
    alt: "Turn collective solidarity into lasting change",
    caption: "Impact",
  },
];

export default function AboutProcessSection() {
  return (
    <section
      id="prc"
      data-header-theme="light"
      className="relative mb-16 overflow-hidden bg-white px-[5vw] py-20 text-[#12102B] sm:mb-20 sm:py-28 lg:h-screen lg:px-0 lg:pt-28 lg:pb-16"
    >
      <div className="mx-auto max-w-7xl lg:px-[5vw]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B4BDB]">
          03 / How Athar creates impact
        </p>
      </div>

      <div className="about-prc-track mt-10 flex flex-col gap-12 lg:mt-6 lg:h-[60vh] lg:w-max lg:flex-row lg:items-center lg:gap-14 lg:px-[5vw]">
        {PROCESS_STEPS.map((step) => (
          <div
            key={step.num}
            className="about-prc-step grid grid-cols-1 items-end gap-8 lg:h-full lg:w-[min(76vw,840px)] lg:flex-none lg:grid-cols-2"
          >
            <div className="pb-2">
              <span className="block text-[clamp(76px,11vw,160px)] leading-[0.82] font-medium tracking-[-0.04em] text-[#5B4BDB] tabular-nums">
                {step.num}
              </span>
              <h3 className="mt-5 text-[clamp(26px,2.8vw,38px)] leading-[1.1] font-medium tracking-[-0.025em] text-[#12102B]">
                {step.title}
              </h3>
              <p className="mt-3 max-w-sm text-base leading-relaxed text-[#5d5780]">
                {step.description}
              </p>
            </div>

            <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] bg-[#12102B] lg:aspect-auto lg:h-full">
              <img
                src={step.src}
                alt={step.alt}
                className="block h-full w-full object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#12102B]/75 to-transparent"
                aria-hidden="true"
              />
              <span className="pointer-events-none absolute bottom-4 left-5 z-[1] text-[11px] font-semibold uppercase tracking-[0.14em] text-white/90">
                {step.caption}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="pointer-events-none mx-auto mt-8 h-px w-[90vw] max-w-7xl bg-[#12102B]/15" aria-hidden="true">
        <i className="about-prc-bar block h-full origin-left scale-x-0 bg-[#FF6B4A]" />
      </div>
    </section>
  );
}
