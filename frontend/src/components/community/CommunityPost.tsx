import type { CommunityPost } from "../../types/community";
import PostActions from "./PostActions";
import PostHeader from "./PostHeader";
import PostMedia from "./PostMedia";

interface CommunityPostProps {
  post: CommunityPost;
  index: number;
  pending: boolean;
  onToggleLike: (post: CommunityPost) => void;
}

export default function CommunityPost({
  post,
  index,
  pending,
  onToggleLike,
}: CommunityPostProps) {
  const titleId = `post-title-${post.id}`;
  const imageLeads = index % 2 === 0;

  const actions = (
    <PostActions
      liked={post.isLikedByCurrentUser}
      count={post.likesCount}
      pending={pending}
      onToggle={() => onToggleLike(post)}
    />
  );

  if (post.mediaType === "text") {
    return (
      <article
        data-post-id={post.id}
        aria-labelledby={titleId}
        className="border-b border-[#12102B]/10 py-10 sm:py-12"
      >
        <div className="max-w-3xl border-l-2 border-[#5B4BDB] pl-5 sm:pl-7">
          <PostHeader post={post} titleId={titleId} display />
          <p className="mt-5 text-lg leading-[1.7] text-[#3c3566] sm:text-xl">{post.content}</p>
          {actions}
        </div>
      </article>
    );
  }

  if (post.mediaType === "image") {
    return (
      <article
        data-post-id={post.id}
        aria-labelledby={titleId}
        className="border-b border-[#12102B]/10 py-10 sm:py-12"
      >
        <div className="grid items-center gap-7 md:grid-cols-12 md:gap-10">
          <div className={imageLeads ? "md:col-span-5" : "md:order-2 md:col-span-5"}>
            <PostMedia post={post} />
          </div>
          <div className={imageLeads ? "md:col-span-7" : "md:order-1 md:col-span-7"}>
            <PostHeader post={post} titleId={titleId} />
            <p className="mt-4 text-base leading-[1.7] text-[#3c3566] sm:text-[17px]">
              {post.content}
            </p>
            {actions}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      data-post-id={post.id}
      aria-labelledby={titleId}
      className="border-b border-[#12102B]/10 py-10 sm:py-12"
    >
      <PostHeader post={post} titleId={titleId} />
      <p className="mt-4 max-w-3xl text-base leading-[1.7] text-[#3c3566] sm:text-[17px]">
        {post.content}
      </p>
      <div className="mt-6">
        <PostMedia post={post} />
      </div>
      {actions}
    </article>
  );
}
