import NotebookPage from "@/components/notebook/NotebookPage";
import { ExecutionProvider } from "@/context/ExecutionContext";
import { NotebookProvider } from "@/context/NotebookContext";
import { ShortcutProvider } from "@/context/ShortcutContext";
import { ToolchainProvider } from "@/context/ToolchainContext";
import { getLanguageAvailability } from "@/lib/runners/availability";
import { pickInitialLanguage, toAvailabilityMap } from "@/lib/toolchains/status";

export const dynamic = "force-dynamic";

export default async function Page() {
  const initial = await getLanguageAvailability();
  const language = pickInitialLanguage(toAvailabilityMap(initial));
  return (
    <ToolchainProvider initial={initial}>
      <NotebookProvider initialLanguage={language}>
        <ExecutionProvider>
          <ShortcutProvider>
            <NotebookPage />
          </ShortcutProvider>
        </ExecutionProvider>
      </NotebookProvider>
    </ToolchainProvider>
  );
}
