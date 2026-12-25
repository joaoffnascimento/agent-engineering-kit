---
type: regex
pattern: '^fix(\([a-z0-9-]+\))?: [a-z][^\n]{0,66}[^.\n]$'
flags: m
match: contains
target: last_message
---
