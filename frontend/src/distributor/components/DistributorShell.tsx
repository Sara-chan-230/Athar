import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import gsap from "gsap";
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Gauge,
  History,
  LogOut,
  MapPin,
  Menu,
  Search,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import AtharLogo from "../../components/ui/AtharLogo";
import { PageLoader } from "../../components/ui/LoadingSpinner";
import { useDistributor } from "../DistributorStore";
import { clearAuthUser } from "../../services/authService";
import { publicStorageUrl } from "../../services/apiClient";

const NAV = [
  { section: "Overview", items: [{ label: "Dashboard", path: "/distributor", icon: Gauge, exact: true }] },
  {
    section: "My work",
    items: [
      { label: "My Distributions", path: "/distributor/distributions", icon: ClipboardCheck },
      { label: "Delivery Locations", path: "/distributor/locations", icon: MapPin },
      { label: "Delivery History", path: "/distributor/history", icon: History },
    ],
  },
  {
    section: "Account",
    items: [
      { label: "My Profile", path: "/distributor/profile", icon: UserRound },
      { label: "Notifications", path: "/distributor/notifications", icon: Bell },
      { label: "Settings", path: "/distributor/settings", icon: Settings },
    ],
  },
];

const TITLES: Record<string, { title: string; breadcrumb: string }> = {
  "/distributor": { title: "Dashboard", breadcrumb: "ATHAR / DELIVERY / DASHBOARD" },
  "/distributor/distributions": { title: "My Distributions", breadcrumb: "ATHAR / MY WORK / DISTRIBUTIONS" },
  "/distributor/locations": { title: "Delivery Locations", breadcrumb: "ATHAR / MY WORK / LOCATIONS" },
  "/distributor/history": { title: "Delivery History", breadcrumb: "ATHAR / MY WORK / HISTORY" },
  "/distributor/profile": { title: "My Profile", breadcrumb: "ATHAR / ACCOUNT / PROFILE" },
  "/distributor/notifications": { title: "Notifications", breadcrumb: "ATHAR / ACCOUNT / NOTIFICATIONS" },
  "/distributor/settings": { title: "Settings", breadcrumb: "ATHAR / ACCOUNT / SETTINGS" },
};

