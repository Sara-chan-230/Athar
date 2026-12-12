import { Search } from "lucide-react";
import { type FormEvent } from "react";

interface CommunitySearchProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
}

export default function CommunitySearch({ value, onChange, onSubmit }: CommunitySearchProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(value);
  };

  return (
    <form onSubmit={handleSubmit} className="relative w-full sm:w-72" role="search">
      <label htmlFor="community-search" className="sr-only">
        Search updates by title or content
      </label>
      <Search
        size={15}
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#5d5780]"
        aria-hidden="true"
      />
      <input
        id="community-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search updates"
        className="w-full rounded-full border border-[#12102B]/14 bg-[#f7f7fc] py-2.5 pr-4 pl-10 text-sm text-[#12102B] outline-none transition focus:border-[#5B4BDB] focus:bg-white"
      />
    </form>
  );
}
