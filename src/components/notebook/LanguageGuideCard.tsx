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
  const ring = guideFocus === language ? "ring-2 ring-indigo-500" : "ring-1 ring-slate-200";

  return (
    <li data-testid={`guide-${language}`} className={`min-w-0 space-y-2 rounded-md bg-white p-3 ${ring}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-slate-900">{guide.label}</h3>
        {info.available ? (
          <span className="text-xs font-medium text-green-700">Installed {info.versionLabel}</span>
        ) : (
          <span className="text-xs font-medium text-amber-700">Missing: {(info.missingTools ?? []).join(", ")}</span>
        )}
      </div>
      {!info.available && (
        <>
          {guide.gotcha && <p className="text-xs text-slate-700">{guide.gotcha}</p>}
          <CommandBlock commands={steps.commands} label={guide.label} />
          {steps.note && <p className="text-xs text-slate-600">{steps.note}</p>}
        </>
      )}
    </li>
  );
}
