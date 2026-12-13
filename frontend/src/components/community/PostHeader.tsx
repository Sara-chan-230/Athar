import AtharLogo from "../ui/AtharLogo";
import { COMMUNITY_CATEGORY_LABELS, type CommunityPost } from "../../types/community";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatPublishedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return dateFormatter.format(date);
}

interface PostHeaderProps {
  post: CommunityPost;
  titleId: string;
  display?: boolean;
}

export default function PostHeader({ post, titleId, display = false }: PostHeaderProps) {
  return (
    <header>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[#f3f0ff] ring-1 ring-[#5B4BDB]/15">
          {post.author.avatar ? <img src={post.author.avatar} alt="" className="size-full object-cover" /> : <AtharLogo size={22} />}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[#12102B]">{post.author.name}</p>
          <p className="text-xs text-[#5d5780]">{post.author.role}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="rounded-full bg-[#5B4BDB]/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-[#5B4BDB] uppercase">
          {COMMUNITY_CATEGORY_LABELS[post.category]}
        </span>
        <time dateTime={post.publishedAt} className="text-xs text-[#5d5780]">
          {formatPublishedAt(post.publishedAt)}
        </time>
      </div>

      <h2
        id={titleId}
        className={`mt-3 font-medium tracking-[-0.035em] text-[#12102B] ${
          display
            ? "text-[clamp(28px,3.6vw,44px)] leading-[1.12]"
            : "text-[clamp(26px,3vw,36px)] leading-[1.15]"
        }`}
      >
        {post.title}
      </h2>
    </header>
  );
}
