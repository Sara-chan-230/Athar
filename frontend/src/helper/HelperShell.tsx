import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import gsap from "gsap";
import {
  Bell, BookOpen, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, CircleDollarSign,
  Check, Compass, Gauge, HeartHandshake, History, LogOut, Menu, Search, Settings,
  UserRound, UserRoundCheck, X,
} from "lucide-react";
import AtharLogo from "../components/ui/AtharLogo";
import { PageLoader } from "../components/ui/LoadingSpinner";
import { usePageEnter } from "../admin/hooks/motion";
import { useHelper } from "./HelperStore";
import { publicStorageUrl } from "../services/apiClient";

type IconType = typeof Gauge;
interface HelperNavItem { label: string; path: string; icon: IconType; exact?: boolean }
interface HelperNavGroup { label: string; items: HelperNavItem[] }

const GROUPS: HelperNavGroup[] = [
  { label: "Overview", items: [{ label: "Dashboard", path: "/helper", icon: Gauge, exact: true }] },
  { label: "Discover", items: [{ label: "Campaigns", path: "/campaigns", icon: Compass }] },
  { label: "My contributions", items: [
    { label: "My Donations", path: "/helper/donations", icon: CircleDollarSign },
    { label: "My Volunteering", path: "/helper/volunteering", icon: HeartHandshake },
    { label: "Volunteer Profile", path: "/helper/volunteer-profile", icon: UserRoundCheck },
    { label: "My Activities", path: "/helper/activities", icon: History },
  ] },
  { label: "Account", items: [
    { label: "My Profile", path: "/helper/profile", icon: UserRound },
    { label: "Settings", path: "/helper/settings", icon: Settings },
  ] },
];

const ROUTES: Record<string, { title: string; section: string }> = {
  "/helper": { title: "Dashboard", section: "OVERVIEW" },
  "/helper/donations": { title: "My Donations", section: "MY CONTRIBUTIONS" },
  "/helper/volunteering": { title: "My Volunteering", section: "MY CONTRIBUTIONS" },
  "/helper/volunteer-profile": { title: "Volunteer Profile", section: "MY CONTRIBUTIONS" },
  "/helper/activities": { title: "My Activities", section: "MY CONTRIBUTIONS" },
  "/helper/profile": { title: "My Profile", section: "ACCOUNT" },
  "/helper/settings": { title: "Settings", section: "ACCOUNT" },
};

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "H";
}