export default function DistributorShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { loading, profile, distributions, notifications } = useDistributor();
  const profileImage = publicStorageUrl(profile.photo);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const signOut = () => {
    void clearAuthUser();
    navigate("/internal/login", { replace: true });
  };

  const info = TITLES[location.pathname] ?? TITLES["/distributor"];
  const initials = profile.name.split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const unread = notifications.filter((item) => !item.read).length;
  const searchResults = distributions.filter((item) =>
    `${item.reference} ${item.title} ${item.city}`.toLowerCase().includes(query.trim().toLowerCase()),
  ).slice(0, 5);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !profileMenuRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!headerRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        headerRef.current?.children ?? [],
        { opacity: 0, y: -6 },
        { opacity: 1, y: 0, duration: 0.34, stagger: 0.04, ease: "power2.out", clearProps: "transform" },
      );
    }, headerRef);
    return () => ctx.revert();
  }, []);

  return (
    <div className={`ath-shell${collapsed ? " is-collapsed" : ""}`}>
      {mobileOpen && (
        <div className="ath-drawer-backdrop" style={{ zIndex: 90 }} onClick={() => setMobileOpen(false)} aria-hidden="true" />
      )}

      <aside className={`ath-sidebar${mobileOpen ? " is-mobile-open" : ""}`}>
        <div className="ath-brand">
          <Link to="/" className="ath-brand-lockup text-inherit no-underline hover:text-inherit" aria-label="Athar home" title="Go to home" onClick={() => setMobileOpen(false)}>
            <span className="ath-brand-mark"><AtharLogo size={24} variant="light" /></span>
            <div className="ath-brand-text">
              <div className="ath-brand-name">Athar</div>
              <div className="ath-brand-sub">Impact Control</div>
            </div>
          </Link>
          {mobileOpen && (
            <button type="button" className="md:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation menu">
              <X size={15} />
            </button>
          )}
        </div>
        <button
          type="button"
          className="ath-sidebar-collapse hidden md:grid"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        {NAV.map((group) => (
          <div className="ath-nav-group" key={group.section}>
            <p className="ath-nav-label">{group.section}</p>
            <nav className="ath-nav" aria-label={group.section}>
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={"exact" in item && item.exact}
                  title={collapsed ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `ath-nav-item${isActive ? " is-active" : ""}`}
                >
                  <item.icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.label === "Notifications" && unread > 0 && <span className="ath-nav-badge">{unread}</span>}
                </NavLink>
              ))}
            </nav>
          </div>
        ))}

        <div className="ath-sidebar-foot">
          <div className="ath-admin-card">
            <span className="ath-avatar overflow-hidden">{profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : initials}</span>
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700 }}>{profile.name}</div>
              <div style={{ fontSize: 10.5, color: "rgba(239,237,255,.75)" }}>Field Distributor</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="ath-main">
        <header ref={headerRef} className="ath-topbar">
          <button type="button" className="ath-btn ath-btn-ghost ath-btn-icon ath-mobile-menu-btn" onClick={() => setMobileOpen(true)} aria-label="Open navigation drawer">
            <Menu size={16} />
          </button>
          <div className="ath-header-context">
            <div className="ath-breadcrumb">{info.breadcrumb}</div>
            <div className="ath-header-title">{info.title}</div>
          </div>

          <div className="ath-search" style={{ marginLeft: "auto" }}>
            <Search size={15} aria-hidden="true" />
            <input
              className="ath-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search assigned deliveries"
              aria-label="Search assigned distributions"
            />
            <kbd className="ath-search-shortcut">Ctrl K</kbd>
            {query && (
              <div className="ath-popover" style={{ left: 0, right: 0, width: "100%", padding: 8 }}>
                {searchResults.length ? searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setQuery("");
                      navigate("/distributor/distributions");
                    }}
                    style={{ width: "100%", border: 0, background: "transparent", textAlign: "left", padding: "9px 10px", borderRadius: 8, cursor: "pointer" }}
                  >
                    <strong style={{ display: "block", fontSize: 12.5 }}>{item.reference} · {item.title}</strong>
                    <span style={{ fontSize: 11, color: "var(--ath-mute)" }}>{item.city} · {item.status}</span>
                  </button>
                )) : (
                  <div style={{ padding: 12, fontSize: 12, color: "var(--ath-mute)" }}>No assigned distributions found.</div>
                )}
              </div>
            )}
          </div>

          <button type="button" className="ath-btn ath-btn-ghost ath-btn-icon" onClick={() => navigate("/distributor/notifications")} aria-label="Notifications">
            <Bell size={16} />
          </button>
          <div className="distributor-profile-menu-anchor" ref={profileMenuRef}>
            <button type="button" className="flex h-10 items-center gap-1 rounded-xl border border-[#5b4bdb]/15 bg-white p-1 text-[#5b4bdb] shadow-sm transition hover:border-[#5b4bdb]/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b4bdb]/40" onClick={() => setMenuOpen((value) => !value)} aria-label="Distributor profile menu" aria-expanded={menuOpen} aria-haspopup="menu">
              <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#5b4bdb] text-xs font-semibold text-white">{profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : initials}</span>
              <ChevronDown size={14} className="mr-1 text-[#716d86]" aria-hidden="true" />
            </button>
            {menuOpen && (
              <div className="ath-popover ath-profile-popover" role="menu" aria-label="Distributor account menu" style={{ width: 250, padding: 8 }}>
                <div className="ath-profile-summary" style={{ padding: "10px", borderBottom: "1px solid var(--ath-line)" }}>
                  <span className="ath-profile-avatar overflow-hidden">{profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : initials}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{profile.name}</div>
                    <div style={{ fontSize: 11, color: "var(--ath-mute)" }}>Field Distributor</div>
                  </div>
                  <button type="button" className="distributor-profile-menu-close" onClick={() => setMenuOpen(false)} aria-label="Close account menu"><X size={15} /></button>
                </div>
                <button type="button" className="ath-profile-action" role="menuitem" onClick={() => navigate("/distributor/profile")}><UserRound size={14} /> My Profile</button>
                <button type="button" className="ath-profile-action" role="menuitem" onClick={() => navigate("/distributor/settings")}><Settings size={14} /> Settings</button>
                <button type="button" className="ath-profile-action danger" role="menuitem" onClick={signOut}><LogOut size={14} /> Sign out</button>
              </div>
            )}
          </div>
        </header>
        <nav className="ath-mobile-nav" aria-label="Distributor sections">
          {NAV.flatMap((group) => group.items).map((item) => (
            <NavLink key={item.path} to={item.path} end={item.path === "/distributor"} className={({ isActive }) => `ath-mobile-link${isActive ? " is-active" : ""}`}>
              <item.icon size={14} /> {item.label}
            </NavLink>
          ))}
        </nav>
        <main className="ath-content">{loading ? <PageLoader label="Loading distributor workspace" /> : children}</main>
      </div>
    </div>
  );
}
