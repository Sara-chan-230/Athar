import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface CommunityClosingProps {
  reducedMotion: boolean;
}

export default function CommunityClosing({ reducedMotion }: CommunityClosingProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-community-close]", {
        y: 28,
        opacity: 0,
        duration: 0.75,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 82%",
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="community-closing"
      ref={sectionRef}
      data-header-theme="light"
      className="relative overflow-hidden border-t border-[#12102B]/10 bg-[#f7f6ff] px-[5vw] py-20 text-center sm:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-[#5B4BDB]/10 blur-3xl"
      />
      <div data-community-close className="relative mx-auto max-w-2xl">
        <p className="text-[11px] font-semibold tracking-[0.2em] text-[#5B4BDB] uppercase">
          The work continues
        </p>
        <h2 className="mt-4 text-[clamp(32px,4.6vw,56px)] leading-[1.05] font-medium tracking-[-0.035em] text-[#12102B]">
          Don&apos;t just follow the impact. Be part of it.
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-[#5d5780]">
          Campaigns across Morocco are open for donations and volunteer time. Choose a place
          and take the next step with Athar.
        </p>
        <Link
          to="/campaigns"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#FF6B4A] px-7 py-3.5 text-sm font-semibold text-[#1a0a05] transition hover:brightness-105"
        >
          Explore campaigns
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
