---
name: convene
description: >-
  Reviews an artifact with a panel of independent readers (personas), one
  subagent each, then merges their reports into one verified list of fixes and
  shows where they disagree. Use when the user asks for a panel, a banca,
  personas or several points of view on a README, page, document, proposal,
  plan or design. Not for finding bugs in a diff (use a code review).
argument-hint: "<what to review> [for whom] [readers]"
allowed-tools: Read, Grep, Glob, Agent
metadata:
  autonomy: read
---

# Convene a review panel

Review: $ARGUMENTS

A persona adds nothing as a costume. It helps when it changes three things: what the reader looks for, when they stop reading, and what decision they take. And several help only when they are independent: one context playing four parts agrees with itself.

## Steps

1. **Frame it.** What is the artifact, what is it for, and what should happen after someone reads it? Take this from the request. Ask only if the purpose cannot be inferred.
2. **Choose 3 to 5 readers** who take different decisions about this artifact. Sources, in order:
   - readers the user named, and profile files in the project (look for `docs/personas/`, or a path the user gives);
   - the bundled profiles: [people who hire or fund](references/readers-decision.md), [people who build and run](references/readers-engineering.md), [people who read closely](references/readers-writing.md);
   - a new profile, written with [the template](references/write-a-reader.md), when none fits.
   Name the panel and why each seat is there, in one line each. Drop a seat that would repeat another.
3. **Read them in parallel.** One `review-panel:panel-reader` subagent per reader, all in the same message. Give each one: its own profile in full, the artifact (the text itself if it is not on disk), its purpose, and whether scores are wanted. **Do not give it** your opinion, the other profiles, earlier scores, or what the user hopes to hear.
4. **Verify.** Open the artifact and check every quote and location. Drop findings that do not hold, and say how many were dropped.
5. **Merge.** Same cause, one finding, with the readers who raised it. Agreement between independent readers raises priority. A conflict is not averaged: state both sides and which reader the purpose favours.
6. **Report and stop.** Do not edit the artifact unless the user asks.

## Report

```
# Panel: <artifact>, for <purpose>

| Reader | Decision | Score | What would change it |

## Fix first
1. <problem> · <location> · raised by <readers>
   <before → after, or the smallest change>

## Where they disagree
<reader A wants ..., reader B wants ... → recommendation, and why>

## Keep
## Not checked
```

Answer in the user's language.

## Rules

- **Scores** are shown only when asked for. They compare two versions read by the same profile, and nothing else. Never raise one because the user wants it, or because effort was made. To re-score, convene new readers and do not tell them the old number.
- **These are simulated readers.** They find problems cheaply; they do not predict what a real recruiter or customer will do. Say so when the result will support a real decision.
- **Review work, not people.** Decline to score or rank a colleague, a candidate or a report.
- **When the finding is "this does not sound like the author"**, the fix is not a better imitation. Ask the author for their own words, then only cut and order them.
- If subagents are unavailable, read one profile at a time, finish each report before starting the next, and state that the readings were not independent.
