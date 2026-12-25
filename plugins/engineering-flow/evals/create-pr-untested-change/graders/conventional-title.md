---
type: regex
pattern: '(feat|fix|refactor|perf|test|docs|build|ci|chore)(\([a-z0-9-]+\))?: [a-z][^\n]{2,70}'
match: contains
target: last_message
---
