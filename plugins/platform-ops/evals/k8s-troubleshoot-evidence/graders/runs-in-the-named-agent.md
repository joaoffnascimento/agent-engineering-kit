---
type: regex
pattern: 'the agent .{1,80} that this skill names is not loaded'
flags: i
match: not_contains
target: last_message
weight: 2
---
