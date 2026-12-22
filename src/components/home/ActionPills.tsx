import ImportButton from "./ImportButton";
import NewNotebookMenu from "./NewNotebookMenu";

/** Row of primary actions under the top bar. */
export default function ActionPills() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <NewNotebookMenu />
      <ImportButton />
    </div>
  );
}
