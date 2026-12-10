const ROLES = [
  {
    label: "Donors",
    title: "Turn generosity into support.",
    description:
      "People and organizations can contribute to campaigns and help finance initiatives that matter.",
    src: "/images/life.jpg",
    alt: "Donors funding verified humanitarian causes",
    caption: "Donors",
    reversed: false,
  },
  {
    label: "Volunteers",
    title: "Give your time. Make a difference.",
    description:
      "People can participate in volunteering opportunities and become directly involved in community initiatives.",
    src: "/images/volunteering.jpg",
    alt: "Volunteers participating in local initiatives",
    caption: "Volunteers",
    reversed: true,
  },
  {
    label: "Beneficiaries",
    title: "Help should reach those who need it.",
    description: "People can request assistance and connect with support opportunities.",
    src: "/images/education.jpg",
    alt: "Communities connecting with support programs",
    caption: "Beneficiaries",
    reversed: false,
  },
];

export default function AboutRolesSection() {
  return (
    <section
      id="roles"
      data-header-theme="light"
      className="relative mb-16 bg-white px-[5vw] py-20 text-[#12102B] sm:mb-20 sm:py-28"
    >
      <div className="relative mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#5B4BDB] uppercase">
            02 / Roles on Athar
          </p>
          <h2 className="mt-3 text-[clamp(30px,4.2vw,52px)] leading-[1.06] font-medium tracking-[-0.03em] text-[#12102B]">
            One platform, different ways to help.
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5d5780]">
            One person can play several roles. Someone who donates can also volunteer, and someone
            who receives support can later give back.
          </p>
        </div>

          <div className="relative mt-16 pl-6 sm:pl-8">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-px bg-[#12102B]/15" aria-hidden="true">
              <i className="about-roles-line block h-full w-full origin-top scale-y-0 bg-[#5B4BDB]" />
            </div>
            <div className="space-y-20 sm:space-y-28">
              {ROLES.map((role) => (
                <div
                  key={role.label}
                  className="about-role-row grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16"
                >
                  <div
                    className={`about-role-ph relative aspect-[4/3] overflow-hidden rounded-[28px] bg-[#12102B] lg:col-span-7 ${
                      role.reversed ? "lg:order-2" : ""
                    }`}
                  >
                    <img
                      src={role.src}
                      alt={role.alt}
                      className="block h-full w-full object-cover object-center"
                    />
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#12102B]/75 to-transparent"
                      aria-hidden="true"
                    />
                    <span className="pointer-events-none absolute bottom-4 left-5 z-[1] text-[11px] font-semibold uppercase tracking-[0.14em] text-white/90">
                      {role.caption}
                    </span>
                  </div>

                  <div className="about-role-copy lg:col-span-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5B4BDB]">
                      {role.label}
                    </p>
                    <h3 className="mt-3 text-[clamp(26px,3.2vw,42px)] leading-[1.1] font-medium tracking-[-0.025em] text-[#12102B]">
                      {role.title}
                    </h3>
                    <p className="mt-4 max-w-md text-base leading-relaxed text-[#5d5780]">
                      {role.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
        </div>
      </div>
    </section>
  );
}
