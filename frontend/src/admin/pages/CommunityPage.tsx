import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  Flag,
  Heart,
  MessageSquare,
  Star,
  Trash2,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import { useSectionReveal } from "../hooks/motion";
import type { CommunityPost, PostStatus } from "../types";
import ConfirmDialog, { type ConfirmRequest } from "../components/ui/ConfirmDialog";
import {
  Counter,
  EmptyState,
  SectionHeader,
  StatusPill,
  shortTime,
} from "../components/ui/primitives";

/* ------------------------------------------------------------------ */
/* Filters                                                             */
/* ------------------------------------------------------------------ */

type FilterKey = "all" | PostStatus;

const TABS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "pending", label: "Pending" },
  { key: "hidden", label: "Hidden" },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/* ------------------------------------------------------------------ */
/* KPI card                                                            */
/* ------------------------------------------------------------------ */

function StatCard({
  label,
  value,
  caption,
  icon,
  tint = "var(--ath-majorelle)",
  soft = "var(--ath-majorelle-soft)",
  tone = "",
}: {
  label: string;
  value: number;
  caption: string;
  icon: ReactNode;
  tint?: string;
  soft?: string;
  tone?: string;
}) {
  return (
    <div className={`ath-kpi ${tone}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="ath-kpi-label">{label}</p>
        <span
          style={{
            width: 30,
            height: 30,
            borderRadius: 10,
            display: "grid",
            placeItems: "center",
            background: soft,
            color: tint,
            flex: "none",
          }}
        >
          {icon}
        </span>
      </div>

      <div className="ath-kpi-value">
        <Counter value={value} />
      </div>

      <p style={{ fontSize: 12, color: "var(--ath-mute)", marginTop: 8, lineHeight: 1.45 }}>
        {caption}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Editorial post card                                                 */
/* ------------------------------------------------------------------ */

function PostCard({
  post,
  onPublish,
  onHide,
  onFeature,
  onRemove,
}: {
  post: CommunityPost;
  onPublish: (post: CommunityPost) => void;
  onHide: (post: CommunityPost) => void;
  onFeature: (post: CommunityPost) => void;
  onRemove: (post: CommunityPost) => void;
}) {
  const hidden = post.status === "hidden";

  return (
    <article
      className="ath-card col-span-12 md:col-span-6 xl:col-span-4"
      style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}
    >
      {/* — cover — */}
      <div style={{ position: "relative" }}>
        {post.image ? (
          <img
            src={post.image}
            alt=""
            loading="lazy"
            style={{
              display: "block",
              width: "100%",
              aspectRatio: "16 / 9",
              objectFit: "cover",
            }}
          />
        ) : (
          <div
            aria-hidden="true"
            style={{
              width: "100%",
              aspectRatio: "16 / 9",
              display: "grid",
              placeItems: "center",
              background:
                "linear-gradient(135deg, var(--ath-majorelle-soft) 0%, var(--ath-coral-soft) 100%)",
              color: "var(--ath-majorelle)",
            }}
          >
            <MessageSquare size={26} />
          </div>
        )}

        <div
          className="flex items-center justify-between"
          style={{ position: "absolute", top: 10, left: 10, right: 10, gap: 8 }}
        >
          <StatusPill status={post.status} />
          {post.featured && (
            <span
              className="ath-tag"
              style={{
                background: "rgba(255,255,255,.92)",
                boxShadow: "var(--ath-shadow-1)",
              }}
            >
              <Star size={11} fill="currentColor" aria-hidden="true" />
              Featured
            </span>
          )}
        </div>

        {post.reports > 0 && (
          <span
            className="ath-protect"
            style={{ position: "absolute", left: 10, bottom: 10, padding: "5px 10px", fontSize: 11 }}
          >
            <Flag size={12} aria-hidden="true" />
            {post.reports} report{post.reports > 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* — body — */}
      <div
        className="ath-card-pad"
        style={{ display: "flex", flexDirection: "column", flex: 1 }}
      >
        <h3
          className="ath-serif"
          style={{ fontSize: 20, lineHeight: 1.2, margin: 0, color: "var(--ath-ink)" }}
        >
          {post.title}
        </h3>

        <p
          style={{
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            fontSize: 13.5,
            lineHeight: 1.6,
            color: "var(--ath-mute)",
            margin: "10px 0 0",
          }}
        >
          {post.excerpt}
        </p>

        {/* author */}
        <div className="flex items-center" style={{ gap: 10, marginTop: 16 }}>
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              display: "grid",
              placeItems: "center",
              fontSize: 11.5,
              fontWeight: 600,
              color: "#fff",
              background:
                "linear-gradient(140deg, var(--ath-majorelle), #8b7bff 55%, var(--ath-coral))",
              flex: "none",
            }}
          >
            {initials(post.author)}
          </span>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {post.author}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--ath-mute)", marginTop: 1 }}>
              {post.authorRole} · {post.city}
            </div>
          </div>
        </div>

        {/* stats */}
        <div
          className="flex flex-wrap items-center"
          style={{ gap: 14, marginTop: 14, fontSize: 12.5, color: "var(--ath-mute)" }}
        >
          <span className="flex items-center" style={{ gap: 5 }}>
            <Heart size={13} aria-hidden="true" />
            {post.likes}
          </span>
          <span className="flex items-center" style={{ gap: 5 }}>
            <MessageSquare size={13} aria-hidden="true" />
            {post.comments}
          </span>
          <span
            className="flex items-center"
            style={{
              gap: 5,
              color: post.reports > 0 ? "var(--ath-coral)" : undefined,
              fontWeight: post.reports > 0 ? 700 : 400,
            }}
          >
            <Flag size={13} aria-hidden="true" />
            {post.reports}
          </span>
          <span style={{ marginLeft: "auto", flex: "none" }}>{shortTime(post.publishedAt)}</span>
        </div>

        {/* actions */}
        <div
          className="flex flex-wrap items-center"
          style={{
            gap: 8,
            marginTop: "auto",
            paddingTop: 16,
            borderTop: "1px solid var(--ath-line)",
          }}
        >
          {post.status !== "published" && (
            <button
              type="button"
              className="ath-btn ath-btn-primary ath-btn-sm"
              onClick={() => onPublish(post)}
            >
              <Check size={14} aria-hidden="true" />
              Publish
            </button>
          )}

          <button type="button" className="ath-btn ath-btn-quiet ath-btn-sm" onClick={() => onHide(post)}>
            {hidden ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
            {hidden ? "Unhide" : "Hide"}
          </button>

          <button
            type="button"
            className="ath-btn ath-btn-quiet ath-btn-sm"
            onClick={() => onFeature(post)}
            aria-pressed={post.featured}
          >
            <Star size={14} fill={post.featured ? "currentColor" : "none"} aria-hidden="true" />
            {post.featured ? "Unfeature" : "Feature"}
          </button>

          <button
            type="button"
            className="ath-btn ath-btn-quiet ath-btn-sm ath-btn-icon"
            style={{ marginLeft: "auto", color: "var(--ath-danger)" }}
            aria-label={`Remove “${post.title}”`}
            onClick={() => onRemove(post)}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function CommunityPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<FilterKey>("all");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  useSectionReveal(rootRef);

  const posts = state.posts;
  const publishedCount = posts.filter((p) => p.status === "published").length;
  const pendingCount = posts.filter((p) => p.status === "pending").length;
  const flagged = posts.filter((p) => p.reports > 0 && p.status !== "hidden");
  const reported = posts.filter((p) => p.reports > 0);

  const filtered = useMemo(
    () =>
      posts.filter(
        (p) => (tab === "all" || p.status === tab) && (!featuredOnly || p.featured),
      ),
    [posts, tab, featuredOnly],
  );

  const countFor = (key: FilterKey) =>
    posts.filter((p) => key === "all" || p.status === key).length;

  const askPublish = (post: CommunityPost) =>
    setConfirm({
      title: "Publish this post?",
      message: `“${post.title}” will become visible to the whole community immediately.`,
      confirmLabel: "Publish post",
      tone: "primary",
      icon: "archive",
      onConfirm: () => {
        actions.patchPost(post.id, { status: "published" });
        setConfirm(null);
      },
      onCancel: () => setConfirm(null),
    });

  const askRemove = (post: CommunityPost) =>
    setConfirm({
      title: "Remove this post?",
      message: `“${post.title}” will be permanently deleted from the community feed. This cannot be undone.`,
      confirmLabel: "Remove post",
      tone: "danger",
      icon: "alert",
      reasonLabel: "Moderation note",
      reasonPlaceholder: "Why is this post being removed?",
      reasonHint: "Stored with the moderation record (prototype only).",
      onConfirm: () => {
        actions.removePost(post.id);
        setConfirm(null);
      },
      onCancel: () => setConfirm(null),
    });

  const hide = (post: CommunityPost) =>
    actions.patchPost(post.id, { status: post.status === "hidden" ? "pending" : "hidden" });

  const feature = (post: CommunityPost) =>
    actions.patchPost(post.id, { featured: !post.featured });

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Editorial"
        title="Community"
        description="Moderate member stories, curate what leads the feed and keep flagged content under control."
        actions={
          <span className="ath-tag coral">
            <Flag size={12} aria-hidden="true" />
            {flagged.length} flagged
          </span>
        }
      />

      {/* ============ REPORTED CONTENT ============ */}
      {reported.length > 0 && (
        <section data-enter className="ath-card" style={{ marginBottom: 24 }}>
          <div className="ath-card-pad">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center" style={{ gap: 12 }}>
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 13,
                    display: "grid",
                    placeItems: "center",
                    background: "var(--ath-coral-soft)",
                    color: "var(--ath-coral)",
                    flex: "none",
                  }}
                >
                  <AlertTriangle size={18} aria-hidden="true" />
                </span>
                <div>
                  <p className="ath-eyebrow" style={{ color: "var(--ath-coral)" }}>
                    Priority review
                  </p>
                  <h2 className="ath-serif" style={{ fontSize: 23, margin: "4px 0 0" }}>
                    Reported content
                  </h2>
                </div>
              </div>
              <span className="ath-protect">
                <Flag size={13} aria-hidden="true" />
                {reported.reduce((s, p) => s + p.reports, 0)} open reports across{" "}
                {reported.length} post{reported.length > 1 ? "s" : ""}
              </span>
            </div>

            <div style={{ display: "grid", gap: 10, marginTop: 18 }}>
              {reported.map((p) => {
                const done = p.status === "hidden";
                return (
                  <div
                    key={p.id}
                    className={`ath-task ${done ? "" : "critical"}`}
                    style={{ cursor: "default" }}
                  >
                    <span
                      className="ath-task-count"
                      style={{ color: done ? "var(--ath-mute)" : "var(--ath-coral)" }}
                    >
                      {p.reports}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span
                        style={{
                          display: "block",
                          fontSize: 14,
                          fontWeight: 600,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {p.title}
                      </span>
                      <span
                        style={{
                          display: "block",
                          fontSize: 12.5,
                          color: "var(--ath-mute)",
                          marginTop: 3,
                        }}
                      >
                        {p.author} · {p.city} · flagged by the community
                      </span>
                    </span>
                    <StatusPill status={p.status} />
                    {done ? (
                      <span style={{ fontSize: 12, color: "var(--ath-mute)", flex: "none" }}>
                        Already hidden
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="ath-btn ath-btn-coral ath-btn-sm"
                        onClick={() => actions.patchPost(p.id, { status: "hidden" })}
                      >
                        Review &amp; hide
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ============ STATS ============ */}
      <section
        data-enter
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
          gap: 18,
          marginBottom: 24,
        }}
      >
        <StatCard
          label="Published"
          value={publishedCount}
          caption="Live on the community feed"
          icon={<Check size={15} aria-hidden="true" />}
        />
        <StatCard
          label="Awaiting review"
          value={pendingCount}
          caption="Submitted, not yet visible"
          icon={<Eye size={15} aria-hidden="true" />}
          soft="var(--ath-warning-soft)"
          tint="var(--ath-warning)"
        />
        <StatCard
          label="Flagged"
          value={flagged.length}
          caption="Reports open, post still visible"
          icon={<Flag size={15} aria-hidden="true" />}
          soft="var(--ath-coral-soft)"
          tint="var(--ath-coral)"
          tone="tone-coral"
        />
      </section>

      {/* ============ FILTERS ============ */}
      <div
        data-enter
        className="flex flex-wrap items-center justify-between gap-3"
        style={{ marginBottom: 22 }}
      >
        <div className="ath-tabs" role="tablist" aria-label="Filter posts by status">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`ath-tab${tab === t.key ? " is-active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              <span className="ath-tab-count">{countFor(t.key)}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`ath-btn ${featuredOnly ? "ath-btn-coral" : "ath-btn-quiet"} ath-btn-sm`}
          aria-pressed={featuredOnly}
          onClick={() => setFeaturedOnly((v) => !v)}
        >
          <Star size={14} fill={featuredOnly ? "currentColor" : "none"} aria-hidden="true" />
          Featured only
        </button>
      </div>

      {/* ============ GRID ============ */}
      <div data-reveal className="ath-grid-12">
        {filtered.length === 0 ? (
          <div className="col-span-12">
            <div className="ath-card ath-card-pad">
              <EmptyState
                icon={<MessageSquare size={24} aria-hidden="true" />}
                title="Nothing to review here"
                description="No post matches the current status filter. Try another tab or switch off the featured-only view."
                action={
                  <button
                    type="button"
                    className="ath-btn ath-btn-quiet"
                    onClick={() => {
                      setTab("all");
                      setFeaturedOnly(false);
                    }}
                  >
                    Reset filters
                  </button>
                }
              />
            </div>
          </div>
        ) : (
          filtered.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onPublish={askPublish}
              onHide={hide}
              onFeature={feature}
              onRemove={askRemove}
            />
          ))
        )}
      </div>

      <ConfirmDialog request={confirm} />
    </div>
  );
}
