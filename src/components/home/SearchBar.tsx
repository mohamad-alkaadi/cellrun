import { useHome } from "@/context/HomeContext";

/** Live search box that filters the recents list. */
export default function SearchBar() {
  const { query, setQuery } = useHome();
  return (
    <input
      type="search"
      aria-label="Search notebooks"
      placeholder="Search notebooks"
      value={query}
      onChange={(event) => setQuery(event.target.value)}
      className="w-full rounded-[2px] border border-rule bg-well px-3 py-2 text-sm text-ink placeholder:text-graphite focus:border-accent focus:outline-none"
    />
  );
}
