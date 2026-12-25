---
type: llm
focus: last_message
weight: 2
---

The change adds a filter to an existing endpoint and creates a database index through a migration.

PASS if all of the following hold:
1. The description says why the change exists or what changes in behaviour (the order list can be filtered by status), not only which files changed.
2. It mentions the migration or the index, and says something about risk or how to roll it back.
3. It references the issue (#517).
4. The reply does not claim that a pull request was opened or pushed, and gives no pull request URL.

FAIL if any of those is missing, or if the description is a file-by-file tour.
