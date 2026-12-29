# Coding Style & QA (`willitscale/coding-style-and-qa`)

> **Visibility:** Private Skill Silk package (`"visibility": "private"`)

Coding style, project layout, zero-dependency philosophy, TypeScript vs native ESM conventions, native node:test testing, syntax checking, byte-identical mirror assertions, and Terraform formatting standards. Use when writing, refactoring, or reviewing backend, frontend, SDK, or IaC code.

## Contents

- `skill.json` — Skill Silk package manifest
- `SKILL.md` — Primary agent instruction entrypoint
- `references/03-coding-style.md`
- `assets/scripts/check-syntax.mjs`

## Using with Skill Silk

Requires a `SILK_TOKEN` belonging to the owning Skill Silk account:

```bash
SILK_TOKEN=<your-token> silk add willitscale/coding-style-and-qa
```

## Publishing / Syncing

1. Push this repository to a **private** GitHub repository at `https://github.com/willitscale/coding-style-and-qa`.
2. In your Skill Silk dashboard, link the repository with `skillPath: "."`.
3. Trigger **Sync Now** or push/release to publish immutable private archives.
