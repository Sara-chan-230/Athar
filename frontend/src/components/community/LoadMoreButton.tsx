import { LoadingSpinner } from "../ui/LoadingSpinner";

interface LoadMoreButtonProps {
  loading: boolean;
  onClick: () => void;
  shown: number;
  total: number;
}

export default function LoadMoreButton({ loading, onClick, shown, total }: LoadMoreButtonProps) {
  return (
    <div className="flex flex-col items-center gap-3 pt-10">
      <p className="text-xs text-[#5d5780]">
        Showing {shown} of {total} updates
      </p>
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        aria-label={loading ? "Loading community updates" : undefined}
        className="cursor-pointer rounded-full border border-[#12102B]/15 bg-white px-6 py-3 text-sm font-semibold text-[#12102B] transition hover:border-[#5B4BDB] hover:text-[#5B4BDB] disabled:cursor-wait disabled:opacity-60"
      >
        {loading ? <LoadingSpinner label="Loading community updates" size="sm" /> : "Load more"}
      </button>
    </div>
  );
}
