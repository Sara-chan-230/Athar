import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import gsap from "gsap";
import {
  Activity,
  AlertTriangle,
  Banknote,
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flag,
  Gauge,
  HeartHandshake,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import { usePageEnter } from "../hooks/motion";
import AtharLogo from "../../components/ui/AtharLogo";
import { clearAuthUser } from "../../services/authService";
import { useAuthUser } from "../../hooks/useAuthUser";
import { publicStorageUrl } from "../../services/apiClient";

interface NavItem {
  label: string;
  path: string;
  icon: typeof Gauge;
  badge?: number;
  exact?: boolean;
}

interface NavGroupDef {
  label: string;
  items: NavItem[];
}

function useNavGroups(): NavGroupDef[] {
  const { state } = useAdmin();

  const aidOpen = state.aidRequests.filter(
    (a) => a.status === "pending" || a.status === "in_review" || a.status === "need_info",
  ).length;
  const volPending =
    state.volunteerProfiles.filter((v) => v.status === "pending").length +
    state.applications.filter((a) => a.status === "pending").length;
  const flagged = state.posts.filter(
    (p) => (p.reports > 0 && p.status !== "hidden") || p.status === "pending",
  ).length;
  const distIssues = state.distributions.filter((d) => d.status === "issue").length;
  const pendingUsers = state.users.filter((u) => u.status === "pending").length;

  return [
    {
      label: "Overview",
      items: [{ label: "Dashboard", path: "/admin", icon: Gauge, exact: true }],
    },
    {
      label: "Operations",
      items: [
        { label: "Campaigns", path: "/admin/campaigns", icon: Flag },
        { label: "Donations", path: "/admin/donations", icon: Banknote },
        { label: "Volunteering", path: "/admin/volunteering", icon: HeartHandshake, badge: volPending },
        { label: "Aid Requests", path: "/admin/aid-requests", icon: ShieldCheck, badge: aidOpen },
        { label: "Distributions", path: "/admin/distributions", icon: Package, badge: distIssues },
      ],
    },
    {
      label: "Community",
      items: [
        { label: "Posts & Moderation", path: "/admin/community", icon: MessageSquare, badge: flagged },
      ],
    },
    {
      label: "Management",
      items: [
        { label: "Users & Roles", path: "/admin/users", icon: Users, badge: pendingUsers },
      ],
    },
    {
      label: "Analytics",
      items: [
        { label: "Statistics & Reports", path: "/admin/analytics", icon: Activity },
      ],
    },
    {
      label: "System",
      items: [
        { label: "Settings & Matrix", path: "/admin/settings", icon: Settings },
      ],
    },
  ];
}

const ROUTE_TITLES: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/campaigns": "Campaign Management",
  "/admin/donations": "Donations & Receipts",
  "/admin/volunteering": "Volunteering",
  "/admin/aid-requests": "Aid Requests",
  "/admin/distributions": "Distributions",
  "/admin/community": "Community & Moderation",
  "/admin/users": "Users & Roles",
  "/admin/analytics": "Statistics & Reports",
  "/admin/settings": "Settings & Permissions",
};

function resolveRouteInfo(pathname: string): { title: string; breadcrumb: string } {
  if (pathname.startsWith("/admin/aid-requests/")) {
    return { title: "Aid Request Review", breadcrumb: "ATHAR / OPERATIONS / AID REQUEST REVIEW" };
  }
  const title = ROUTE_TITLES[pathname] ?? "Control Room";
  const categories: Record<string, string> = {
    "/admin": "OVERVIEW",
    "/admin/campaigns": "OPERATIONS",
    "/admin/donations": "OPERATIONS",
    "/admin/volunteering": "OPERATIONS",
    "/admin/aid-requests": "OPERATIONS",
    "/admin/distributions": "OPERATIONS",
    "/admin/community": "COMMUNITY",
    "/admin/users": "MANAGEMENT",
    "/admin/analytics": "ANALYTICS",
    "/admin/settings": "SYSTEM",
  };
  const category = categories[pathname] ?? "CONTROL CENTER";
  return { title, breadcrumb: `ATHAR / ${category} / ${title}`.toUpperCase() };
}

