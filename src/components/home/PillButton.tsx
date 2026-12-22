import type { ComponentProps } from "react";
import Button from "@/components/common/buttons/Button";

/** Home-page button: the shared tactile Button (kept under its Phase 8 name so imports stay stable). */
export default function PillButton({ className = "", ...rest }: ComponentProps<typeof Button>) {
  return <Button className={`px-3.5 py-2 ${className}`} {...rest} />;
}