function NavGroup({ group, activePath, collapsed, onNavigate }: {
  group: HelperNavGroup;
  activePath: string;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const indicator = indicatorRef.current;
    const active = root?.querySelector<HTMLElement>(".is-active");
    if (!root || !indicator || !active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(indicator, { y: active.offsetTop, height: active.offsetHeight, opacity: 1 });
      return;
    }
    gsap.to(indicator, {
      y: active.offsetTop,
      height: active.offsetHeight,
      opacity: 1,
      duration: 0.42,
      ease: "expo.out",
      overwrite: true,
    });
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

export default function HelperShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    profile, donations, campaigns, participations, notifications, isLoading, loadError,
    markNotificationRead, markAllNotificationsRead, notify,
  } = useHelper();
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
  const page = ROUTES[location.pathname] ?? ROUTES["/helper"];
  const pendingCount = Number(profile.volunteerProfileStatus !== "approved") +
    participations.filter((item) => item.status === "Pending").length;
  const unreadNotificationCount = notifications.filter((item) => !item.isRead).length;
  const searchResults = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return [];
    return [
      ...campaigns.filter((campaign) => `${campaign.title} ${campaign.city} ${campaign.category.name}`.toLowerCase().includes(query))
        .slice(0, 4)
        .map((campaign) => ({ id: `c-${campaign.id}`, label: campaign.title, detail: `${campaign.category.name} · ${campaign.city}`, route: `/campaigns?id=${campaign.id}` })),
      ...donations.filter((donation) => `${donation.campaignTitle} ${donation.reference}`.toLowerCase().includes(query)
        || donation.reference.toLowerCase().includes(query))
        .slice(0, 3)
        .map((donation) => ({ id: `d-${donation.id}`, label: donation.campaignTitle, detail: `${donation.reference} · ${donation.amount.toLocaleString()} MAD`, route: "/helper/donations" })),
    ].slice(0, 6);
  }, [campaigns, donations, search]);

  usePageEnter(contentRef, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!headerRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const context = gsap.context(() => {
      gsap.fromTo(headerRef.current?.children ?? [], { opacity: 0, y: -6 }, {
        opacity: 1, y: 0, duration: 0.34, stagger: 0.035, ease: "power2.out", clearProps: "transform",
      });
    }, headerRef);
    return () => context.revert();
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
      notify("error", "Could not sign out", "Your browser could not clear the local session.");
    }
  };

  const openNotification = (id: string, route: string, isRead: boolean) => {
    if (!isRead) void markNotificationRead(id);
    setNotificationsOpen(false);
    navigate(route);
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
      {GROUPS.map((group) => <NavGroup key={group.label} group={group} activePath={location.pathname} collapsed={collapsed && !mobileOpen} onNavigate={() => setMobileOpen(false)} />)}
      <div className="ath-sidebar-foot">
        <div className="ath-admin-card"><span className="ath-avatar overflow-hidden">{profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : initials(profile.fullName)}</span><div style={{ minWidth: 0 }}><div className="helper-sidebar-name">{profile.fullName}</div><div className="helper-sidebar-role">Helper account</div></div></div>
        <button type="button" onClick={logout} title={collapsed ? "Sign out" : undefined} className="ath-nav-item helper-logout"><LogOut size={15} aria-hidden="true" /><span>Sign out</span></button>
      </div>
    </aside>

    <div className="ath-main">
      <header ref={headerRef} className="ath-topbar">
        <button type="button" className="ath-btn ath-btn-ghost ath-btn-icon ath-mobile-menu-btn" onClick={() => setMobileOpen(true)} aria-label="Open navigation drawer"><Menu size={16} aria-hidden="true" /></button>
        <div className="ath-header-context"><div className="ath-breadcrumb">{`ATHAR / ${page.section} / ${page.title}`.toUpperCase()}</div><div className="ath-header-title">{page.title}</div></div>
        <div ref={searchRef} className="ath-search helper-topbar-search">
          <Search size={15} aria-hidden="true" />
          <input className="ath-input" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setSearchOpen(true); }} onFocus={() => setSearchOpen(true)} placeholder="Search campaigns or donations" aria-label="Search campaigns or donations" />
          <kbd className="ath-search-shortcut">Ctrl K</kbd>
          {searchOpen && search.trim() && <div className="ath-popover helper-search-popover">
            {searchResults.length ? searchResults.map((item) => <button key={item.id} type="button" className="helper-search-result" onClick={() => { setSearchOpen(false); setSearch(""); navigate(item.route); }}><span><strong>{item.label}</strong><small>{item.detail}</small></span><BookOpen size={14} /></button>) : <div className="helper-search-empty">No matching campaign or donation.</div>}
          </div>}
        </div>
        <div ref={notificationRef} className="helper-popover-anchor">
          <button type="button" className="ath-btn ath-btn-ghost ath-btn-icon" aria-label="Notifications and attention" aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen((value) => !value); setProfileOpen(false); }}><Bell size={16} />{unreadNotificationCount + pendingCount > 0 && <span className="helper-notification-count">{unreadNotificationCount + pendingCount}</span>}</button>
          {notificationsOpen && <div className="ath-popover helper-notification-popover">
            <div className="helper-popover-heading"><strong>Notifications</strong><button type="button" disabled={unreadNotificationCount === 0} onClick={() => { void markAllNotificationsRead(); }}>Mark all read</button></div>
            {notifications.slice(0, 6).map((item) => <div className={`helper-notification-record${item.isRead ? "" : " is-unread"}`} key={item.id}>
              <button type="button" className="helper-notification-open" onClick={() => openNotification(item.id, item.route, item.isRead)}>
                <Bell size={14} aria-hidden="true" />
                <span><strong>{item.title}</strong><small>{item.message || new Date(item.createdAt).toLocaleDateString()}</small></span>
              </button>
              {!item.isRead && <button type="button" className="helper-notification-read" aria-label={`Mark ${item.title} as read`} onClick={() => { void markNotificationRead(item.id); }}><Check size={15} aria-hidden="true" /></button>}
            </div>)}
            {notifications.length === 0 && <p className="helper-popover-empty">No notifications yet.</p>}
            <div className="helper-popover-heading"><strong>Needs your attention</strong><span>{pendingCount}</span></div>
            {profile.volunteerProfileStatus === "pending_review" && <button type="button" onClick={() => { setNotificationsOpen(false); navigate("/helper/volunteer-profile"); }}><HeartHandshake size={15} /><span><strong>Volunteer profile under review</strong><small>Approval is separate from session registration.</small></span></button>}
            {(profile.volunteerProfileStatus === "not_started" || profile.volunteerProfileStatus === "in_progress" || profile.volunteerProfileStatus === "changes_requested") && <button type="button" onClick={() => { setNotificationsOpen(false); navigate("/helper/volunteer-profile"); }}><HeartHandshake size={15} /><span><strong>{profile.volunteerProfileStatus === "changes_requested" ? "Volunteer profile needs updates" : "Complete your volunteer profile"}</strong><small>{profile.volunteerReviewNote || "Complete the required profile details to request sessions."}</small></span></button>}
            {participations.filter((item) => item.status === "Pending").map((item) => <button type="button" key={item.id} onClick={() => { setNotificationsOpen(false); navigate("/helper/volunteering"); }}><CalendarDays size={15} /><span><strong>Session request awaiting confirmation</strong><small>{item.sessionTitle}</small></span></button>)}
            {pendingCount === 0 && <p className="helper-popover-empty">You're all caught up.</p>}
          </div>}
        </div>
        <div ref={profileRef} className="helper-popover-anchor">
          <button type="button" className="flex h-10 items-center gap-1 rounded-xl border border-[#5b4bdb]/15 bg-white p-1 text-[#5b4bdb] shadow-sm transition hover:border-[#5b4bdb]/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b4bdb]/40" aria-label="Helper profile menu" aria-expanded={profileOpen} aria-haspopup="menu" onClick={() => { setProfileOpen((value) => !value); setNotificationsOpen(false); }}>
            <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#5b4bdb] text-xs font-semibold text-white">{profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : initials(profile.fullName)}</span>
            <ChevronDown size={14} className="mr-1 text-[#716d86]" aria-hidden="true" />
          </button>
          {profileOpen && <div className="ath-popover helper-profile-popover">
            <div className="helper-profile-summary"><span className="ath-profile-avatar overflow-hidden">{profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : initials(profile.fullName)}</span><span><strong>{profile.fullName}</strong><small>{profile.email}</small></span></div>
            <Link to="/helper/profile" onClick={() => setProfileOpen(false)}><UserRound size={14} /> My Profile</Link>
            <Link to="/helper/settings" onClick={() => setProfileOpen(false)}><Settings size={14} /> Settings</Link>
            <button type="button" onClick={logout}><LogOut size={14} /> Sign out</button>
          </div>}
        </div>
      </header>
      <nav className="ath-mobile-nav" aria-label="Helper sections">
        {GROUPS.flatMap((group) => group.items).map((item) => <NavLink key={item.path} to={item.path} end={item.exact} className={({ isActive }) => `ath-mobile-link${isActive ? " is-active" : ""}`}><item.icon size={14} />{item.label}</NavLink>)}
      </nav>
      <main className="ath-content" ref={contentRef}>
        {loadError && <div className="helper-profile-feedback" role="alert"><strong>Dashboard connection issue</strong><p>{loadError}</p></div>}
        {isLoading ? <PageLoader label="Loading helper workspace" /> : children}
      </main>
    </div>
  </div>;
}
