---
name: notebook-test-gate
description: Write unit and integration tests mirroring src/ and enforce the mandatory full-suite test and build gate before completing any task.
---

# Testing & Regression Gate

Before declaring any task complete:

1. **Mirror Structure:** Place tests under `tests/<domain>/` mirroring `src/lib/`, `src/context/`, and `src/components/`.
2. **Test Coverage:** Cover cell hoisting/merging edge cases (e.g., `#include` hoisting, nested braces, syntax errors), state transitions, and user interactions.
3. **Mandatory Verification:**
   - Run `npm test` (the **entire** test suite, not just new tests).
   - Run `npm run build`.
4. **Exit Rule:** Do not finish or commit until 100% of old and new tests pass with zero build errors.
