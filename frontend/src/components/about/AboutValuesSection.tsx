const VALUES = [
  {
    num: "01",
    title: "Humanity",
    description: "Every person deserves dignity, care, and respect.",
    src: encodeURI("/images/help and assistance.jpg"),
    alt: "Humanity and dignity in direct assistance",
  },
  {
    num: "02",
    title: "Trust",
    description: "Transparency and responsibility are essential to meaningful support.",
    src: "/images/health.jpg",
    alt: "Trust and medical accountability",
  },
  {
    num: "03",
    title: "Solidarity",
    description: "We believe that people can achieve more when they help one another.",
    src: "/images/volunteering.jpg",
    alt: "Collective solidarity among volunteers",
  },
  {
    num: "04",
    title: "Commitment",
    description: "We transform good intentions into concrete actions.",
    src: "/images/education.jpg",
    alt: "Long-term commitment to Moroccan education",
  },
];

export default function AboutValuesSection() {
  return (
    <section
      id="val"
      data-header-theme="light"
      className="bg-white px-[5vw] py-20 text-[#12102B] sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B4BDB]">
          04 / Principles
        </p>
        <h2 className="mt-3 mb-14 text-[clamp(30px,4.2vw,52px)] leading-[1.06] font-medium tracking-[-0.03em] text-[#12102B]">
          What we believe in.
        </h2>

        <div>
          {VALUES.map((val) => (
            <div
              key={val.num}
              className="about-val-row grid grid-cols-1 items-center gap-6 border-t border-[#12102B]/12 py-10 sm:grid-cols-[minmax(90px,14vw)_1fr_18vw] sm:gap-10"
            >
              <div className="overflow-hidden text-[clamp(56px,8.5vw,120px)] leading-[0.88] font-medium tracking-[-0.04em] text-[#5B4BDB] tabular-nums">
                <span className="about-val-num block">{val.num}</span>
              </div>

              <div className="about-val-copy">
                <h4 className="text-2xl font-medium tracking-[-0.02em] text-[#12102B] sm:text-3xl">
                  {val.title}
                </h4>
                <p className="mt-2 max-w-md text-base leading-relaxed text-[#5d5780]">
                  {val.description}
                </p>
              </div>

              <div className="about-val-img relative hidden h-32 overflow-hidden rounded-2xl bg-[#12102B] sm:block">
                <img
                  src={val.src}
                  alt={val.alt}
                  className="block h-full w-full object-cover object-center"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
