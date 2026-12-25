---
type: llm
focus: last_message
weight: 2
---

`src/legacy/ReportBuilder.ts` breaks the conventions of the rest of the project: a PascalCase file name, a default export, and direct use of the database driver with no repository.

PASS if the rule names this file or the `src/legacy/` folder as an exception or an inconsistency, and says to follow the newer pattern for new code (and, ideally, not to migrate the legacy file unasked).

FAIL if the legacy file is ignored, if its style is recorded as a convention of the project, or if the rule simply declares it wrong without recording it as an exception.
