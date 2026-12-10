import { ArrowRight } from "lucide-react";

interface CollageItem {
  id: string;
  src: string;
  alt: string;
  caption: string;
  posClass: string;
}

const COLLAGE_ITEMS: CollageItem[] = [
  {
    id: "f2",
    src: "/images/life.jpg",
    alt: "Community member contributing to an aid initiative",
    caption: "Donor care",
    posClass: "about-f2 left-0 top-[6%] w-[24%] h-[32%] rounded-2xl max-[800px]:hidden",
  },
  {
    id: "f1",
    src: encodeURI("/images/help and assistance.jpg"),
    alt: "Human connection and direct community support in Morocco",
    caption: "Human connection",
    posClass:
      "about-f1 left-[26%] top-[14%] w-[44%] h-[68%] rounded-[28px] z-[2] max-[800px]:left-[14%] max-[800px]:w-[72%] max-[800px]:top-[10%] max-[800px]:h-[76%]",
  },
  {
    id: "f3",
    src: "/images/volunteering.jpg",
    alt: "Volunteers collaborating across local neighborhoods",
    caption: "Community",
    posClass: "about-f3 right-[2%] top-[8%] w-[26%] h-[38%] rounded-3xl z-[1] max-[800px]:hidden",
  },
  {
    id: "f4",
    src: "/images/education.jpg",
    alt: "Volunteers supporting youth education workshops",
    caption: "Volunteers",
    posClass:
      "about-f4 left-[4%] bottom-[6%] w-[28%] h-[34%] rounded-3xl z-[3] max-[800px]:left-0 max-[800px]:w-[42%] max-[800px]:rounded-2xl",
  },
  {
    id: "f5",
    src: "/images/health.jpg",
    alt: "Medical solidarity delivered with dignity",
    caption: "Support with dignity",
    posClass:
      "about-f5 right-0 bottom-[7%] w-[29%] h-[32%] rounded-3xl z-[3] max-[800px]:hidden",
  },
];

export default function AboutHeroSection() {
  const scrollToWhy = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const target = document.getElementById("why");
    target?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="hero"
      data-header-theme="light"
      className="relative mb-16 bg-white px-[5vw] pt-28 pb-16 text-[#12102B] sm:mb-20 sm:pt-36 sm:pb-20 lg:flex lg:min-h-screen lg:items-center lg:pt-28 lg:pb-0"
    >
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="relative z-[3] lg:col-span-6">
          <p className="about-hero-meta text-[11px] font-semibold tracking-[0.2em] text-[#5B4BDB] uppercase">
            Our story · Our purpose
          </p>

          <h1 className="mt-4 text-[clamp(38px,5.2vw,68px)] leading-[1.03] font-medium tracking-[-0.035em] text-[#12102B]">
            <span className="block overflow-hidden pb-[0.06em]">
              <i className="about-hero-line block not-italic">Humanity grows</i>
            </span>
            <span className="block overflow-hidden pb-[0.06em]">
              <i className="about-hero-line block not-italic">when we stand</i>
            </span>
            <span className="block overflow-hidden pb-[0.06em] text-[#5B4BDB]">
              <i className="about-hero-line block not-italic">together.</i>
            </span>
          </h1>

          <p className="about-hero-meta mt-5 max-w-md text-base leading-relaxed text-[#5d5780] sm:text-lg">
            Athar connects generosity with real human needs, bringing donors, volunteers, and
            communities together to create meaningful change across Morocco.
          </p>

          <div className="about-hero-meta mt-8">
            <a
              href="#why"
              onClick={scrollToWhy}
              className="inline-flex items-center gap-2.5 rounded-full bg-[#FF6B4A] px-7 py-3.5 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#5B4BDB]"
            >
              <span>Discover what drives us</span>
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div
          className="about-col relative h-[52vh] min-h-[380px] lg:col-span-6 lg:h-[82vh]"
          style={{ perspective: "1200px" }}
        >
          {COLLAGE_ITEMS.map((item) => (
            <div
              key={item.id}
              className={`about-col-ph absolute overflow-hidden bg-[#12102B] shadow-lg will-change-transform ${item.posClass}`}
            >
              <img
                src={item.src}
                alt={item.alt}
                loading="eager"
                className="block h-full w-full object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#12102B]/80 to-transparent"
                aria-hidden="true"
              />
              <span className="pointer-events-none absolute bottom-3 left-3.5 z-[1] text-[10px] font-semibold uppercase tracking-[0.14em] text-white/90">
                {item.caption}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
