import { useState } from "react";
import Button from "@/components/common/buttons/Button";
import { copyText } from "@/lib/toolchains/clipboard";

/** Read-only command text with a Copy button and inline feedback. */
export default function CommandBlock({ commands, label }: { commands: string[]; label: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  const handleCopy = async () => setStatus((await copyText(commands.join("\n"))) ? "copied" : "failed");

  return (
    <div className="space-y-1">
      <pre aria-label={`${label} commands`} className="overflow-x-auto whitespace-pre-wrap break-words rounded bg-slate-900 p-2 font-mono text-xs text-slate-100">
        {commands.join("\n")}
      </pre>
      <div className="flex items-center gap-2">
        <Button aria-label={`Copy ${label} commands`} onClick={() => void handleCopy()}>Copy</Button>
        {status === "copied" && <span role="status" className="text-xs text-green-700">Copied</span>}
        {status === "failed" && <span role="status" className="text-xs text-red-700">Copy failed. Select the text and copy it manually.</span>}
      </div>
    </div>
  );
}
