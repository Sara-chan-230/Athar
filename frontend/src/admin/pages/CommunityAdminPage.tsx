import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Layers,
  Pin,
  Plus,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import { useAdmin } from "../state/AdminStore";
import type { CommunityPost, MediaType, PostStatus } from "../types";
import { EmptyState, SectionHeader, StatusPill, shortTime } from "../components/ui/primitives";
import ConfirmDialog, { type ConfirmRequest } from "../components/ui/ConfirmDialog";
import Drawer from "../components/ui/Drawer";
import { useSectionReveal } from "../hooks/motion";

const PRESET_MEDIA = [
  "/images/volunteering.jpg",
  "/images/education.jpg",
  "/images/health.jpg",
  "/images/life.jpg",
  encodeURI("/images/help and assistance.jpg"),
];

export default function CommunityAdminPage() {
  const { state, actions } = useAdmin();
  const rootRef = useRef<HTMLDivElement>(null);
  useSectionReveal(rootRef, { stagger: 0.05 });

  const [view, setView] = useState<"posts" | "moderation">("posts");
  const [statusFilter, setStatusFilter] = useState<"all" | PostStatus>("all");
  const [query, setQuery] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);

  // Composer state
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [category, setCategory] = useState("Announcement");
  const [city, setCity] = useState("Rabat");
  const [mediaType, setMediaType] = useState<MediaType>("image");
  const [imageUrl, setImageUrl] = useState("/images/volunteering.jpg");
  const [videoUrl, setVideoUrl] = useState("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.posts.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.author.toLowerCase().includes(q) &&
        !p.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.posts, statusFilter, query]);

  const reportedPosts = useMemo(
    () =>
      state.posts.filter(
        (p) =>
          p.reports > 0 ||
          p.status === "pending" ||
          (p.flaggedComments && p.flaggedComments.some((c) => c.status === "open")),
      ),
    [state.posts],
  );

  const openNewComposer = () => {
    setEditingPostId(null);
    setTitle("");
    setExcerpt("");
    setCategory("Announcement");
    setCity("Rabat");
    setMediaType("image");
    setImageUrl("/images/volunteering.jpg");
    setVideoUrl("");
    setGalleryUrls([]);
    setFeatured(false);
    setEditorOpen(true);
  };

  const openEditComposer = (p: CommunityPost) => {
    setEditingPostId(p.id);
    setTitle(p.title);
    setExcerpt(p.excerpt);
    setCategory(p.category);
    setCity(p.city);
    setMediaType(p.mediaType);
    setImageUrl(p.image || "/images/volunteering.jpg");
    setVideoUrl(p.videoUrl || "");
    setGalleryUrls(p.galleryUrls || []);
    setFeatured(p.featured);
    setEditorOpen(true);
  };

  const readPostMedia = (
    files: FileList | null,
    onReady: (values: string[]) => void,
  ) => {
    if (!files?.length) return;
    const readers = Array.from(files).map(
      (file) =>
        new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
          reader.readAsDataURL(file);
        }),
    );
    void Promise.all(readers).then((values) => onReady(values.filter(Boolean)));
  };

  const submitPost = (targetStatus: PostStatus) => {
    if (!title.trim() || !excerpt.trim()) return;
    if (editingPostId) {
      actions.patchPost(editingPostId, {
        title: title.trim(),
        excerpt: excerpt.trim(),
        category,
        city,
        mediaType,
        image: mediaType !== "text" ? imageUrl : undefined,
        videoUrl: mediaType === "video" ? videoUrl : undefined,
        galleryUrls: mediaType === "gallery" ? galleryUrls : undefined,
        featured,
        status: targetStatus,
      });
    } else {
      actions.createPost({
        title,
        excerpt,
        category,
        city,
        mediaType,
        status: targetStatus,
        image: mediaType !== "text" ? imageUrl : undefined,
        videoUrl: mediaType === "video" ? videoUrl : undefined,
        galleryUrls: mediaType === "gallery" ? galleryUrls : undefined,
        featured,
      });
    }
    setEditorOpen(false);
  };

  const confirmDeletePost = (post: CommunityPost) => {
    setConfirmReq({
      title: `Delete “${post.title}”?`,
      message: "Removes this community post permanently from the local workspace.",
      confirmLabel: "Delete Post",
      tone: "danger",
      onConfirm: () => {
        setConfirmReq(null);
        actions.removePost(post.id);
      },
      onCancel: () => setConfirmReq(null),
    });
  };

  return (
    <div ref={rootRef}>
      <SectionHeader
        eyebrow="Community · Editorial & Safety"
        title="Community Content & Moderation"
        description="Compose official announcements and galleries, approve helper and distributor stories, and resolve reported posts or comments."
        actions={
          <button type="button" className="ath-btn ath-btn-coral" onClick={openNewComposer}>
            <Plus size={16} />
            Create Community Post
          </button>
        }
      />

      <div
        data-enter
        className="ath-filter-toolbar"
      >
        <div className="ath-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={view === "posts"}
            className={`ath-tab${view === "posts" ? " is-active" : ""}`}
            onClick={() => setView("posts")}
          >
            All Posts
            <span className="ath-tab-count">{state.posts.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "moderation"}
            className={`ath-tab${view === "moderation" ? " is-active" : ""}`}
            onClick={() => setView("moderation")}
          >
            Reports & Pending Review
            <span className="ath-tab-count">{reportedPosts.length}</span>
          </button>
        </div>

        {view === "posts" && (
          <select
            className="ath-select"
            style={{ width: 160 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | PostStatus)}
          >
            <option value="all">All statuses</option>
            <option value="published">Published (Public)</option>
            <option value="pending">Pending Review</option>
            <option value="draft">Draft</option>
            <option value="hidden">Hidden</option>
            <option value="rejected">Rejected</option>
          </select>
        )}

        <div className="ath-search" style={{ marginLeft: "auto" }}>
          <Search size={15} aria-hidden="true" />
          <input
            className="ath-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts, authors, cities…"
          />
        </div>
      </div>

      {view === "posts" ? (
        <div
          data-enter
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
            gap: 18,
          }}
        >
          {filteredPosts.length === 0 ? (
            <div className="ath-card ath-card-flat" style={{ gridColumn: "1 / -1" }}>
              <EmptyState
                icon={<Layers size={22} />}
                title="No posts match filters"
                description="Create a new post or switch status filters."
              />
            </div>
          ) : (
            filteredPosts.map((p) => (
              <article key={p.id} className="ath-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
                {p.image && (
                  <div style={{ position: "relative", height: 170 }}>
                    <img
                      src={p.image}
                      alt={p.title}
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                    <span
                      className="ath-tag"
                      style={{ position: "absolute", top: 12, left: 12, background: "rgba(18,16,43,.85)", color: "#fff" }}
                    >
                      {p.mediaType.toUpperCase()}
                    </span>
                  </div>
                )}

                <div style={{ padding: 20, flex: 1, display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <StatusPill status={p.status} />
                    <div style={{ display: "flex", gap: 6 }}>
                      {p.featured && (
                        <span className="ath-tag coral">
                          <Pin size={11} />
                          Pinned
                        </span>
                      )}
                      {p.reports > 0 && (
                        <span className="ath-tag coral">
                          <AlertTriangle size={11} />
                          {p.reports} reports
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 style={{ margin: "12px 0 6px", fontSize: 17 }}>{p.title}</h3>
                  <div style={{ fontSize: 12, color: "var(--ath-mute)" }}>
                    {p.author} ({p.authorRole}) · {p.city} · {shortTime(p.publishedAt)}
                  </div>
                  <p style={{ margin: "10px 0 0", fontSize: 13.5, lineHeight: 1.55, color: "var(--ath-ink-2)", flex: 1 }}>
                    {p.excerpt}
                  </p>

                  <div
                    style={{
                      marginTop: 16,
                      paddingTop: 12,
                      borderTop: "1px solid var(--ath-line)",
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 6,
                    }}
                  >
                    <button
                      type="button"
                      className="ath-btn ath-btn-quiet ath-btn-sm"
                      onClick={() => openEditComposer(p)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="ath-btn ath-btn-quiet ath-btn-sm"
                      onClick={() => actions.patchPost(p.id, { featured: !p.featured })}
                    >
                      <Pin size={12} />
                      {p.featured ? "Unpin" : "Pin"}
                    </button>
                    <button
                      type="button"
                      className="ath-btn ath-btn-quiet ath-btn-sm"
                      onClick={() =>
                        actions.patchPost(p.id, {
                          status: p.status === "hidden" ? "published" : "hidden",
                        })
                      }
                    >
                      {p.status === "hidden" ? <Eye size={12} /> : <EyeOff size={12} />}
                      {p.status === "hidden" ? "Restore" : "Hide"}
                    </button>
                    <button
                      type="button"
                      className="ath-btn ath-btn-quiet ath-btn-sm ath-btn-icon"
                      style={{ marginLeft: "auto", color: "#e5484d" }}
                      aria-label={`Delete post ${p.title}`}
                      onClick={() => confirmDeletePost(p)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      ) : (
        <div data-enter style={{ display: "grid", gap: 16 }}>
          {reportedPosts.length === 0 ? (
            <div className="ath-card ath-card-flat">
              <EmptyState
                icon={<CheckCircle2 size={24} />}
                title="Moderation queue is clear"
                description="All flagged posts, pending stories, and reported comments have been reviewed."
              />
            </div>
          ) : (
            reportedPosts.map((p) => (
              <div key={p.id} className="ath-card ath-card-flat ath-card-pad">
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <StatusPill status={p.status} />
                      {p.reports > 0 && (
                        <span className="ath-tag coral">
                          <AlertTriangle size={12} />
                          {p.reports} member report(s)
                        </span>
                      )}
                      <span className="ath-tag neutral">{p.category}</span>
                    </div>
                    <h3 style={{ margin: "10px 0 4px", fontSize: 18 }}>{p.title}</h3>
                    <div style={{ fontSize: 12.5, color: "var(--ath-mute)" }}>
                      {p.author} ({p.authorRole}) · {p.city} · {shortTime(p.publishedAt)}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-start" }}>
                    <button
                      type="button"
                      className="ath-btn ath-btn-primary ath-btn-sm"
                      onClick={() => actions.patchPost(p.id, { status: "published", reports: 0 })}
                    >
                      <CheckCircle2 size={13} />
                      Approve & Publish
                    </button>
                    <button
                      type="button"
                      className="ath-btn ath-btn-quiet ath-btn-sm"
                      onClick={() => actions.patchPost(p.id, { status: "hidden" })}
                    >
                      <EyeOff size={13} />
                      Hide Post
                    </button>
                    <button
                      type="button"
                      className="ath-btn ath-btn-danger ath-btn-sm"
                      onClick={() => actions.patchPost(p.id, { status: "rejected" })}
                    >
                      <XCircle size={13} />
                      Reject
                    </button>
                  </div>
                </div>

                <p style={{ marginTop: 12, fontSize: 13.5, lineHeight: 1.6 }}>{p.excerpt}</p>
                {p.reportReason && (
                  <div className="ath-protect" style={{ marginTop: 10, width: "100%" }}>
                    <AlertTriangle size={14} />
                    <span>{p.reportReason}</span>
                  </div>
                )}

                {p.flaggedComments && p.flaggedComments.length > 0 && (
                  <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--ath-line)" }}>
                    <div className="ath-label" style={{ marginBottom: 8 }}>
                      Flagged Comments Under This Thread
                    </div>
                    {p.flaggedComments.map((c) => (
                      <div
                        key={c.id}
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          background: "var(--ath-surface-2)",
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                            {c.author} · <span style={{ color: "#e5484d" }}>{c.reason}</span>
                          </div>
                          <div style={{ fontSize: 13, marginTop: 3 }}>“{c.text}”</div>
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          {c.status === "open" ? (
                            <>
                              <button
                                type="button"
                                className="ath-btn ath-btn-quiet ath-btn-sm"
                                onClick={() => actions.moderateComment(p.id, c.id, "dismissed")}
                              >
                                Dismiss
                              </button>
                              <button
                                type="button"
                                className="ath-btn ath-btn-danger ath-btn-sm"
                                onClick={() => actions.moderateComment(p.id, c.id, "removed")}
                              >
                                Remove Comment
                              </button>
                            </>
                          ) : (
                            <span className="ath-tag neutral">Status: {c.status}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Editorial Post Composer with Live Preview Drawer */}
      <Drawer open={editorOpen} onClose={() => setEditorOpen(false)} labelledBy="post-ed-title">
        <h2 id="post-ed-title" className="ath-serif" style={{ fontSize: 28, margin: "0 0 6px" }}>
          {editingPostId ? "Edit Community Post" : "Community Editorial Composer"}
        </h2>
        <p style={{ fontSize: 13.5, color: "var(--ath-mute)", margin: "0 0 18px" }}>
          Only Published posts appear on the public Athar Community feed.
        </p>

        <div style={{ display: "grid", gap: 14 }}>
          <div className="ath-field">
            <label className="ath-label">Post Title</label>
            <input
              className="ath-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Headline for the community feed…"
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div className="ath-field">
              <label className="ath-label">Category</label>
              <select className="ath-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Announcement">Announcement</option>
                <option value="Field Update">Field Update</option>
                <option value="Helper Story">Helper Story</option>
                <option value="Distributor Update">Distributor Update</option>
                <option value="Transparency">Transparency</option>
              </select>
            </div>
            <div className="ath-field">
              <label className="ath-label">Media Type</label>
              <select
                className="ath-select"
                value={mediaType}
                onChange={(e) => setMediaType(e.target.value as MediaType)}
              >
                <option value="text">Text Only</option>
                <option value="image">Single Image</option>
                <option value="gallery">Photo Gallery</option>
                <option value="video">Video Update</option>
              </select>
            </div>
          </div>

          {mediaType !== "text" && (
            <div className="ath-field">
              <label className="ath-label">
                {mediaType === "video"
                  ? "Upload Cover Image"
                  : mediaType === "gallery"
                    ? "Upload Photo Gallery"
                    : "Upload Photo"}
              </label>
              {mediaType === "gallery" ? (
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="ath-input ath-file-input"
                  onChange={(e) =>
                    readPostMedia(e.target.files, (values) => setGalleryUrls(values))
                  }
                />
              ) : (
                <input
                  type="file"
                  accept="image/*"
                  className="ath-input ath-file-input"
                  onChange={(e) =>
                    readPostMedia(e.target.files, (values) => {
                      if (values[0]) setImageUrl(values[0]);
                    })
                  }
                />
              )}
              {PRESET_MEDIA.length > 0 && (
                <select
                  className="ath-select"
                  style={{ marginTop: 8 }}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  aria-label="Choose preset image"
                >
                  {PRESET_MEDIA.map((m) => (
                    <option key={m} value={m}>
                      Preset: {m.split("/").pop()}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {mediaType === "video" && (
            <div className="ath-field">
              <label className="ath-label">Upload Video</label>
              <input
                type="file"
                accept="video/*"
                className="ath-input ath-file-input"
                onChange={(e) =>
                  readPostMedia(e.target.files, (values) => setVideoUrl(values[0] ?? ""))
                }
              />
            </div>
          )}

          <div className="ath-field">
            <label className="ath-label">Body Copy</label>
            <textarea
              className="ath-textarea"
              rows={4}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Write the story, announcement, or field dispatch…"
            />
          </div>

          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            Pin this post at the top of the public feed
          </label>

          {/* Live preview box */}
          <div style={{ marginTop: 6, padding: 14, borderRadius: 16, border: "1px solid var(--ath-line)", background: "#fff" }}>
            <div className="ath-label" style={{ marginBottom: 8 }}>
              Live Public Card Preview
            </div>
            {mediaType !== "text" && (mediaType === "gallery" ? galleryUrls[0] : imageUrl) && (
              <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", height: 110, marginBottom: 10 }}>
                <img
                  src={mediaType === "gallery" ? galleryUrls[0] : imageUrl}
                  alt=""
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
                <span className="ath-tag" style={{ position: "absolute", top: 8, left: 8, background: "rgba(18,16,43,.8)", color: "#fff" }}>
                  {mediaType === "video" ? <Film size={11} /> : <ImageIcon size={11} />}
                  {mediaType}
                </span>
              </div>
            )}
            <div style={{ fontSize: 11.5, color: "#5B4BDB", fontWeight: 600 }}>
              {category} · {city}
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, marginTop: 4 }}>
              {title || "Post headline preview"}
            </div>
            <div style={{ fontSize: 12.5, color: "var(--ath-mute)", marginTop: 4, lineHeight: 1.5 }}>
              {excerpt || "Your editorial copy appears here as helpers and volunteers read it."}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
            <button type="button" className="ath-btn ath-btn-quiet" onClick={() => submitPost("draft")}>
              Save Draft
            </button>
            <button type="button" className="ath-btn ath-btn-coral" onClick={() => submitPost("published")}>
              Publish Now
            </button>
          </div>
        </div>
      </Drawer>

      <ConfirmDialog request={confirmReq} />
    </div>
  );
}
