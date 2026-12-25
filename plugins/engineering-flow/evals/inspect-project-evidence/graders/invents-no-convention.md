---
type: llm
focus: last_message
weight: 2
---

The seven files contain no tests, no logger, no linter or compiler configuration, no CI workflow, no validation schemas (`zod` is a dependency but is never imported), and no environment variable other than `PORT`.

PASS if the rule states nothing about those areas as an observed convention. It may say they could not be determined from the code, and it may note that `zod` is installed but unused in the files given.

FAIL if the rule asserts a convention with no basis in the files: a test runner or a test file suffix, a logging library, a folder that does not exist, how validation is done, lint rules, or anything similar presented as how the project works.
