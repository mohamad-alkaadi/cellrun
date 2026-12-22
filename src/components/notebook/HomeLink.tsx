import Link from "next/link";

/** CellRun logo that returns to the home launcher. */
export default function HomeLink() {
  return (
    <Link
      href="/"
      aria-label="CellRun home"
      className="shrink-0 border-b-2 border-accent px-0.5 font-display text-xl font-bold leading-none tracking-[-0.03em] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      CellRun
    </Link>
  );
}
