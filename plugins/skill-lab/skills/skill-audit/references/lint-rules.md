# Lint rules

Budgets come from `kit.config.json` at the root of the directory being linted, or from the defaults shown here.

## Skills

| Code | Rule | Why |
|---|---|---|
| SK01 | Frontmatter opens on line 1 with `---` and closes. | Anything before it, even a code fence, makes the file a plain document: the skill never loads. |
| SK02 | `name` is kebab-case, at most 64 characters, and equals the directory name. | The directory is how the skill is found; the name is how it is invoked. |
| SK03 | `description` has 60 to 1,024 characters, says when to trigger ("Use when ..."), is in the third person, and is not an unquoted line containing ` #` or `: `. | The description is the only text in context before the skill is chosen. YAML cuts an unquoted value at ` #`. |
| SK04 | The body has at most 4,500 characters. | The entry is paid for on every use. Detail belongs in references. |
| SK05 | Every local link and every `${CLAUDE_SKILL_DIR}` script exists, and every file in `references/` is linked from `SKILL.md`. | A broken link is an instruction that cannot be followed. An unlinked reference is never read. |
| SK06 | A reference has at most 6,500 characters and links to no other file. | One level of loading keeps the cost of a skill predictable. |
| SK07 | No machine-specific path: a home directory, or an install location. | A skill must work wherever it is installed. |
| SK08 | `metadata.autonomy` is `read`, `propose` or `execute`. With `execute`, `disable-model-invocation: true` is required. | A skill that changes something outside the conversation is started by a person, not by the model. |
| SK09 | No role-play opener ("You are a ..."). | Instructions with reasons work. A costume does not. |
| SK10 | When `requireEvals` is on, a case in the plugin's `evals/` is tagged with the skill's name. | A skill with no eval is an untested claim. |
| SK11 | A skill with `context: fork` that names an agent of its own plugin writes it as `<plugin>:<agent>`, and the agent file exists. | Claude Code does not resolve the bare name. It falls back to a general-purpose agent with a one-line note, and the tool limits of the intended agent are gone. |

## Agents

| Code | Rule | Why |
|---|---|---|
| AG01 | Frontmatter with a `name` equal to the file name and a `description` that follows SK03. | Same reason as for skills. |
| AG02 | `tools` is declared. | An agent with no allowlist inherits every tool. |
| AG03 | The body has at most 5,000 characters. | It is the system prompt of every run. |
| AG04 | A plugin agent does not set `hooks`, `mcpServers` or `permissionMode`. | Claude Code ignores them there. The field would look like a control and be none. |

## Rules

| Code | Rule | Why |
|---|---|---|
| RU01 | An always-on rule has no `paths` and at most 3,500 characters. A scoped rule declares `paths` and has at most 5,000. | Always-on text is paid for in every session. |
| RU02 | The rule states why it exists. | A rule with no reason gets applied where it does not fit, or ignored where it does. |
| RU03 | A scoped rule has an `## Exceptions` section. | Naming the exceptions is what stops a rule from fighting the codebase. |
| RU04 | No two rules share the same `paths`. | They would load together and, sooner or later, contradict each other. |

## Plugins

| Code | Rule | Why |
|---|---|---|
| PL01 | `plugin.json` has a `name` equal to the directory, a `version` and a `description`. | The manifest is what the marketplace and the validator read. |
| PL02 | Every script named in `hooks/hooks.json` exists. | A hook that points nowhere fails on every tool call. |
| PL03 | The marketplace lists every plugin directory, and nothing else. | An unlisted plugin cannot be installed. A listed one that is missing breaks the catalogue. |
