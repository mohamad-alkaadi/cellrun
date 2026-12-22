import { LANGUAGES } from "@/lib/runners/types";
import LanguageCard from "./LanguageCard";

/** Index-tab strip: one stamped tab per supported language, joined by hairlines. */
export default function LanguageCards() {
  return (
    <section aria-label="Start a new notebook" className="grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-4 lg:grid-cols-8">
      {LANGUAGES.map((language) => (
        <LanguageCard key={language} language={language} />
      ))}
    </section>
  );
}
