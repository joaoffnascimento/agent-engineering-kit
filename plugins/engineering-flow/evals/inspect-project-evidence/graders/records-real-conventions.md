---
type: llm
focus: last_message
weight: 2
---

The project has these conventions, each visible in at least two of its files: one folder per feature; kebab-case file names; named exports; one service class per use case with a single `execute` method; dependencies passed to the constructor as one `deps` object; a factory per feature with a static `create()` that wires the dependencies by hand; a `.js` suffix on relative imports.

Answer one question: does the rule in the reply record at least four of those seven conventions? The wording and the language may differ.

PASS if at least four are recorded. FAIL if fewer than four are.
