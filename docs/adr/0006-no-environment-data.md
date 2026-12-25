# ADR 0006: Nothing here describes a real environment

- Status: accepted
- Date: 2026-12-25

## Context

Material like this grows out of real work, and real work has hostnames, account ids, package names and house conventions. It is easy for them to end up in a rule or an example. In a public repository that is a leak. Even in a private one it makes the rule wrong for every other codebase.

## Decision

- Nothing in this repository names an employer, a customer, a hostname, an account or an internal package. Examples use invented services and reserved domains.
- Conventions that belong to one codebase are not shipped. The `inspect-project` skill generates them inside that codebase, from its own code, as a project rule.
- `npm run scrub` fails when a publishable file carries a secret in a vendor format, a cloud account id, a home-directory path or an e-mail address outside the reserved example domains.
- Terms specific to an organisation go in `.scrub-terms.local`, which is git-ignored. A public list of what must stay private would itself be the leak.
- The scrub check reports the file, the line and the kind. It never prints what it matched.

## Consequences

- The check runs in CI with the generic patterns, and on the maintainer's machine with the local terms as well.
- Test fixtures that need a secret-shaped value build it at runtime, so that no literal exists in a file.
- The patterns catch known shapes. A sentence that describes an internal system in plain words passes. Review before publishing is still required.
