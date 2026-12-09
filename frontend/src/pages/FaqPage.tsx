import { useState } from "react";
import { ChevronDown } from "lucide-react";
import PageShell from "../components/ui/PageShell";

const FAQS = [
  {
    q: "How much of my donation actually reaches people in need?",
    a: "100% of every contribution is routed directly to verified field campaigns. Operational overhead is funded independently so donors pay $0 platform fees.",
  },
  {
    q: "How do I choose between registering as a Donor or a Beneficiary?",
    a: "On the Register page, select Donor if you wish to fund campaigns or volunteer locally, or select Beneficiary if you represent a household or community initiative requesting direct support.",
  },
  {
    q: "How are local campaigns in Tangier, Fès, Marrakech, Agadir, and Dakhla verified?",
    a: "Regional Athar stewards conduct on-site intake checks, document kit procurement, and verify hand-to-hand delivery receipts before marking milestones complete.",
  },
  {
    q: "Can I volunteer my skills instead of donating money?",
    a: "Yes. You can register as a volunteer or message our coordination team on the Contact page for medical outreach, logistics, teaching, or translation.",
  },
  {
    q: "Will I receive confirmation for my contribution?",
    a: "Every donation provides an immediate digital receipt and updates the campaign progress tracker.",
  },
];

export default function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <PageShell
      eyebrow="03 / FAQ"
      title="Frequently asked questions."
      subtitle="Everything you need to know about direct giving, verification, and volunteering with Athar."
    >
      <div className="max-w-3xl divide-y divide-[#16103a]/12 border-t border-b border-[#16103a]/12">
        {FAQS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className="py-5">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
              >
                <span className="text-lg font-medium text-[#16103a]">{item.q}</span>
                <ChevronDown
                  size={18}
                  className={`shrink-0 text-[#6b4df0] transition-transform duration-300 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <p className="mt-3 pr-8 text-sm leading-relaxed text-[#5d5780]">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </PageShell>
  );
}
