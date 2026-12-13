import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import gsap from "gsap";
import { ArrowUpRight, LogOut, UserRound, X } from "lucide-react";
import AtharLogo from "./AtharLogo";
import { useAuthUser } from "../../hooks/useAuthUser";
import { clearAuthUser, getDashboardPath, getProfilePath } from "../../services/authService";
import { useToast } from "../../context/ToastContext";

export const MENU_PAGES = [
  {
    to: "/",
    num: "01",
    label: "Home",
    subtitle: "Interactive ripple canvas & live campaign map",
  },
  {
    to: "/about",
    num: "02",
    label: "About",
    subtitle: "Human presence & zero-fee field accountability",
  },
  {
    to: "/campaigns",
    num: "03",
    label: "Campaigns",
    subtitle: "Donation & volunteer initiatives across Morocco",
  },
  {
    to: "/community",
    num: "04",
    label: "Community",
    subtitle: "Official updates, stories, and field notes",
  },
  {
    to: "/faq",
    num: "05",
    label: "FAQ",
    subtitle: "Answers on transparency & community verification",
  },
  {
    to: "/contact",
    num: "06",
    label: "Contact",
    subtitle: "Reach our coordination desk directly",
  },
];

const LIGHT_SECTION_IDS = new Set(["ripple-effect", "transparency-sweep", "direct-impact"]);

