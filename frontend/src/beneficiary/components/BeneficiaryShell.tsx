import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import gsap from "gsap";
import {
  Bell, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Gauge, HandHeart,
  LogOut, Menu, Search, Settings, UserRound, X,
} from "lucide-react";
import AtharLogo from "../../components/ui/AtharLogo";
import { PageLoader } from "../../components/ui/LoadingSpinner";
import { usePageEnter } from "../../admin/hooks/motion";
import { useBeneficiary } from "../BeneficiaryStore";
import { publicStorageUrl } from "../../services/apiClient";

type IconType = typeof Gauge;
interface NavItem { label: string; path: string; icon: IconType; exact?: boolean }
interface NavGroup { label: string; items: NavItem[] }

const GROUPS: NavGroup[] = [
  { label: "Overview", items: [{ label: "Dashboard", path: "/beneficiary", icon: Gauge, exact: true }] },
  { label: "My assistance", items: [
    { label: "My Aid Requests", path: "/beneficiary/requests", icon: ClipboardList },
    { label: "My Distributions", path: "/beneficiary/distributions", icon: HandHeart },
  ] },
  { label: "Account", items: [
    { label: "My Profile", path: "/beneficiary/profile", icon: UserRound },
    { label: "Notifications", path: "/beneficiary/notifications", icon: Bell },
    { label: "Settings", path: "/beneficiary/settings", icon: Settings },
  ] },
];

const ROUTES: Record<string, { title: string; section: string }> = {
  "/beneficiary": { title: "Dashboard", section: "OVERVIEW" },
  "/beneficiary/requests": { title: "My Aid Requests", section: "MY ASSISTANCE" },
  "/beneficiary/distributions": { title: "My Distributions", section: "MY ASSISTANCE" },
  "/beneficiary/profile": { title: "My Profile", section: "ACCOUNT" },
  "/beneficiary/notifications": { title: "Notifications", section: "ACCOUNT" },
  "/beneficiary/settings": { title: "Settings", section: "ACCOUNT" },
};

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "B";
}

function NavGroupView({ group, activePath, collapsed, onNavigate }: {
  group: NavGroup;
  activePath: string;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const indicator = indicatorRef.current;
    const active = root?.querySelector<HTMLElement>(".is-active");
    if (!root || !indicator || !active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(indicator, { y: active.offsetTop, height: active.offsetHeight, opacity: 1 });
      return;
    }
    gsap.to(indicator, { y: active.offsetTop, height: active.offsetHeight, opacity: 1, duration: 0.35, ease: "expo.out", overwrite: true });
  }, [activePath, collapsed, group]);

  return <div className="ath-nav-group" ref={rootRef}>
    <p className="ath-nav-label">{group.label}</p>
    <nav className="ath-nav" aria-label={group.label}>
      <span ref={indicatorRef} className="ath-nav-indicator" style={{ opacity: 0 }} />
      {group.items.map((item) => <NavLink
        key={item.path}
        to={item.path}
        end={item.exact}
        title={collapsed ? item.label : undefined}
        onClick={onNavigate}
        className={({ isActive }) => `ath-nav-item${isActive ? " is-active" : ""}`}
      >
        <item.icon size={17} aria-hidden="true" />
        <span>{item.label}</span>
      </NavLink>)}
    </nav>
  </div>;
}

