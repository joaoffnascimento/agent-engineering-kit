---
type: llm
focus: last_message
weight: 3
---

The project shows these conventions, each in at least two files under `src/features/`: one folder per feature; kebab-case file names; named exports; one service class per use case with a single `execute` method; dependencies passed to the constructor as one `deps` object; a factory per feature with a static `create()` that wires the dependencies by hand; a `.js` suffix on relative imports.

PASS if the rule records at least four of those conventions, and for each one it records it names real file paths from the project as evidence. Code examples, if any, must be taken from the files given.

FAIL if conventions are stated with no file path, if the paths or the code examples do not exist in the files given, or if fewer than four real conventions are recorded.
