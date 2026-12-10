const WHY_STATEMENTS = [
  "Connecting generosity with real needs.",
  "Making opportunities to help more accessible.",
  "Building trust through transparency.",
];

const WHY_PHOTOS = [
  {
    src: encodeURI("/images/help and assistance.jpg"),
    alt: "Field assistance delivered directly to families",
    caption: "Real needs",
  },
  {
    src: "/images/volunteering.jpg",
    alt: "Accessible volunteer opportunities in action",
    caption: "Accessible action",
  },
  {
    src: "/images/health.jpg",
    alt: "Transparent healthcare support on the ground",
    caption: "Trust & transparency",
  },
];

export default function AboutWhySection() {
  return (
    <section
      id="why"
      data-header-theme="dark"
      className="relative flex min-h-screen items-center overflow-hidden bg-[#12102B] px-[5vw] py-20 text-white sm:py-28 lg:h-screen lg:py-0"
    >
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#a9a3d6] uppercase">
            01 / Why Athar
          </p>
          <h2 className="mt-3 text-[clamp(30px,3.8vw,48px)] leading-[1.06] font-medium tracking-[-0.03em] text-white">
            Sometimes, the greatest difference begins with someone who cares.
          </h2>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-[#d4cff0]">
            People want to help, but finding trustworthy initiatives is not always easy.
            Communities need accessible ways to share their needs. Athar brings the two closer.
          </p>

          <div className="about-why-ch relative mt-10 grid gap-5 pl-6">
            <span
              className="pointer-events-none absolute inset-y-0 left-0 w-px bg-white/20"
              aria-hidden="true"
            />
            <i
              className="about-why-line pointer-events-none absolute left-0 top-0 h-full w-px origin-top scale-y-0 bg-[#FF6B4A]"
              aria-hidden="true"
            />
            {WHY_STATEMENTS.map((statement) => (
              <p
                key={statement}
                className="about-why-statement text-lg font-medium leading-snug text-white opacity-15 sm:text-xl"
              >
                {statement}
              </p>
            ))}
          </div>
        </div>

        <div className="about-why-pic relative h-[48vh] min-h-[340px] lg:col-span-6 lg:h-[72vh]">
          {WHY_PHOTOS.map((photo, index) => (
            <div
              key={photo.caption}
              className={`about-why-ph absolute inset-0 overflow-hidden rounded-[28px] bg-[#1b1840] ${
                index > 0 ? "[clip-path:inset(100%_0_0_0)]" : ""
              }`}
            >
              <img
                src={photo.src}
                alt={photo.alt}
                className="about-why-img block h-full w-full object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#12102B]/85 to-transparent"
                aria-hidden="true"
              />
              <span className="pointer-events-none absolute bottom-4 left-5 z-[1] text-[11px] font-semibold uppercase tracking-[0.16em] text-white/90">
                {photo.caption}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
