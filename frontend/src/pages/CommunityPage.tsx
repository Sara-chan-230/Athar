import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import CommunityClosing from "../components/community/CommunityClosing";
import CommunityEmptyState from "../components/community/CommunityEmptyState";
import CommunityFeed, { CommunityFeedSkeleton } from "../components/community/CommunityFeed";
import CommunityFilters from "../components/community/CommunityFilters";
import CommunityHero from "../components/community/CommunityHero";
import CommunitySearch from "../components/community/CommunitySearch";
import LoadMoreButton from "../components/community/LoadMoreButton";
import LoginPrompt from "../components/community/LoginPrompt";
import CustomCursor from "../components/ui/CustomCursor";
import Header from "../components/ui/Header";
import { useAuthUser } from "../hooks/useAuthUser";
import {
  CommunityRequestError,
  commentOnPost,
  getPosts,
  likePost,
  reportCommunityPost,
  unlikePost,
} from "../services/communityService";
import { useToast } from "../context/ToastContext";
import type { CommunityCategory, CommunityPost } from "../types/community";

function useDebounced(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export default function CommunityPage() {
  const user = useAuthUser();
  const toast = useToast();
  const rootRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);

  const [category, setCategory] = useState<CommunityCategory | "all">("all");
  const [searchInput, setSearchInput] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState<string | null>(null);
  const debouncedSearch = useDebounced(searchInput, 280);
  const search = submittedSearch ?? debouncedSearch;

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [appendError, setAppendError] = useState<string | null>(null);
  const [likeError, setLikeError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion || !rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-community-hero]", {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: "power3.out",
      });
      gsap.from("[data-hero-still]", {
        y: 16,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: "power3.out",
        delay: 0.12,
      });
    }, rootRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  const loadPage = useCallback(
    async (nextPage: number, mode: "replace" | "append") => {
      const requestId = ++requestRef.current;
      if (mode === "replace") setStatus("loading");
      else setLoadingMore(true);
      setErrorMessage(null);
      setAppendError(null);

      try {
        const result = await getPosts(
          { category, search: search.trim() || undefined },
          nextPage,
        );
        if (requestId !== requestRef.current) return;
        setPosts((current) => (mode === "append" ? [...current, ...result.posts] : result.posts));
        setPage(result.page);
        setTotal(result.total);
        setHasMore(result.hasMore);
        setStatus("ready");
      } catch (error) {
        if (requestId !== requestRef.current) return;
        const message =
          error instanceof Error ? error.message : "The community feed could not be loaded.";
        if (mode === "append") {
          setAppendError(message);
          setStatus("ready");
        } else {
          setPosts([]);
          setStatus("error");
          setErrorMessage(message);
        }
      } finally {
        if (requestId === requestRef.current) setLoadingMore(false);
      }
    },
    [category, search],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPage(1, "replace");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadPage]);

  const closeLogin = useCallback(() => setLoginOpen(false), []);

  const scrollToFeed = () => {
    document
      .getElementById("community-feed")
      ?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  };

  const resetFilters = () => {
    setCategory("all");
    setSearchInput("");
    setSubmittedSearch("");
  };

  const toggleLike = async (post: CommunityPost) => {
    if (!user) {
      setLoginOpen(true);
      return;
    }
    if (pendingId) return;

    const nextLiked = !post.isLikedByCurrentUser;
    setPendingId(post.id);
    setLikeError(null);
    setPosts((current) =>
      current.map((item) =>
        item.id === post.id
          ? {
              ...item,
              isLikedByCurrentUser: nextLiked,
              likesCount: Math.max(0, item.likesCount + (nextLiked ? 1 : -1)),
            }
          : item,
      ),
    );

    try {
      const result = nextLiked ? await likePost(post.id) : await unlikePost(post.id);
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? {
                ...item,
                likesCount: result.likesCount,
                isLikedByCurrentUser: result.isLikedByCurrentUser,
              }
            : item,
        ),
      );
      toast.info(nextLiked ? "Update liked" : "Like removed", post.title);
    } catch (error) {
      setPosts((current) => current.map((item) => (item.id === post.id ? post : item)));
      if (error instanceof CommunityRequestError && error.code === "unauthenticated") {
        setLoginOpen(true);
      } else {
        setLikeError("We couldn't update that like. Please try again.");
        toast.error("Action failed", "Could not update like right now.");
      }
    } finally {
      setPendingId(null);
    }
  };

  const handleComment = async (post: CommunityPost, content: string) => {
    if (!user) {
      setLoginOpen(true);
      throw new Error("Sign in to post a comment.");
    }
    try {
      const added = await commentOnPost(post.id, content);
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? { ...item, comments: [...(item.comments ?? []), added] }
            : item,
        ),
      );
      toast.success("Comment published", `Added to “${post.title}”.`);
    } catch (error) {
      if (error instanceof CommunityRequestError && error.code === "unauthenticated") {
        setLoginOpen(true);
      } else {
        toast.error("Comment failed", error instanceof Error ? error.message : "Could not submit comment.");
      }
      throw error;
    }
  };

  const handleReport = async (post: CommunityPost, reason: string) => {
    if (!user) {
      setLoginOpen(true);
      throw new Error("Sign in to submit a report.");
    }
    try {
      await reportCommunityPost(post.id, reason);
      toast.success("Report submitted", "Moderators have been notified to inspect this update.");
    } catch (error) {
      if (error instanceof CommunityRequestError && error.code === "unauthenticated") {
        setLoginOpen(true);
      } else {
        toast.error("Report failed", error instanceof Error ? error.message : "Could not submit report.");
      }
      throw error;
    }
  };

  const hasFilters = category !== "all" || search.trim().length > 0;

  return (
    <div ref={rootRef} className="min-h-screen bg-white text-[#12102B]">
      <CustomCursor reducedMotion={reducedMotion} />
      <Header reducedMotion={reducedMotion} />

      <main>
        <CommunityHero onReadLatest={scrollToFeed} />

        <section
          id="community-feed"
          data-header-theme="light"
          className="scroll-mt-6 bg-white px-[5vw] py-12 sm:py-16"
          aria-busy={status === "loading"}
        >
          <div className="mx-auto max-w-5xl">
            <div className="flex flex-col gap-5 border-b border-[#12102B]/10 pb-6 lg:flex-row lg:items-center lg:justify-between">
              <CommunityFilters selected={category} onChange={setCategory} />
              <CommunitySearch
                value={searchInput}
                onChange={(value) => {
                  setSubmittedSearch(null);
                  setSearchInput(value);
                }}
                onSubmit={(value) => setSubmittedSearch(value)}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5d5780]">
              {user ? (
                <p>
                  Signed in as <span className="font-medium text-[#12102B]">{user.full_name}</span>
                </p>
              ) : (
                <p>
                  Reading as a guest.{" "}
                  <Link
                    to="/login"
                    state={{ from: "/community" }}
                    className="font-medium text-[#5B4BDB] hover:underline"
                  >
                    Sign in
                  </Link>{" "}
                  to like an update.
                </p>
              )}
              {status === "ready" && (
                <p>
                  {total} {total === 1 ? "update" : "updates"}
                </p>
              )}
            </div>

            <p className="sr-only" aria-live="polite">
              {status === "loading"
                ? "Loading community updates"
                : status === "ready"
                  ? `${total} community updates`
                  : "Community updates could not be loaded"}
            </p>

            {likeError && (
              <p className="mt-4 rounded-2xl bg-[#FF6B4A]/10 px-4 py-3 text-sm text-[#9a3412]" role="alert">
                {likeError}
              </p>
            )}

            <div className={`mt-4 ${status === "loading" && posts.length > 0 ? "opacity-60" : ""}`}>
              {status === "loading" && posts.length === 0 && <CommunityFeedSkeleton />}

              {status === "error" && (
                <div className="rounded-[28px] border border-[#12102B]/10 px-6 py-14 text-center" role="alert">
                  <h2 className="text-2xl font-medium tracking-[-0.03em]">The journal didn’t load</h2>
                  <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#5d5780]">
                    {errorMessage}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadPage(1, "replace")}
                    className="mt-6 cursor-pointer rounded-full bg-[#12102B] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5B4BDB]"
                  >
                    Try again
                  </button>
                </div>
              )}

              {status === "ready" && posts.length === 0 && (
                <CommunityEmptyState hasFilters={hasFilters} onReset={resetFilters} />
              )}

              {posts.length > 0 && status !== "error" && (
                <CommunityFeed
                  posts={posts}
                  pendingId={pendingId}
                  reducedMotion={reducedMotion}
                  onToggleLike={(post) => void toggleLike(post)}
                  onComment={handleComment}
                  onReport={handleReport}
                />
              )}
            </div>

            {appendError && (
              <p className="mt-4 text-center text-sm text-[#9a3412]" role="alert">
                {appendError}
              </p>
            )}

            {status === "ready" && hasMore && (
              <LoadMoreButton
                loading={loadingMore}
                shown={posts.length}
                total={total}
                onClick={() => void loadPage(page + 1, "append")}
              />
            )}

            {status === "ready" && !hasMore && posts.length > 0 && (
              <p className="pt-8 text-center text-xs text-[#5d5780]">
                Showing {posts.length} of {total} updates
              </p>
            )}
          </div>
        </section>

        <CommunityClosing reducedMotion={reducedMotion} />
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[#12102B]/10 bg-white px-[5vw] py-8 text-[13px] text-[#5d5780]">
        <span>© {new Date().getFullYear()} Athar. Leave a positive trace.</span>
        <div className="flex flex-wrap items-center gap-6">
          <Link to="/privacy" className="transition hover:text-[#12102B]">
            Privacy policy
          </Link>
          <Link to="/terms" className="transition hover:text-[#12102B]">
            Terms of use
          </Link>
        </div>
      </footer>

      <LoginPrompt open={loginOpen} onClose={closeLogin} />
    </div>
  );
}