export default function Header({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [overLight, setOverLight] = useState(false);
  const location = useLocation();
  const user = useAuthUser();
  const toast = useToast();
  const drawerRef = useRef<HTMLElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Adapt logo and trigger contrast seamlessly across dark and light sections on all routes
  useEffect(() => {
    let rafId = 0;
    const detectSurface = () => {
      rafId = 0;
      const sections = document.querySelectorAll<HTMLElement>(
        "main section[id], main section[data-header-theme]"
      );
      const probeY = 38;
      let nextLight = location.pathname !== "/";
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          const explicit = sec.dataset.headerTheme;
          if (explicit === "light") {
            nextLight = true;
          } else if (explicit === "dark") {
            nextLight = false;
          } else if (LIGHT_SECTION_IDS.has(sec.id)) {
            nextLight = true;
          } else if (location.pathname === "/") {
            nextLight = false;
          }
          break;
        }
      }
      setOverLight(nextLight);
    };

    const scheduleDetect = () => {
      if (!rafId) rafId = window.requestAnimationFrame(detectSurface);
    };

    detectSurface();
    window.addEventListener("scroll", scheduleDetect, { passive: true });
    window.addEventListener("resize", scheduleDetect, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleDetect);
      window.removeEventListener("resize", scheduleDetect);
    };
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const drawer = drawerRef.current;
    const backdrop = backdropRef.current;
    if (!drawer || !backdrop) return;

    if (menuOpen) {
      document.body.style.overflow = "hidden";
      if (!reducedMotion) {
        gsap.fromTo(
          backdrop,
          { opacity: 0 },
          { opacity: 1, duration: 0.28, ease: "power2.out" },
        );
        gsap.fromTo(
          drawer,
          { x: 520 },
          { x: 0, duration: 0.45, ease: "power3.out", clearProps: "transform" },
        );
        gsap.fromTo(
          "[data-menu-row]",
          { x: 18, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.32,
            stagger: 0.035,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
        );
      }
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen, reducedMotion]);

  return (
    <>
      {/* Minimal Frameless Adaptive Top Header: Clean Wordmark (left) + Hairline Glass Trigger (right) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[5vw] py-6">
        <Link
          to="/"
          data-cursor-hover
          className={`pointer-events-auto group inline-flex items-center gap-2.5 transition-colors duration-300 ${
            overLight ? "text-[#16103a]" : "text-[#f4f1ff]"
          }`}
          aria-label="Athar — Home"
        >
          <AtharLogo
            size={28}
            variant={overLight ? "brand" : "light"}
            className="transition-transform duration-300 group-hover:scale-105"
          />
          <span
            className={`text-[22px] font-medium tracking-[-0.03em] transition-colors duration-300 ${
              overLight ? "text-[#16103a]" : "text-[#f4f1ff]"
            }`}
          >
            athar
          </span>
        </Link>

        <div className="pointer-events-auto flex items-center gap-2">
          {user && (
            <Link
              to={getProfilePath(user.role)}
              data-cursor-hover
              aria-label={`Open ${user.full_name}'s profile`}
              title="Open profile"
              className={`grid size-11 place-items-center rounded-full border backdrop-blur-md transition-all duration-300 hover:scale-105 ${
                overLight
                  ? "border-[#16103a]/15 bg-white/65 text-[#16103a] hover:border-[#5b2ee5]"
                  : "border-white/20 bg-white/[0.04] text-white hover:border-[#ff6b4a] hover:bg-white/[0.09]"
              }`}
            >
              <UserRound size={19} aria-hidden="true" />
            </Link>
          )}
          <button
            type="button"
            data-cursor-hover
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls="site-drawer"
            aria-label="Open menu"
            className={`group relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-all duration-300 hover:scale-105 ${
              overLight
                ? "border-[#16103a]/15 bg-white/65 text-[#16103a] hover:border-[#5b2ee5]"
                : "border-white/20 bg-white/[0.04] text-white hover:border-[#ff6b4a] hover:bg-white/[0.09]"
            }`}
          >
            <div className="flex flex-col items-end gap-1.5">
              <span
                className={`block h-[1.5px] w-5 rounded-full transition-all duration-300 group-hover:w-3.5 ${
                  overLight ? "bg-[#16103a]" : "bg-white"
                }`}
              />
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#ff6b4a] transition-transform duration-300 group-hover:scale-125" />
                <span
                  className={`block h-[1.5px] w-3 rounded-full transition-all duration-300 group-hover:w-5 ${
                    overLight ? "bg-[#16103a]" : "bg-white"
                  }`}
                />
              </span>
            </div>
          </button>
        </div>
      </header>

      {/* Redesigned Clean Light Architectural Right Drawer (Zero images, typographic editorial layout) */}
      {menuOpen && (
        <div className="fixed inset-0 z-[70]">
          <div
            ref={backdropRef}
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-[#0b0820]/35 backdrop-blur-xs"
            aria-hidden="true"
          />

          <aside
            id="site-drawer"
            ref={drawerRef}
            aria-label="Pages menu"
            className="absolute top-0 right-0 bottom-0 flex w-full max-w-lg flex-col justify-between overflow-y-auto bg-white p-6 text-[#16103a] shadow-[-28px_0_90px_-20px_rgba(11,8,32,0.28)] sm:rounded-l-[32px] sm:p-9"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-[#16103a]/10 pb-5">
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center gap-2.5"
              >
                <AtharLogo size={24} variant="brand" />
                <span className="text-lg font-semibold tracking-tight text-[#16103a]">
                  athar
                </span>
              </Link>

              <button
                type="button"
                data-cursor-hover
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="grid size-10 cursor-pointer place-items-center rounded-full border border-[#16103a]/12 bg-[#f7f7fc] text-[#16103a] transition hover:rotate-90 hover:border-[#ff6b4a] hover:bg-[#ff6b4a] hover:text-white"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            {/* Typographic Single-Column Editorial Navigation (No Images) */}
            <nav aria-label="Main pages" className="my-auto py-6">
              <div className="mb-3 flex items-center justify-between text-[11px] font-semibold tracking-[0.2em] text-[#6d688a] uppercase">
                <span>Menu</span>
                <span>{String(MENU_PAGES.length).padStart(2, "0")} Pages</span>
              </div>

              <div className="divide-y divide-[#16103a]/8 border-y border-[#16103a]/8">
                {MENU_PAGES.map((page) => {
                  const active = location.pathname === page.to;
                  return (
                    <Link
                      key={page.to}
                      to={page.to}
                      data-menu-row
                      data-cursor-hover
                      onClick={() => setMenuOpen(false)}
                      className={`group flex items-center justify-between gap-4 px-2 py-3.5 transition-colors hover:bg-[#f7f7fc] sm:px-3 ${
                        active ? "bg-[#f7f7fc]" : ""
                      }`}
                    >
                      <div className="flex items-baseline gap-4">
                        <span
                          className={`text-xs font-semibold tabular-nums transition-colors ${
                            active
                              ? "text-[#ff6b4a]"
                              : "text-[#8e89ab] group-hover:text-[#5b2ee5]"
                          }`}
                        >
                          {page.num}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-2xl font-medium tracking-[-0.02em] transition-transform duration-300 sm:text-[26px] ${
                                active
                                  ? "text-[#5b2ee5]"
                                  : "text-[#16103a] group-hover:translate-x-1"
                              }`}
                            >
                              {page.label}
                            </span>
                            {active && (
                              <span className="h-2 w-2 rounded-full bg-[#ff6b4a]" />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#6d688a]">{page.subtitle}</p>
                        </div>
                      </div>

                      <span
                        className={`grid size-9 shrink-0 place-items-center rounded-full border transition-all duration-300 ${
                          active
                            ? "border-[#5b2ee5] bg-[#5b2ee5] text-white"
                            : "border-[#16103a]/12 text-[#5d5780] group-hover:border-[#ff6b4a] group-hover:bg-[#ff6b4a] group-hover:text-[#1a0a05]"
                        }`}
                      >
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* Drawer Footer: Account & Campaigns Actions */}
            <div
              data-menu-row
              className="flex flex-wrap items-center justify-between gap-3 pt-4"
            >
              {user ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={getDashboardPath(user.role)}
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full bg-[#5b2ee5] px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                  >
                    Dashboard ({user.role})
                  </Link>
                  <Link
                    to={getProfilePath(user.role)}
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full border border-[#16103a]/15 bg-white px-4 py-2 text-xs font-medium text-[#16103a] transition hover:border-[#5b2ee5]"
                  >
                    My profile
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void clearAuthUser().then(() => {
                        toast.info("Signed out", "You have signed out of your Athar session.");
                      });
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#16103a]/15 bg-white px-4 py-2 text-xs font-medium text-[#16103a] transition hover:border-[#ff6b4a]"
                  >
                    <LogOut size={14} aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full border border-[#16103a]/15 bg-white px-4 py-2 text-xs font-medium text-[#16103a] transition hover:border-[#5b2ee5]"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full bg-[#5b2ee5] px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                  >
                    Register
                  </Link>
                  <Link
                    to="/internal/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full border border-[#5b2ee5]/25 bg-[#eceaff] px-4 py-2 text-xs font-semibold text-[#5b2ee5] transition hover:bg-[#5b2ee5] hover:text-white"
                  >
                    Staff Login
                  </Link>
                </div>
              )}

              <Link
                to="/campaigns"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#ff6b4a] px-5 py-2.5 text-xs font-semibold text-[#1a0a05] transition hover:brightness-105"
              >
                <span>Explore Campaigns</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
