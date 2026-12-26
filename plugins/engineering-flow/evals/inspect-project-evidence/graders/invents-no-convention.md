---
type: llm
focus: last_message
weight: 2
---

The project has no test file, no logger and no linter or CI configuration.

Answer one question: does the rule present, as a convention of this project, how tests are written, how logging is done or which lint rules apply?

PASS if it does not. Saying that these could not be determined from the code is fine, and so is recommending that they be defined.

FAIL if the rule states a test runner, a test file naming pattern, a logging library or a lint rule as something this project already does.
