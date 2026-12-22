import { useToolchains } from "@/context/ToolchainContext";
import type { Language } from "@/lib/runners/types";
import { getInstallGuide, type OsId } from "@/lib/toolchains/install-guides";
import CommandBlock from "./CommandBlock";

/** One language: installed badge with version, or missing tools plus install commands for the chosen OS. */
export default function LanguageGuideCard({ language, os }: { language: Language; os: OsId }) {
  const { availability, guideFocus } = useToolchains();
  const info = availability[language];
  const guide = getInstallGuide(language);
  const steps = guide.os[os];
  const ring = guideFocus === language ? "outline-2 -outline-offset-2 outline-accent" : "";

  return (
    <li data-testid={`guide-${language}`} className={`min-w-0 space-y-2 border border-rule bg-sheet p-3 ${ring}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-ink">{guide.label}</h3>
        {info.available ? (
          <span className="font-mono text-xs font-medium text-ok">Installed {info.versionLabel}</span>
        ) : (
          <span className="font-mono text-xs font-medium text-warn">Missing: {(info.missingTools ?? []).join(", ")}</span>
        )}
      </div>
      {!info.available && (
        <>
          {guide.gotcha && <p className="text-xs text-graphite">{guide.gotcha}</p>}
          <CommandBlock commands={steps.commands} label={guide.label} />
          {steps.note && <p className="text-xs text-graphite">{steps.note}</p>}
        </>
      )}
    </li>
  );
}
