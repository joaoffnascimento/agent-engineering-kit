# Rules

Three rules. One is always loaded, two load only when a matching file is in context.

| Rule | Loads | Holds |
|---|---|---|
| `core.md` | every session | priorities, naming, errors, security baseline |
| `typescript.md` | `**/*.ts`, `**/*.tsx` | the strict TypeScript subset |
| `clean-architecture.md` | `**/src/**/*.ts` | layers, where a rule lives, when a pattern earns its place |

Every rule states why it exists and names its exceptions. A rule with no exception clause gets applied where it does not fit.

## Install

Claude Code plugins cannot ship rules, so these are copied.

```bash
scripts/install-rules.sh --dry-run        # show what would change
scripts/install-rules.sh                  # into ./.claude/rules of the current project
scripts/install-rules.sh --target ~       # into ~/.claude/rules, for every project
```

The script never overwrites silently: an existing file that differs is kept as `<name>.bak-<timestamp>`. `core.md` has no path filter, so Claude Code loads it in every session once it is in the rules folder.

## Your organisation's conventions do not belong here

Package names, folder layouts and house style are specific to a codebase. Generate them where they live, from the code itself:

```
/engineering-flow:inspect-project
```

That writes `.claude/rules/<project>.md` in the project, with each convention tied to the files where it was observed.
