import { Link } from "react-router-dom";
import PageShell from "../components/ui/PageShell";

const STEPS = [
  {
    num: "01",
    title: "Find your cause",
    body: "Explore verified regional campaigns across Tangier, Fès, Marrakech, Agadir, and Dakhla on the interactive map.",
    img: "/images/education.jpg",
    alt: "Young girl writing in a sunlit classroom notebook",
  },
  {
    num: "02",
    title: "Choose your way",
    body: "Contribute funds directly, register as a field volunteer, or request community support with complete dignity.",
    img: encodeURI("/images/help and assistance.jpg"),
    alt: "Two hands reaching out to connect against warm sunlight",
  },
  {
    num: "03",
    title: "Follow the difference",
    body: "Local stewards verify delivery hand-to-hand and publish transparent field updates for every campaign.",
    img: "/images/life.jpg",
    alt: "Vibrant green seedling growing inside dark soil",
  },
];

export default function HowItWorksPage() {
  return (
    <PageShell
      eyebrow="02 / How it works"
      title="From intention to verified impact."
      subtitle="Three clear steps ensure every act of generosity reaches real families without delay."
    >
      <div className="grid gap-8 md:grid-cols-3">
        {STEPS.map((step) => (
          <article
            key={step.num}
            className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#16103a]/10 bg-[#f7f7fc]"
          >
            <div>
              <div className="aspect-[16/10] w-full overflow-hidden">
                <img src={step.img} alt={step.alt} className="h-full w-full object-cover" />
              </div>
              <div className="p-6">
                <span className="text-4xl font-semibold tracking-tight text-[#6b4df0]">
                  {step.num}
                </span>
                <h2 className="mt-3 text-xl font-semibold text-[#16103a]">{step.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5d5780]">{step.body}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#0b0820] p-8 text-white">
        <div>
          <h3 className="text-2xl font-medium">Ready to start?</h3>
          <p className="mt-1 text-sm text-[#a9a3d6]">
            Support a campaign or create your Donor / Beneficiary account today.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/campaigns"
            className="rounded-full bg-[#ff6b4a] px-6 py-3 text-sm font-semibold text-[#1a0a05]"
          >
            Campaigns →
          </Link>
          <Link
            to="/register"
            className="rounded-full border border-white/20 px-6 py-3 text-sm font-medium text-white"
          >
            Register
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
