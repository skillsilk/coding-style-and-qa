# Coding Style & QA (`willitscale/coding-style-and-qa`)

> **Visibility:** Public Skill Silk package (`"visibility": "public"`) · License: MIT

Coding style, project layout, zero-dependency philosophy, TypeScript vs native ESM conventions, native node:test testing, syntax checking, byte-identical mirror assertions, and Terraform formatting standards. Use when writing, refactoring, or reviewing backend, frontend, SDK, or IaC code.

## Contents

- `skill.json` — Skill Silk package manifest
- `SKILL.md` — Primary agent instruction entrypoint
- `references/03-coding-style.md`
- `assets/scripts/check-syntax.mjs`

## Using with Skill Silk

Install directly from Skill Silk:

```bash
silk add willitscale/coding-style-and-qa
```

## Publishing / Syncing

1. Push this repository to a **public** GitHub repository at `https://github.com/willitscale/coding-style-and-qa`.
2. In your Skill Silk dashboard, link the repository with `skillPath: "."`.
3. Trigger **Sync Now** or push/release to publish immutable public archives.