function NavGroup({
  group,
  activePath,
  collapsed,
  onNavigate,
}: {
  group: NavGroupDef;
  activePath: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const groupRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const root = groupRef.current;
    const indicator = indicatorRef.current;
    if (!root || !indicator) return;

    const active = root.querySelector<HTMLElement>(".is-active");
    if (!active) {
      gsap.to(indicator, { opacity: 0, duration: 0.22, overwrite: true });
      return;
    }

    const y = active.offsetTop;
    const h = active.offsetHeight;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(indicator, { y, height: h, opacity: 1 });
      return;
    }
    gsap.to(indicator, {
      y,
      height: h,
      opacity: 1,
      duration: 0.5,
      ease: "expo.out",
      overwrite: true,
    });
  }, [activePath, group, collapsed]);

  return (
    <div className="ath-nav-group" ref={groupRef}>
      <p className="ath-nav-label">{group.label}</p>
      <nav className="ath-nav" aria-label={group.label}>
        <span ref={indicatorRef} className="ath-nav-indicator" style={{ opacity: 0 }} />
        {group.items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.exact}
            title={collapsed ? item.label : undefined}
            onClick={onNavigate}
            className={({ isActive }) => `ath-nav-item${isActive ? " is-active" : ""}`}
          >
            <item.icon size={17} aria-hidden="true" />
            <span>{item.label}</span>
            {item.badge ? <span className="ath-nav-badge">{item.badge}</span> : null}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

/**
 * ATHAR Control Center shell — Collapsible Deep Night sidebar, mobile drawer,
 * live global search, interactive notifications, profile dropdown & GSAP sweep.
 */
export default function AdminShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { state, actions } = useAdmin();
  const authUser = useAuthUser();
  const adminName = authUser?.full_name || "Administrator";
  const adminInitials = adminName.split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const profileImage = publicStorageUrl(authUser?.avatar_path);
  const groups = useNavGroups();
  const contentRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const notifPanelRef = useRef<HTMLDivElement>(null);
  const profilePanelRef = useRef<HTMLDivElement>(null);
  const signOut = () => {
    clearAuthUser();
    navigate("/internal/login", { replace: true });
  };

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  usePageEnter(contentRef, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const header = headerRef.current;
    if (!header || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        header.children,
        { opacity: 0, y: -6 },
        { opacity: 1, y: 0, duration: 0.38, stagger: 0.035, ease: "power2.out", clearProps: "transform" },
      );
    }, header);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!notifOpen || !notifPanelRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      notifPanelRef.current,
      { opacity: 0, y: -8, scale: 0.98 },
      { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: "power2.out", clearProps: "transform" },
    );
  }, [notifOpen]);

  useEffect(() => {
    if (!profileOpen || !profilePanelRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      profilePanelRef.current,
      { opacity: 0, y: -8, scale: 0.98 },
      { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: "power2.out", clearProps: "transform" },
    );
  }, [profileOpen]);

  useEffect(() => {
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSearchOpen(false);
      setNotifOpen(false);
      setProfileOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        const input = searchRef.current?.querySelector<HTMLInputElement>("input");
        input?.focus();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onShortcut);
    return () => document.removeEventListener("keydown", onShortcut);
  }, []);

  const { title, breadcrumb } = resolveRouteInfo(location.pathname);
  const flatItems = groups.flatMap((g) => g.items);
  const unreadCount = state.notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ id: string; kind: string; title: string; sub: string; route: string }> = [];

    state.campaigns
      .filter((c) => c.title.toLowerCase().includes(q) || c.city.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((c) =>
        results.push({ id: c.id, kind: "Campaign", title: c.title, sub: `${c.city} · ${c.status}`, route: "/admin/campaigns" }),
      );

    state.aidRequests
      .filter((a) => a.beneficiary.toLowerCase().includes(q) || a.reference.toLowerCase().includes(q) || a.title.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((a) =>
        results.push({ id: a.id, kind: "Aid Request", title: `${a.reference} · ${a.beneficiary}`, sub: `${a.category} · ${a.status}`, route: `/admin/aid-requests/${a.id}` }),
      );

    state.donations
      .filter((d) => d.donorName.toLowerCase().includes(q) || d.reference.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((d) =>
        results.push({ id: d.id, kind: "Donation", title: `${d.reference} · ${d.donorName}`, sub: `${d.amount.toLocaleString()} MAD`, route: "/admin/donations" }),
      );

    state.users
      .filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.city.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((u) =>
        results.push({ id: u.id, kind: "User", title: u.name, sub: `${u.role} · ${u.city}`, route: "/admin/users" }),
      );

    return results.slice(0, 8);
  }, [searchQuery, state.campaigns, state.aidRequests, state.donations, state.users]);

  return (
    <div className={`ath-shell${collapsed ? " is-collapsed" : ""}`}>
      {mobileOpen && (
        <div
          className="ath-drawer-backdrop"
          style={{ zIndex: 90 }}
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`ath-sidebar${mobileOpen ? " is-mobile-open" : ""}`}>
        <div className="ath-brand">
          <Link to="/" className="ath-brand-lockup text-inherit no-underline hover:text-inherit" aria-label="Athar home" title="Go to home" onClick={() => setMobileOpen(false)}>
            <span className="ath-brand-mark">
              <AtharLogo size={24} variant="light" />
            </span>
            <div className="ath-brand-text">
              <div className="ath-brand-name">Athar</div>
              <div className="ath-brand-sub">Impact Control</div>
            </div>
          </Link>

          {mobileOpen && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="md:hidden"
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                display: "grid",
                placeItems: "center",
                background: "rgba(255,255,255,.25)",
                border: 0,
                color: "#fff",
              }}
            >
              <X size={15} />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="ath-sidebar-collapse hidden md:grid"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        {groups.map((g) => (
          <NavGroup
            key={g.label}
            group={g}
            activePath={location.pathname}
            collapsed={collapsed && !mobileOpen}
            onNavigate={() => setMobileOpen(false)}
          />
        ))}

        <div className="ath-sidebar-foot">
          <div className="ath-admin-card">
            <span className="ath-avatar overflow-hidden">{profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : adminInitials}</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{adminName}</div>
              <div style={{ fontSize: 11, color: "rgba(239,237,255,.75)" }}>
                Administrator
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            title={collapsed ? "Sign out" : undefined}
            className="ath-nav-item"
            style={{ marginTop: 10, width: "100%", height: 38, fontSize: 12.5, background: "transparent", border: 0, cursor: "pointer" }}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="ath-main">
        <header ref={headerRef} className="ath-topbar">
          <button
            type="button"
            className="ath-btn ath-btn-ghost ath-btn-icon ath-mobile-menu-btn"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation drawer"
          >
            <Menu size={16} aria-hidden="true" />
          </button>

          <div className="ath-header-context">
            <div className="ath-breadcrumb">{breadcrumb}</div>
            <div className="ath-header-title">{title}</div>
          </div>

          {/* Global search */}
          <div ref={searchRef} className="ath-search" style={{ marginLeft: "auto" }}>
            <Search size={15} aria-hidden="true" />
            <input
              className="ath-input"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Search campaigns, donors, requests, users…"
              aria-label="Search the control center"
            />
            <kbd className="ath-search-shortcut">Ctrl K</kbd>
            {searchOpen && searchQuery.trim() && (
              <div className="ath-popover" style={{ left: 0, right: 0, width: "100%", padding: 8 }}>
                {searchResults.length === 0 ? (
                  <div style={{ padding: "12px 10px", fontSize: 12.5, color: "var(--ath-mute)" }}>
                    No records matching “{searchQuery}”.
                  </div>
                ) : (
                  searchResults.map((res) => (
                    <button
                      key={`${res.kind}-${res.id}`}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                        navigate(res.route);
                      }}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        padding: "9px 10px",
                        borderRadius: 10,
                        border: 0,
                        background: "transparent",
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                      className="hover:bg-[#f4f3f8]"
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{res.title}</div>
                        <div style={{ fontSize: 11.5, color: "var(--ath-mute)" }}>{res.sub}</div>
                      </div>
                      <span className="ath-tag neutral">{res.kind}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Notifications dropdown */}
          <div ref={notifRef} style={{ position: "relative" }}>
            <button
              type="button"
              className="ath-btn ath-btn-ghost ath-btn-icon"
              aria-label="Notifications"
              aria-expanded={notifOpen}
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              style={{ position: "relative" }}
            >
              <Bell size={16} aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: 6,
                    right: 7,
                    minWidth: 8,
                    height: 8,
                    borderRadius: 99,
                    background: "var(--ath-coral)",
                    boxShadow: "0 0 0 3px rgba(255,107,74,.25)",
                  }}
                />
              )}
            </button>

            {notifOpen && (
              <div ref={notifPanelRef} className="ath-popover ath-notification-popover" style={{ width: "min(380px, calc(100vw - 32px))" }}>
                <div
                  className="ath-popover-header"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "12px 14px",
                    borderBottom: "1px solid var(--ath-line)",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 13.5 }}>Priority Notifications</strong>
                    <span style={{ fontSize: 11.5, color: "var(--ath-mute)", marginLeft: 8 }}>
                      {unreadCount} unread
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ath-btn ath-btn-quiet ath-btn-sm"
                    onClick={actions.markAllNotificationsRead}
                  >
                    <CheckCheck size={13} aria-hidden="true" />
                    Mark read
                  </button>
                </div>

                <div style={{ maxHeight: 360, overflowY: "auto" }}>
                  {state.notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className="ath-notification-item"
                      onClick={() => {
                        actions.markNotificationRead(n.id);
                        setNotifOpen(false);
                        navigate(n.route);
                      }}
                      style={{
                        width: "100%",
                        display: "flex",
                        gap: 10,
                        padding: "12px 16px",
                        border: 0,
                        borderBottom: "1px solid var(--ath-line)",
                        background: n.read ? "#fff" : "rgba(91,75,219,.045)",
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          marginTop: 5,
                          borderRadius: 99,
                          background: n.read ? "transparent" : "#FF6B4A",
                          flex: "none",
                        }}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{n.title}</div>
                        <div style={{ fontSize: 12, color: "var(--ath-mute)", marginTop: 2, lineHeight: 1.45 }}>
                          {n.message}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--ath-mute)", marginTop: 4 }}>
                          {new Date(n.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                      {n.type === "distribution" || n.type === "report" ? (
                        <AlertTriangle size={14} color="#FF6B4A" style={{ flex: "none", marginTop: 3 }} />
                      ) : null}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Profile menu */}
          <div ref={profileRef} style={{ position: "relative" }}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              aria-label="Administrator profile menu"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className="flex h-10 items-center gap-1 rounded-xl border border-[#5b4bdb]/15 bg-white p-1 text-[#5b4bdb] shadow-sm transition hover:border-[#5b4bdb]/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5b4bdb]/40"
            >
              <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#5b4bdb] text-xs font-semibold text-white">
                {profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : adminInitials}
              </span>
              <ChevronDown size={14} className="mr-1 text-[#716d86]" aria-hidden="true" />
            </button>

            {profileOpen && (
              <div ref={profilePanelRef} className="ath-popover ath-profile-popover" style={{ width: 250, padding: 8 }}>
                <div className="ath-profile-summary" style={{ padding: "10px 10px 12px", borderBottom: "1px solid var(--ath-line)" }}>
                  <span className="ath-profile-avatar overflow-hidden">{profileImage ? <img src={profileImage} alt="" className="h-full w-full object-cover" /> : adminInitials}</span>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ath-ink)" }}>{adminName}</div>
                    <div style={{ fontSize: 11.5, color: "var(--ath-mute)", marginTop: 2 }}>{authUser?.email ?? "Administrator"} · Admin</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/admin/settings")}
                  className="ath-profile-action"
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "9px 10px",
                    marginTop: 4,
                    borderRadius: 10,
                    border: 0,
                    background: "transparent",
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  <Settings size={14} />
                  Settings & Permissions
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className="ath-profile-action danger"
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "9px 10px",
                    borderRadius: 10,
                    border: 0,
                    background: "transparent",
                    fontSize: 13,
                    color: "#e5484d",
                    cursor: "pointer",
                  }}
                >
                  <LogOut size={14} />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        <nav className="ath-mobile-nav" aria-label="Sections">
          {flatItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.exact}
              className={({ isActive }) => `ath-mobile-link${isActive ? " is-active" : ""}`}
            >
              <item.icon size={14} aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <main ref={contentRef} className="ath-content" key={location.pathname}>
          {children}
        </main>
      </div>
    </div>
  );
}
