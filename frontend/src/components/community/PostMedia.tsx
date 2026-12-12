import type { CommunityPost } from "../../types/community";
import ImageGallery from "./ImageGallery";
import VideoPlayer from "./VideoPlayer";

interface PostMediaProps {
  post: CommunityPost;
}

export default function PostMedia({ post }: PostMediaProps) {
  if (post.mediaType === "image" && post.media[0]) {
    return (
      <figure className="overflow-hidden rounded-[28px] bg-[#f7f7fc]">
        <img
          src={post.media[0]}
          alt={post.mediaAlts[0] || post.title}
          loading="lazy"
          decoding="async"
          className="aspect-[16/10] w-full object-cover motion-safe:transition motion-safe:duration-700 motion-safe:hover:scale-[1.03] md:aspect-[4/5]"
        />
      </figure>
    );
  }

  if (post.mediaType === "gallery") {
    return <ImageGallery images={post.media} alts={post.mediaAlts} />;
  }

  if (post.mediaType === "video" && post.media[0]) {
    return (
      <VideoPlayer src={post.media[0]} poster={post.videoPoster} title={post.title} />
    );
  }

  return null;
}
