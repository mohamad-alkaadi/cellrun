import Link from "next/link";

interface PageMessageProps {
  title: string;
  message: string;
}

/** Full-page notice with a way back to the home launcher (used for missing, unreadable and blocked pages). */
export default function PageMessage({ title, message }: PageMessageProps) {
  return (
    <main className="bg-drafting-grid mx-auto flex min-h-screen w-full flex-col items-start justify-center gap-4 p-6 sm:p-12">
      <div className="w-full max-w-lg space-y-4 border border-rule border-l-[3px] border-l-accent bg-sheet p-6">
        <p className="font-mono text-[11px] uppercase tracking-widest text-graphite">CellRun · notice</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">{title}</h1>
        <p role="alert" className="text-sm text-graphite">{message}</p>
        <Link href="/" className="inline-block rounded-[2px] border border-accent bg-accent px-4 py-2 text-[13px] font-medium text-on-accent shadow-[inset_0_-2px_0_rgb(0_0_0/0.25)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          Back to CellRun home
        </Link>
      </div>
    </main>
  );
}
