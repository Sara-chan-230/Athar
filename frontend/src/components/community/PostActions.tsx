import { Heart } from "lucide-react";

interface PostActionsProps {
  liked: boolean;
  count: number;
  pending: boolean;
  onToggle: () => void;
}

export default function PostActions({ liked, count, pending, onToggle }: PostActionsProps) {
  const label = liked ? "Unlike this update" : "Like this update";

  return (
    <div className="mt-6 flex items-center">
      <button
        type="button"
        onClick={onToggle}
        disabled={pending}
        aria-pressed={liked}
        aria-label={`${label}. ${count} ${count === 1 ? "like" : "likes"}`}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition disabled:cursor-wait disabled:opacity-70 ${
          liked
            ? "border-[#FF6B4A]/40 bg-[#FF6B4A]/10 text-[#c2412d]"
            : "border-[#12102B]/12 bg-white text-[#12102B] hover:border-[#5B4BDB] hover:text-[#5B4BDB]"
        }`}
      >
        <Heart
          size={16}
          aria-hidden="true"
          className={liked ? "fill-[#FF6B4A] text-[#FF6B4A]" : ""}
        />
        <span>{liked ? "Liked" : "Like"}</span>
        <span className="tabular-nums text-[#5d5780]">{count}</span>
      </button>
    </div>
  );
}
