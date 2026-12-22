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
      className="w-full rounded-full bg-slate-800 px-4 py-2 text-sm text-slate-100 placeholder-slate-400 ring-1 ring-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400"
    />
  );
}
