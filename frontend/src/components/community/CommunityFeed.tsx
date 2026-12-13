import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import type { CommunityPost as CommunityPostData } from "../../types/community";
import CommunityPost from "./CommunityPost";

interface CommunityFeedProps {
  posts: CommunityPostData[];
  pendingId: string | null;
  reducedMotion: boolean;
  onToggleLike: (post: CommunityPostData) => void;
  onComment?: (post: CommunityPostData, content: string) => Promise<void>;
  onReport?: (post: CommunityPostData, reason: string) => Promise<void>;
}

export function CommunityFeedSkeleton() {
  return (
    <div className="space-y-2" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="border-b border-[#12102B]/10 py-10">
          <div className="motion-safe:animate-pulse">
            <div className="h-10 w-10 rounded-full bg-[#12102B]/10" />
            <div className="mt-5 h-3 w-28 rounded-full bg-[#5B4BDB]/15" />
            <div className="mt-4 h-8 w-4/5 rounded-full bg-[#12102B]/10" />
            <div className="mt-4 h-4 w-full rounded-full bg-[#12102B]/8" />
            <div className="mt-2 h-4 w-2/3 rounded-full bg-[#12102B]/8" />
            <div className="mt-6 h-52 rounded-[28px] bg-[#12102B]/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function CommunityFeed({
  posts,
  pendingId,
  reducedMotion,
  onToggleLike,
  onComment,
  onReport,
}: CommunityFeedProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const seen = useRef(new Set<string>());

  useLayoutEffect(() => {
    if (reducedMotion) {
      posts.forEach((post) => seen.current.add(post.id));
      return;
    }
    const root = listRef.current;
    if (!root) return;

    const fresh = posts.filter((post) => !seen.current.has(post.id));
    if (fresh.length === 0) return;

    const ids = fresh.map((post) => post.id);
    ids.forEach((id) => seen.current.add(id));
    const nodes = ids
      .map((id) => root.querySelector<HTMLElement>(`[data-post-id="${CSS.escape(id)}"]`))
      .filter((node): node is HTMLElement => Boolean(node));
    if (nodes.length === 0) return;

    const tween = gsap.fromTo(
      nodes,
      { autoAlpha: 0, y: 20 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.55,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "transform,opacity,visibility",
      },
    );

    return () => {
      if (tween.progress() < 1) {
        ids.forEach((id) => seen.current.delete(id));
      }
      tween.kill();
    };
  }, [posts, reducedMotion]);

  return (
    <div ref={listRef}>
      {posts.map((post, index) => (
        <CommunityPost
          key={post.id}
          post={post}
          index={index}
          pending={pendingId === post.id}
          onToggleLike={onToggleLike}
          onComment={onComment}
          onReport={onReport}
        />
      ))}
    </div>
  );
}
