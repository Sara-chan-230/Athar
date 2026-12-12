interface CommunityEmptyStateProps {
  hasFilters: boolean;
  onReset: () => void;
}

export default function CommunityEmptyState({ hasFilters, onReset }: CommunityEmptyStateProps) {
  return (
    <div className="rounded-[28px] border border-dashed border-[#12102B]/15 px-6 py-16 text-center">
      <h2 className="text-2xl font-medium tracking-[-0.03em] text-[#12102B]">
        {hasFilters ? "Nothing matches this view" : "No updates yet"}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#5d5780]">
        {hasFilters
          ? "Try another category, or search with a different word from a title or story."
          : "The desk has not published an update yet. Check back as new field notes go out."}
      </p>
      {hasFilters && (
        <button
          type="button"
          onClick={onReset}
          className="mt-6 cursor-pointer rounded-full bg-[#12102B] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5B4BDB]"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
