import { Search } from "lucide-react";
import type { AtlasCampaignType, AtlasCategory } from "../../services/atlasService";

export type SortOption = "featured" | "newest" | "ending_soon";

interface CampaignFiltersProps {
  selectedType: "all" | AtlasCampaignType;
  onTypeChange: (t: "all" | AtlasCampaignType) => void;
  categories: AtlasCategory[];
  selectedCategoryId: number | "all";
  onCategoryChange: (id: number | "all") => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: SortOption;
  onSortChange: (s: SortOption) => void;
  resultCount: number;
}

export default function CampaignFilters({
  selectedType,
  onTypeChange,
  categories,
  selectedCategoryId,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  resultCount,
}: CampaignFiltersProps) {
  return (
    <div id="campaign-discovery" className="scroll-mt-24 space-y-6 border-b border-[#12102B]/10 pb-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        {/* Campaign Type Filters */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "All campaigns" },
            { id: "donation", label: "Donations" },
            { id: "volunteering", label: "Volunteering" },
          ].map((tab) => {
            const active = selectedType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTypeChange(tab.id as "all" | AtlasCampaignType)}
                className={`cursor-pointer rounded-full px-5 py-2.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#12102B] text-white"
                    : "bg-[#f7f7fc] text-[#12102B] hover:bg-[#5B4BDB]/10 hover:text-[#5B4BDB]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search & Sort */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64 sm:flex-initial">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#5d5780]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search title or city..."
              aria-label="Search campaigns"
              className="w-full rounded-full border border-[#12102B]/14 bg-[#f7f7fc] py-2.5 pr-4 pl-10 text-xs text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            aria-label="Sort campaigns"
            className="cursor-pointer rounded-full border border-[#12102B]/14 bg-[#f7f7fc] px-4 py-2.5 text-xs font-medium text-[#12102B] outline-none transition focus:border-[#5B4BDB]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="ending_soon">Sort: Ending soon</option>
          </select>
        </div>
      </div>

      {/* Category Filter Pills + Count */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onCategoryChange("all")}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              selectedCategoryId === "all"
                ? "border-[#5B4BDB] bg-[#5B4BDB] text-white"
                : "border-[#12102B]/14 bg-white text-[#5d5780] hover:border-[#5B4BDB]"
            }`}
          >
            All categories
          </button>
          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(cat.id)}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-[#5B4BDB] bg-[#5B4BDB] text-white"
                    : "border-[#12102B]/14 bg-white text-[#5d5780] hover:border-[#5B4BDB]"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-medium text-[#5d5780]">
          {resultCount} {resultCount === 1 ? "campaign" : "campaigns"}
        </span>
      </div>
    </div>
  );
}
