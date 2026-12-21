import Button from "@/components/common/buttons/Button";
import { useToolchains } from "@/context/ToolchainContext";

/** Low-key toolchain status button: shows how many languages are missing and opens the install guide. */
export default function SetupButton() {
  const { missing, openGuide } = useToolchains();
  const label = missing.length ? `Setup (${missing.length} missing)` : "Toolchains";
  return (
    <Button
      onClick={() => openGuide(missing[0])}
      aria-label={label}
      className={missing.length ? "text-amber-700" : "text-slate-600"}
    >
      {label}
    </Button>
  );
}
