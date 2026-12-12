import { COMMUNITY_CATEGORY_LABELS, type CommunityCategory } from "../../types/community";

const FILTERS: { id: CommunityCategory | "all"; label: string }[] = [
  { id: "all", label: "All Updates" },
  ...(
    Object.entries(COMMUNITY_CATEGORY_LABELS) as [CommunityCategory, string][]
  ).map(([id, label]) => ({ id, label })),
];

interface CommunityFiltersProps {
  selected: CommunityCategory | "all";
  onChange: (category: CommunityCategory | "all") => void;
}

export default function CommunityFilters({ selected, onChange }: CommunityFiltersProps) {
  return (
    <div
      className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
      role="group"
      aria-label="Filter updates by category"
    >
      {FILTERS.map((filter) => {
        const active = selected === filter.id;
        return (
          <button
            key={filter.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(filter.id)}
            className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${
              active
                ? "bg-[#12102B] text-white"
                : "bg-[#f7f7fc] text-[#12102B] hover:bg-[#5B4BDB]/10 hover:text-[#5B4BDB]"
            }`}
          >
            {filter.label}
          </button>
        );
      })}
    </div>
  );
}
