# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- **review-panel** plugin: the `convene` skill, the read-only subagent `panel-reader`, fourteen reader profiles and a template for writing new ones. Two eval cases.
- **engineering-flow** plugin: skills `commit`, `create-pr`, `code-review`, `inspect-project` and `refine`; hooks `guard-git` and `guard-secrets`.
- **platform-ops** plugin: skills `k8s-change`, `k8s-troubleshoot`, `mongodb-review` and `metrics-pipeline`; the read-only subagent `k8s-troubleshooter`; hooks `guard-k8s` and `record-dry-run`.
- **skill-lab** plugin: the `skill-audit` skill and the linter it runs.
- Three rules (`core`, `typescript`, `clean-architecture`) and a script that installs them without overwriting.
- Eval cases in the native format, covering every skill.
- A generated inventory with the context budget, a scrub check for environment data, and nine architecture decision records.

### Changed

- Eval graders with several conditions were split into graders that ask one question each, after the first full round failed correct replies on split votes.
- The `mongodb-review` eval fixture gained an import it was missing, and the `k8s-troubleshoot` case now starts the skill by its slash command.
- The inventory now reports what Claude Code itself projects as always in context, including its fixed cost for having skills installed. The earlier figure counted only the text of the kit.

### Fixed

- `guard-git` let a secret through when `git add` and `git commit` were on the same command line, because nothing was staged yet when the hook ran.
- The README claimed more than the cluster guard does for `helm` and for commands with no dry-run.
- `k8s-troubleshoot` named its subagent without the plugin prefix, so Claude Code ran a general-purpose agent instead of the read-only one. The linter now rejects that (SK11).
