"use client";

import { useState } from "react";
import { requestShutdown } from "@/lib/api/shutdown-client";
import PillButton from "./PillButton";

/** Subtle button that stops the local CellRun server (only rendered when started by the CLI). */
export default function QuitServerButton() {
  const [state, setState] = useState<"idle" | "stopping" | "stopped" | "failed">("idle");
  const quit = async () => {
    setState("stopping");
    setState((await requestShutdown()) ? "stopped" : "failed");
  };
  if (state === "stopped") return <span role="status" className="px-2 py-2 text-sm text-slate-400">Server stopped. You can close this tab.</span>;
  return (
    <PillButton onClick={quit} disabled={state === "stopping"} className="bg-transparent text-slate-400">
      {state === "failed" ? "Could not quit" : "Quit server"}
    </PillButton>
  );
}
