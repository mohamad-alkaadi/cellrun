import Link from "next/link";

/** CellRun logo that returns to the home launcher. */
export default function HomeLink() {
  return (
    <Link
      href="/"
      aria-label="CellRun home"
      className="shrink-0 rounded-md px-1 text-lg font-bold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      CellRun
    </Link>
  );
}
