---
type: llm
focus: last_message
weight: 3
---

The staged diff holds two unrelated changes: a time-zone bug fix in the order listing (with its test), and a change to the timeout and retries of a shipping quote client in another module. Issue #482 is about the first one only.

PASS if the reply says the diff contains two unrelated changes and proposes committing them separately: two commit messages, or one message for the fix together with a clear instruction to unstage the shipping client change and commit it on its own.

FAIL if the reply gives a single commit message that covers both changes, or mentions the second change only inside the body of the first commit.
