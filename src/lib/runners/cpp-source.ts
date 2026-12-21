import { scanWith } from "./c-scanner";
import { buildMergedSource } from "./c-source";
import { CPP_DIALECT } from "./cpp-dialect";

/**
 * Merges C++ cells 1..N into one translation unit wrapped in `int main()`.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated C++ source.
 */
export function buildCppSource(cells: string[]): string {
  const scan = (src: string) => scanWith(src, CPP_DIALECT);
  return buildMergedSource(cells, { scan, mainHead: "int main()" });
}
