import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "border-accent bg-accent text-on-accent shadow-[inset_0_-2px_0_rgb(0_0_0/0.25)] hover:brightness-110",
  secondary: "border-rule bg-sheet text-ink shadow-[inset_0_-2px_0_var(--c-rule)] hover:bg-well aria-pressed:border-accent aria-pressed:bg-well",
  danger: "border-err/50 bg-sheet text-err shadow-[inset_0_-2px_0_var(--c-rule)] hover:bg-err/10",
  ghost: "border-transparent bg-transparent text-graphite hover:bg-well hover:text-ink",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

/** Shared tactile button: square drafting corners, a bottom lip, a visible focus outline and four variants. */
export default function Button({ variant = "secondary", className = "", type = "button", ...rest }: ButtonProps) {
  const base = "inline-flex items-center justify-center gap-1.5 rounded-[2px] border px-3 py-1.5 text-[13px] font-medium leading-none transition-colors active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50";
  return <button type={type} className={`${base} ${VARIANTS[variant]} ${className}`} {...rest} />;
}
