import { LANGUAGES } from "@/lib/runners/types";
import LanguageCard from "./LanguageCard";

/** Quick-start row with one card per supported language. */
export default function LanguageCards() {
  return (
    <section aria-label="Start a new notebook" className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
      {LANGUAGES.map((language) => (
        <LanguageCard key={language} language={language} />
      ))}
    </section>
  );
}
