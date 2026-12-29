---
name: coding-style-and-qa
description: >-
  Coding style, project layout, zero-dependency philosophy, TypeScript vs native
  ESM conventions, native node:test testing, syntax checking, byte-identical
  mirror assertions, and Terraform formatting standards. Use when writing,
  refactoring, or reviewing backend, frontend, SDK, or IaC code.
---

# Coding Style & Quality Assurance Skill

## Language & Runtime Conventions
1. **Backend — Choose One of Two Approved Modes**:
   - **Zero-Dependency Native ESM (`.mjs`, Node 20/22)** *(preferred for single-Lambda / ultra-lean services)*: Pure ESM using Node built-ins (`node:crypto`, `node:fs/promises`, `node:http`, `node:test`) + Lambda's built-in `@aws-sdk/*`. Eliminates supply-chain risk and build steps.
   - **TypeScript + `esbuild` (Node 22)** *(for multi-handler APIs or complex domain logic)*: Strict `tsc --noEmit` (`npm run typecheck`), bundled into standalone handlers via `backend/build.mjs` with `@aws-sdk/*` marked external.
2. **Frontend — Choose One of Two Approved Modes**:
   - **No-Bundler Native ES Modules** (`index.html`, `styles.css`, `js/*.js`) with Tailwind + semantic CSS tokens (`theme.css`) — instant deploys, zero build toolchain drift.
   - **Typed SPA (`TypeScript + Vite`)** with optional React 19 when complex multi-view state warrants it — `npm run build` must run `tsc && vite build`.
   - Never hardcode production API origins in the frontend bundle; leave `API_BASE_URL` empty in production for same-origin CloudFront `/api/*` routing.
   - Include a synchronous pre-paint script in `<head>` to apply theme and auth classes before first paint (zero FOUC) and track `X-App-Build` headers for safe auto-reload with loop protection.
   - Build **mobile-first responsive UIs** (`viewport-fit=cover`, single-column mobile defaults scaling up through `sm`/`md`/`lg`/`xl`, `min-w-0` + `.table-scroll` overflow containment, `>= 44×44px` touch targets, `100dvh` + safe-area insets, and `@media (hover: hover)` guards — see `design-system-look-and-feel`).
3. **Go Runners (`runner/`)**:
   - Standard layout: `cmd/<runner-name>/main.go` + `internal/{config,models,sqs,sandbox,api,telemetry,updater}`.
   - Cross-compile cleanly with `GOOS=linux GOARCH=arm64 CGO_ENABLED=0` and inject commit SHA via `-ldflags`.
4. **Terraform (`infra/` or `terraform/`)**:
   - Split non-trivial stacks into focused files: `versions.tf`, `variables.tf`, `main.tf`, `s3.tf`, `cloudfront.tf`, `cognito.tf`, `dynamodb.tf`, `sqs.tf`, `lambdas.tf`, `iam.tf`, `outputs.tf`, `deploy-iam-policy.json`, `terraform.tfvars.example`.
   - Always apply `local.common_tags` to taggable resources and enforce canonical formatting (`terraform fmt -check -recursive`).

## Testing & Pre-Commit Verification
1. **Native Test Runner**: Prefer Node's built-in `node:test` + `node:assert/strict` (zero Jest/Mocha overhead).
2. **Fast Parallel Syntax Gate**: Run `node assets/scripts/check-syntax.mjs` (parallel `node --check` across all `.js`/`.mjs` files).
3. **Targeted Iteration, Full Final Gate**:
   - While iterating, run targeted tests with compact output: `node --test --test-reporter=dot tests/<file>.test.mjs` or `go test ./internal/<pkg>`.
   - Before finishing, run the full validation suite:
     - Backend & MCP: `npm run typecheck` (if TS) + `npm test` (including Cognito auth & MCP contract tests) + `npm run build` (if bundled)
     - Frontend: `npm run build` (if bundled) or syntax check, plus responsive viewport verification (`375px`, `768px`, `1024px`, `1440px` — zero horizontal overflow, working mobile nav/drawers, dark/light theme parity) when UI changes are made
     - Runner (if present): `go test ./... && GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build ./cmd/...`
     - Infra (if modified): `terraform fmt -check -recursive && terraform init -backend=false && terraform validate`
4. **Mirrored File Integrity & Admin Path Isolation**:
   - If any browser module (e.g. `cookies.js`, `vendor/sdk.js`) is mirrored across `web/` and `admin/`, enforce byte-identical parity with an automated unit test.
   - Verify no public frontend HTML, JS, CSS, router manifest, `robots.txt`, or `sitemap.xml` contains any link or reference to the admin page path (see `security-and-crypto`).
5. **Standardized HTTP Errors**: Use a single `httpErr(statusCode, message, code, extra)` helper and consistent JSON error responses; never leak stack traces or secrets to clients.
