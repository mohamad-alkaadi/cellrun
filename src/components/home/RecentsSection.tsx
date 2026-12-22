import { useHome } from "@/context/HomeContext";
import PillButton from "./PillButton";
import RecentRow from "./RecentRow";

/** Recents list with search filtering and a See more / See less toggle. */
export default function RecentsSection() {
  const { visible, total, skipped, query, showAll, hasMore, toggleShowAll } = useHome();
  const empty = total === 0 ? "No notebooks yet. Pick a language above to start one." : `No notebooks match “${query.trim()}”.`;
  return (
    <section aria-label="Recents" className="min-w-0 space-y-3">
      <h2 className="border-b border-rule pb-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-graphite">Recents</h2>
      {visible.length === 0 ? (
        <p className="text-sm text-graphite">{empty}</p>
      ) : (
        <ul>
          {visible.map((project) => (
            <RecentRow key={project.id} project={project} />
          ))}
        </ul>
      )}
      {hasMore && <PillButton onClick={toggleShowAll}>{showAll ? "See less" : "See more"}</PillButton>}
      {skipped > 0 && <p className="text-xs text-warn">{skipped} unreadable file{skipped === 1 ? "" : "s"} in the workspace folder {skipped === 1 ? "was" : "were"} skipped.</p>}
    </section>
  );
}
