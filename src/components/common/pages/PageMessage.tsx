import Link from "next/link";

interface PageMessageProps {
  title: string;
  message: string;
}

/** Full-page notice with a way back to the home launcher (used for missing, unreadable and blocked pages). */
export default function PageMessage({ title, message }: PageMessageProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p role="alert" className="text-sm text-slate-700">{message}</p>
      <Link href="/" className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
        Back to CellRun home
      </Link>
    </main>
  );
}
