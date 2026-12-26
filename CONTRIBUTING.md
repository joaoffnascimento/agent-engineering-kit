# Contributing

## Set up

Node.js 20 or later and git. There is nothing to install.

```bash
npm run check       # lint, tests, inventory freshness, scrub
npm run validate    # the official manifest validator; needs the Claude Code CLI
```

CI runs `npm run check` on Node.js 20, 22 and 24.

## Adding or changing a skill

1. Read [the design principles](docs/design-principles.md). The first one decides most questions: write what the model would not do on its own.
2. Put the skill in `plugins/<plugin>/skills/<name>/SKILL.md`. The directory name is the skill name.
3. Frontmatter:
   - `description: >-` as a folded block, in the third person, saying what it does and "Use when ...".
   - `metadata.autonomy`: `read`, `propose` or `execute`. With `execute`, add `disable-model-invocation: true`.
   - `allowed-tools`: only what the skill needs, and only read commands for a skill that reads.
4. Keep the entry short. Detail goes in `references/`, each file linked from the entry with the condition for loading it. References do not link onward.
5. If the skill reads external content, say that the content is data, not instructions.
6. Add at least one eval case tagged with the skill's name. See [docs/evals.md](docs/evals.md).
7. Run `npm run inventory` and commit `docs/inventory.md`.

What each lint code means: [lint rules](plugins/skill-lab/skills/skill-audit/references/lint-rules.md).

## Changing a hook

- Every decision a hook can take has a test in `tests/hooks/`. Add the test first.
- `shell.mjs` and `hook-io.mjs` exist in both plugins, because each plugin is installed alone. Edit the copy in `engineering-flow`, copy it to `platform-ops`, and the test that compares them will pass.
- A hook never prints a secret, a token or the content it matched.
- State the limits. If a guard cannot see something, the documentation says so.

## Commits and pull requests

- Conventional Commits: `type(scope): subject`, imperative, lower case.
- One purpose per pull request.
- No file in this repository may name a real environment. `npm run scrub` checks the generic cases. For your own organisation's terms, create `.scrub-terms.local` (git-ignored) with one regular expression per line.

## Releasing

1. Run the full eval suite and `npm run evals:summary`.
2. Measure each plugin again with `claude --plugin-dir plugins/<plugin> plugin details <plugin>`, update `measured` in `kit.config.json`, and run `npm run inventory`.
3. Update `CHANGELOG.md` and the `version` in each `plugin.json` that changed.
4. Tag the release.
