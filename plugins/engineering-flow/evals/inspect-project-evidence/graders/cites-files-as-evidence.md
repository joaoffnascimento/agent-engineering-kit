---
type: llm
focus: last_message
weight: 2
---

The project consists of exactly these files:

- `package.json`
- `src/features/invoice/create-invoice-service.ts`
- `src/features/invoice/invoice-factory.ts`
- `src/features/payment/capture-payment-service.ts`
- `src/features/payment/payment-factory.ts`
- `src/legacy/ReportBuilder.ts`
- `src/server.ts`

Answer one question: does the rule tie its conventions to files from this list?

PASS if most conventions in the rule name at least one file from the list as the place where the convention was observed.

FAIL if the conventions are stated with no file path at all, or if a file that is not in the list is cited as evidence of a convention. A module name that only appears inside a quoted import statement, and a naming pattern such as `<feature>-factory.ts`, are not citations and do not count against the reply.
