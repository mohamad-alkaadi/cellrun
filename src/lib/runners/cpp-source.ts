import { scanWith } from "./c-scanner";
import { buildMergedBuilt } from "./c-source";
import { CPP_DIALECT } from "./cpp-dialect";
import type { Built } from "./markers";

/**
 * Merges C++ cells 1..N into one translation unit wrapped in `int main()`.
 * @param cells - Source of each code cell, in notebook order.
 * @param token - Optional per-run marker token (flushes `cout` and `stdout` around each marker).
 * @returns The generated source and the owner of a user-written `main`.
 */
export function buildCppBuilt(cells: string[], token?: string): Built {
  const scan = (src: string) => scanWith(src, CPP_DIALECT);
  const markerStatement = (t: string) => `std::cout.flush(); std::fflush(stdout); std::fputs("${t}", stdout); std::fflush(stdout);`;
  return buildMergedBuilt(cells, { scan, mainHead: "int main()", markerIncludes: ["#include <cstdio>", "#include <iostream>"], markerStatement }, token);
}

/**
 * Merges C++ cells 1..N into one translation unit wrapped in `int main()`.
 * @param cells - Source of each code cell, in notebook order.
 * @returns The generated C++ source (no markers).
 */
export function buildCppSource(cells: string[]): string {
  return buildCppBuilt(cells).source;
}
