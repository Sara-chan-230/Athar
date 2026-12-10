import type { RefObject } from "react";

const STEPS = [
  {
    num: "01",
    title: "Find your cause",
    body: "Explore active campaigns across Morocco and the communities behind them.",
  },
  {
    num: "02",
    title: "Choose your way",
    body: "Donate directly, volunteer on site, or register as a donor or beneficiary.",
  },
  {
    num: "03",
    title: "Follow the difference",
    body: "Stay close to the people you support and see what every contribution built.",
  },
];

interface HowItWorksSectionProps {
  enableBall3D: boolean;
  dot1Ref: RefObject<HTMLSpanElement | null>;
}

export default function HowItWorksSection({
  enableBall3D,
  dot1Ref,
}: HowItWorksSectionProps) {
  return (
    <section id="how" className="relative overflow-hidden bg-[#0b0820] px-[5vw] py-[16vh]">
      <div
        data-blob
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-28 h-[420px] w-[420px] rounded-full bg-[#6b4df0] opacity-25 blur-[75px]"
      />

      <div className="text-[12px] tracking-[0.2em] text-[#a9a3d6] uppercase">
        06 / From intention to impact
      </div>

      <h2 className="relative mt-4 text-[clamp(36px,6.2vw,88px)] leading-none font-medium tracking-[-0.04em] text-[#f4f1ff]">
        Good starts w
        <span className="relative inline-block">
          <span className={enableBall3D ? "i-dotless-stem" : ""}>i</span>
          <span
            ref={dot1Ref}
            aria-hidden="true"
            className="pointer-events-none absolute top-[0.175em] left-1/2 h-[0.16em] w-[0.16em] -translate-x-1/2 -translate-y-1/2"
          />
        </span>
        th you.
      </h2>

      <div id="steps-grid" className="mt-[7vh] grid grid-cols-1 gap-8 sm:grid-cols-3">
        {STEPS.map((step) => (
          <div key={step.num} data-step-card className="pt-2">
            <div data-step-line className="mb-6 h-px w-full bg-white/18" />
            <div
              data-step-num
              className="text-[clamp(60px,8vw,116px)] leading-none font-medium tracking-[-0.04em] text-[#6b4df0]"
            >
              {step.num}
            </div>
            <h3 className="mt-3 mb-2 text-2xl font-medium text-white">{step.title}</h3>
            <p className="leading-relaxed text-[#a9a3d6]">{step.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