export default function BeneficiaryShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    profile, requests, distributions, notifications, markNotificationRead, markAllNotificationsRead,
    isLoading, loadError, reload,
  } = useBeneficiary();
  const profileImage = publicStorageUrl(profile.photo);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const page = ROUTES[location.pathname] ?? ROUTES["/beneficiary"];
  const unreadCount = notifications.filter((item) => !item.read).length;
  const searchResults = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return [];
    return [
      ...requests.filter((item) => `${item.reference} ${item.title} ${item.category}`.toLowerCase().includes(query))
        .slice(0, 4)
        .map((item) => ({ id: item.id, label: item.reference, detail: `${item.category} · ${item.title}`, route: `/beneficiary/requests?request=${encodeURIComponent(item.id)}` })),
      ...distributions.filter((item) => `${item.reference} ${item.title}`.toLowerCase().includes(query))
        .slice(0, 2)
        .map((item) => ({ id: item.id, label: item.reference, detail: item.title, route: `/beneficiary/distributions?distribution=${encodeURIComponent(item.id)}` })),
    ].slice(0, 5);
  }, [distributions, requests, search]);

  usePageEnter(contentRef, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const context = headerRef.current;
    if (!context || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animationContext = gsap.context(() => {
      gsap.fromTo(context.children, { opacity: 0, y: -5 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.03, ease: "power2.out", clearProps: "transform" });
    }, context);
    return () => animationContext.revert();
  }, []);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notificationRef.current && !notificationRef.current.contains(target)) setNotificationsOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
        setMobileOpen(false);
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.querySelector("input")?.focus();
        setSearchOpen(true);
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const logout = () => {
    try {
      sessionStorage.removeItem("athar.auth.user");
      localStorage.removeItem("athar.auth.user");
      window.dispatchEvent(new Event("athar-auth-change"));
      navigate("/login");
    } catch {
      navigate("/login");
    }
  };

  return <div className={`ath-shell${collapsed ? " is-collapsed" : ""}`}>
    {mobileOpen && <div className="ath-drawer-backdrop" style={{ zIndex: 90 }} onClick={() => setMobileOpen(false)} aria-hidden="true" />}
    <aside className={`ath-sidebar${mobileOpen ? " is-mobile-open" : ""}`}>
      <div className="ath-brand">
        <Link to="/" className="ath-brand-lockup text-inherit no-underline hover:text-inherit" aria-label="Athar home" title="Go to home" onClick={() => setMobileOpen(false)}>
          <span className="ath-brand-mark"><AtharLogo size={24} variant="light" /></span>
          <div className="ath-brand-text"><div className="ath-brand-name">Athar</div><div className="ath-brand-sub">Impact Control</div></div>
        </Link>
        {mobileOpen && <button type="button" className="md:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation menu"><X size={15} /></button>}
      </div>
      <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="ath-sidebar-collapse hidden md:grid">
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
      {GROUPS.map((group) => <NavGroupView key={group.label} group={group} activePath={location.pathname} collapsed={collapsed && !mobileOpen} onNavigate={() => setMobileOpen(false)} />)}
      <div className="ath-sidebar-foot">
        <div className="ath-admin-card"><span className="ath-avatar overflow-hidden">{profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : initials(profile.fullName)}</span><div className="beneficiary-sidebar-name-wrap"><div className="beneficiary-sidebar-name">{profile.fullName}</div><div className="beneficiary-sidebar-role">Beneficiary account</div></div></div>
        <button type="button" onClick={logout} title={collapsed ? "Sign out" : undefined} className="ath-nav-item beneficiary-logout"><LogOut size={15} aria-hidden="true" /><span>Sign out</span></button>
      </div>
    </aside>
    <div className="ath-main">
      <header ref={headerRef} className="ath-topbar">
        <button type="button" className="ath-btn ath-btn-ghost ath-btn-icon ath-mobile-menu-btn" onClick={() => setMobileOpen(true)} aria-label="Open navigation drawer"><Menu size={16} aria-hidden="true" /></button>
        <div className="ath-header-context"><div className="ath-breadcrumb">{`ATHAR / ${page.section} / ${page.title}`.toUpperCase()}</div><div className="ath-header-title">{page.title}</div></div>
        <div ref={searchRef} className="ath-search beneficiary-topbar-search">
          <Search size={15} aria-hidden="true" />
          <input className="ath-input" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setSearchOpen(true); }} onFocus={() => setSearchOpen(true)} placeholder="Search requests or distributions" aria-label="Search aid requests or distributions" />
          <kbd className="ath-search-shortcut">Ctrl K</kbd>
          {searchOpen && search.trim() && <div className="ath-popover beneficiary-search-popover">
            {searchResults.length ? searchResults.map((item) => <button key={item.id} type="button" onClick={() => { setSearchOpen(false); setSearch(""); navigate(item.route); }}><span><strong>{item.label}</strong><small>{item.detail}</small></span><Search size={14} /></button>) : <div className="beneficiary-popover-empty">No matching request or distribution.</div>}
          </div>}
        </div>
        <div ref={notificationRef} className="beneficiary-popover-anchor">
          <button type="button" className="ath-btn ath-btn-ghost ath-btn-icon" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen((value) => !value); setProfileOpen(false); }}><Bell size={16} />{unreadCount > 0 && <span className="beneficiary-notification-count">{unreadCount}</span>}</button>
          {notificationsOpen && <div className="ath-popover beneficiary-notification-popover">
            <div className="beneficiary-popover-heading"><strong>Notifications</strong><button type="button" disabled={!unreadCount} onClick={markAllNotificationsRead}>Mark all read</button></div>
            {notifications.slice(0, 5).map((item) => <button type="button" key={item.id} className={item.read ? "" : "is-unread"} onClick={() => { markNotificationRead(item.id); setNotificationsOpen(false); navigate(item.route); }}><span><strong>{item.title}</strong><small>{item.message}</small></span></button>)}
            {!notifications.length && <p className="beneficiary-popover-empty">No updates yet.</p>}
            <Link to="/beneficiary/notifications" onClick={() => setNotificationsOpen(false)}>View all notifications</Link>
          </div>}
        </div>
        <div ref={profileRef} className="beneficiary-popover-anchor">
          <button type="button" className="flex h-10 items-center gap-1 rounded-xl border border-[#5b4bdb]/15 bg-white p-1 text-[#5b4bdb] shadow-sm transition hover:border-[#5b4bdb]/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b4bdb]/40" aria-label="Beneficiary profile menu" aria-expanded={profileOpen} aria-haspopup="menu" onClick={() => { setProfileOpen((value) => !value); setNotificationsOpen(false); }}>
            <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#5b4bdb] text-xs font-semibold text-white">{profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : initials(profile.fullName)}</span>
            <ChevronDown size={14} className="mr-1 text-[#716d86]" aria-hidden="true" />
          </button>
          {profileOpen && <div className="ath-popover beneficiary-profile-popover">
            <div className="beneficiary-profile-summary"><span className="ath-profile-avatar overflow-hidden">{profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : initials(profile.fullName)}</span><span><strong>{profile.fullName}</strong><small>{profile.email}</small></span></div>
            <Link to="/beneficiary/profile" onClick={() => setProfileOpen(false)}><UserRound size={14} /> My Profile</Link>
            <Link to="/beneficiary/settings" onClick={() => setProfileOpen(false)}><Settings size={14} /> Settings</Link>
            <button type="button" onClick={logout}><LogOut size={14} /> Sign out</button>
          </div>}
        </div>
      </header>
      <nav className="ath-mobile-nav" aria-label="Beneficiary sections">
        {GROUPS.flatMap((group) => group.items).map((item) => <NavLink key={item.path} to={item.path} end={item.exact} className={({ isActive }) => `ath-mobile-link${isActive ? " is-active" : ""}`}><item.icon size={14} />{item.label}</NavLink>)}
      </nav>
      <main className="ath-content" ref={contentRef}>
        {isLoading
          ? <PageLoader label="Loading beneficiary dashboard" className="min-h-[50vh]" />
          : loadError
            ? <div className="beneficiary-page"><section className="ath-card ath-card-pad" role="alert"><h2>Beneficiary data is unavailable</h2><p>{loadError}</p><button type="button" className="ath-btn ath-btn-primary" onClick={() => { void reload(); }}>Try again</button></section></div>
            : children}
      </main>
    </div>
  </div>;
}
