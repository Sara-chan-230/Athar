import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import CustomCursor from "../components/ui/CustomCursor";
import Header from "../components/ui/Header";
import AboutHeroSection from "../components/about/AboutHeroSection";
import AboutWhySection from "../components/about/AboutWhySection";
import AboutRolesSection from "../components/about/AboutRolesSection";
import AboutFrames3D from "../components/about/AboutFrames3D";
import AboutProcessSection from "../components/about/AboutProcessSection";
import AboutStoriesSection from "../components/about/AboutStoriesSection";
import AboutValuesSection from "../components/about/AboutValuesSection";
import AboutCommunityAndEnd from "../components/about/AboutCommunityAndEnd";

gsap.registerPlugin(ScrollTrigger);

export default function AboutPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const frameProgressRef = useRef<number>(0);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    frameProgressRef.current = reducedMotion ? 1 : 0;

    const ctx = gsap.context(() => {
      if (reducedMotion) {
        gsap.set(".about-why-statement", { opacity: 1 });
        gsap.set(".about-why-line", { scaleY: 1 });
        gsap.set(".about-roles-line", { scaleY: 1 });
        gsap.set("#about-frames-title", { opacity: 1 });
        gsap.set(".about-sto-line:first-child", { opacity: 1 });
        return;
      }

      const mm = gsap.matchMedia();

      // 1. Hero entrance
      const heroTl = gsap.timeline({ defaults: { ease: "power4.out" } });
      heroTl
        .from(".about-hero-line", { yPercent: 110, duration: 1.1, stagger: 0.14 })
        .from(
          ".about-hero-meta",
          { opacity: 0, y: 18, duration: 0.9, stagger: 0.1 },
          "-=0.7"
        );

      [".about-f1", ".about-f2", ".about-f3", ".about-f4", ".about-f5"].forEach(
        (selector, i) => {
          const photo = root.querySelector<HTMLElement>(selector);
          if (!photo) return;

          const direction = i % 2 === 0 ? 1 : -1;
          heroTl.fromTo(
            photo,
            {
              autoAlpha: 0,
              x: direction * 34,
              y: 44,
              scale: 0.82,
              rotationX: -8,
              rotationY: direction * 10,
              rotationZ: direction * 3,
              filter: "blur(10px)",
              clipPath: "inset(12% 12% 12% 12% round 28px)",
              transformOrigin: "center center",
            },
            {
              autoAlpha: 1,
              x: 0,
              y: 0,
              scale: 1,
              rotationX: 0,
              rotationY: 0,
              rotationZ: 0,
              filter: "blur(0px)",
              clipPath: "inset(0% 0% 0% 0% round 28px)",
              duration: 1.25,
              ease: "power3.out",
              clearProps: "transform,opacity,visibility,filter,clipPath",
            },
            0.2 + i * 0.16
          );
        }
      );

      mm.add("(min-width: 1024px)", () => {
        const parallaxSpecs: Array<[string, number]> = [
          [".about-f2", -40],
          [".about-f3", 60],
          [".about-f4", -80],
          [".about-f5", 40],
        ];
        parallaxSpecs.forEach(([sel, y]) => {
          gsap.to(sel, {
            y,
            ease: "none",
            scrollTrigger: {
              trigger: "#hero",
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
        });
      });

      // 2. Why pinned section (desktop) & reveal (mobile)
      mm.add("(min-width: 1024px)", () => {
        const photos = gsap.utils.toArray<HTMLElement>(".about-why-ph");
        const imgs = gsap.utils.toArray<HTMLElement>(".about-why-img");
        const statements = gsap.utils.toArray<HTMLElement>(".about-why-statement");

        if (photos.length > 1) {
          gsap.set(photos.slice(1), { clipPath: "inset(100% 0 0 0)" });
        }

        const whyTl = gsap.timeline({
          scrollTrigger: {
            trigger: "#why",
            start: "top top",
            end: "+=220%",
            pin: true,
            scrub: 0.6,
          },
        });

        whyTl.to(".about-why-line", { scaleY: 1, duration: 3, ease: "none" }, 0);
        statements.forEach((p, i) => {
          whyTl.to(p, { opacity: 1, duration: 0.4 }, i);
          if (i > 0 && photos[i]) {
            whyTl.to(
              photos[i - 1],
              { clipPath: "inset(100% 0 0 0)", duration: 0.35, ease: "power2.inOut" },
              i - 0.1
            );
            whyTl.to(
              photos[i],
              { clipPath: "inset(0% 0 0 0)", duration: 0.8, ease: "power2.inOut" },
              i + 0.25
            );
            whyTl.to(statements[i - 1], { opacity: 0.3, duration: 0.4 }, i);
          }
          if (imgs[i]) {
            whyTl.fromTo(imgs[i], { scale: 1.12 }, { scale: 1, duration: 1, ease: "none" }, i);
          }
        });
      });

      mm.add("(max-width: 1023px)", () => {
        gsap.utils.toArray<HTMLElement>(".about-why-statement").forEach((p) => {
          gsap.to(p, {
            opacity: 1,
            scrollTrigger: { trigger: p, start: "top 85%" },
          });
        });
      });

      // 3. Roles progress rail & alternating reveals
      gsap.to(".about-roles-line", {
        scaleY: 1,
        ease: "none",
        scrollTrigger: {
          trigger: "#roles",
          start: "top 40%",
          end: "bottom 70%",
          scrub: true,
        },
      });

      gsap.utils.toArray<HTMLElement>(".about-role-row").forEach((row, i) => {
        const photo = row.querySelector<HTMLElement>(".about-role-ph");
        const copy = row.querySelector<HTMLElement>(".about-role-copy");
        if (photo) {
          gsap.from(photo, {
            clipPath: i % 2 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)",
            duration: 1.4,
            ease: "power3.inOut",
            scrollTrigger: { trigger: row, start: "top 75%" },
          });
        }
        if (copy) {
          gsap.fromTo(
            copy,
            { y: 60 },
            {
              y: -40,
              ease: "none",
              scrollTrigger: { trigger: row, start: "top bottom", end: "bottom top", scrub: true },
            }
          );
        }
      });

      // 4. 3D photographic frames pin & scroll convergence
      const framesTitle = document.getElementById("about-frames-title");
      ScrollTrigger.create({
        trigger: "#frm",
        start: "top top",
        end: "+=240%",
        pin: true,
        scrub: 1,
        onUpdate: (self) => {
          frameProgressRef.current = self.progress;
          if (framesTitle) {
            framesTitle.style.opacity = String(Math.max(0, (self.progress - 0.65) * 3));
          }
        },
      });

      // 5. Horizontal process section (desktop) & stacked reveal (mobile)
      mm.add("(min-width: 1024px)", () => {
        const track = document.querySelector<HTMLElement>(".about-prc-track");
        if (!track) return;
        const getDist = () => Math.max(0, track.scrollWidth - window.innerWidth);
        gsap.to(track, {
          x: () => -getDist(),
          ease: "none",
          scrollTrigger: {
            trigger: "#prc",
            start: "top top",
            end: () => `+=${Math.max(getDist(), 1)}`,
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              gsap.set(".about-prc-bar", { scaleX: self.progress });
            },
          },
        });
      });

      mm.add("(max-width: 1023px)", () => {
        gsap.utils.toArray<HTMLElement>(".about-prc-step").forEach((step) => {
          gsap.from(step, {
            opacity: 0,
            y: 50,
            duration: 1,
            scrollTrigger: { trigger: step, start: "top 85%" },
          });
        });
      });

      // 6. Pinned stories gallery
      const storyImages = gsap.utils.toArray<HTMLElement>(".about-sto-im");
      const storyCaptions = gsap.utils.toArray<HTMLElement>(".about-sto-line");
      if (storyImages.length > 1) {
        gsap.set(storyImages.slice(1), { clipPath: "inset(100% 0 0 0)" });
      }

      const storiesTl = gsap.timeline({
        scrollTrigger: {
          trigger: "#sto",
          start: "top top",
          end: "+=320%",
          pin: true,
          scrub: 0.6,
        },
      });

      storyCaptions.forEach((caption, i) => {
        const t0 = i * 2;
        if (i > 0 && storyImages[i] && storyCaptions[i - 1]) {
          storiesTl.to(
            storyImages[i],
            { clipPath: "inset(0% 0 0 0)", duration: 0.9, ease: "power2.inOut" },
            t0 - 0.2
          );
          storiesTl.to(
            storyCaptions[i - 1],
            { opacity: 0, y: -24, duration: 0.4 },
            t0 - 0.2
          );
        }
        const innerImg = storyImages[i]?.querySelector<HTMLElement>(".about-sto-inner");
        if (innerImg) {
          storiesTl.fromTo(
            innerImg,
            { scale: 1.18 },
            { scale: 1, duration: 2, ease: "none" },
            t0 - 0.2
          );
        }
        storiesTl.fromTo(
          caption,
          { opacity: 0, y: 30 },
          { opacity: 1, y: 0, duration: 0.5 },
          t0 + 0.3
        );
      });
      storiesTl.to({}, { duration: 0.6 });

      gsap.to(".about-sto-in2", {
        y: -80,
        ease: "none",
        scrollTrigger: {
          trigger: "#sto",
          start: "top top",
          end: "+=320%",
          scrub: true,
        },
      });

      // 7. Values rows
      gsap.utils.toArray<HTMLElement>(".about-val-row").forEach((row) => {
        const num = row.querySelector<HTMLElement>(".about-val-num");
        const copy = row.querySelector<HTMLElement>(".about-val-copy");
        const img = row.querySelector<HTMLElement>(".about-val-img");

        if (num) {
          gsap.from(num, {
            yPercent: 105,
            duration: 1.2,
            ease: "power4.out",
            scrollTrigger: { trigger: row, start: "top 80%" },
          });
        }
        if (copy) {
          gsap.from(copy, {
            x: 40,
            opacity: 0,
            duration: 1,
            delay: 0.15,
            scrollTrigger: { trigger: row, start: "top 80%" },
          });
        }
        if (img) {
          gsap.from(img, {
            clipPath: "inset(0 0 0 100%)",
            duration: 1.2,
            ease: "power3.inOut",
            scrollTrigger: { trigger: row, start: "top 78%" },
          });
        }
      });

      // 8. End CTA section parallax & reveal
      gsap.fromTo(
        ".about-end-ph",
        { yPercent: -6, scale: 1.08 },
        {
          yPercent: 6,
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: "#end",
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        }
      );

      gsap.from(".about-end-z > *", {
        y: 40,
        opacity: 0,
        duration: 1.1,
        stagger: 0.15,
        ease: "power3.out",
        scrollTrigger: { trigger: "#end", start: "top 55%" },
      });
    }, root);

    const refreshRaf = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      window.cancelAnimationFrame(refreshRaf);
      ctx.revert();
    };
  }, [reducedMotion]);

  return (
    <div ref={rootRef} className="relative min-h-screen overflow-x-clip bg-white text-[#12102B]">
      <CustomCursor reducedMotion={reducedMotion} />
      <Header reducedMotion={reducedMotion} />

      <main>
        <AboutHeroSection />
        <AboutWhySection />
        <AboutRolesSection />
        <AboutFrames3D progressRef={frameProgressRef} reducedMotion={reducedMotion} />
        <AboutProcessSection />
        <AboutStoriesSection reducedMotion={reducedMotion} />
        <AboutValuesSection />
        <AboutCommunityAndEnd />
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-[#12102B] px-[5vw] py-8 text-[13px] text-[#a9a3d6]">
        <span>© {new Date().getFullYear()} Athar — Morocco. Every small act leaves a trace.</span>
        <div className="flex flex-wrap items-center gap-6">
          <Link to="/privacy" className="transition hover:text-white hover:underline">
            Privacy policy
          </Link>
          <Link to="/terms" className="transition hover:text-white hover:underline">
            Terms of use
          </Link>
        </div>
      </footer>
    </div>
  );
}
