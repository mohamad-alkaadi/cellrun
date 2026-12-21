import Button from "@/components/common/buttons/Button";
import { useExecution } from "@/context/ExecutionContext";

/** Run All button and the "View generated source" toggle. */
export default function RunControls() {
  const { runAll, busyId, canRun, showSource, toggleSource } = useExecution();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="primary" disabled={busyId !== null || !canRun} onClick={() => void runAll()}>Run All</Button>
      <Button aria-pressed={showSource} onClick={toggleSource}>
        {showSource ? "Hide generated source" : "View generated source"}
      </Button>
    </div>
  );
}
