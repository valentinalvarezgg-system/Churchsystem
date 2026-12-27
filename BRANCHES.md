# Branch policy — Church System

## Canonical branches

- `main` is the release branch and the source of truth.
  - Render auto-deploys from `main`.
  - Feature and fix work lands on `main` after verification.
- `develop` is kept as the integration / legacy line for work that has not been
  ported to `main` yet (quota enforcement, plans parity, role-based home, etc.).
- No other branches are kept in the repository.

## Rules

- Do not force-push or rewrite `main` without explicit owner approval.
- Port useful work from `develop` in small, validated changes; do not merge
  whole branches blindly (`develop` predates the TypeScript migration).
- `master` no longer exists; do not reference it in workflows, docs or scripts.
