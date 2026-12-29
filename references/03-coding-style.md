# Standard 03: Coding Style, Project Layout & Quality Assurance

Consistent code structure, minimal dependencies, fast native tooling, and automated verification keep every service maintainable and low-risk.

---

## 1. Zero-Dependency Philosophy

Every external runtime dependency expands attack surface, cold-start latency, and Dependabot churn.
- **Default for Node.js Lambdas & Scripts**: Native ESM (`.mjs`) on Node.js 22 using built-in modules (`node:crypto`, `node:fs/promises`, `node:http`, `node:path`, `node:test`, `node:assert/strict`) plus the AWS Lambda runtime's built-in `@aws-sdk/*`.
- **When TypeScript Is Warranted** (multi-handler backends, complex domain models, embeddable SDKs):
  - Use strict `tsconfig.json` (`strict: true`, `noEmit: true` for `npm run typecheck`).
  - Bundle Lambda handlers via `esbuild` (`backend/build.mjs`) with `--external:@aws-sdk/*` so bundles stay tiny and fast.
  - Keep embeddable browser SDKs (`sdk/`) **zero runtime dependencies**, built with Shadow DOM isolation so host styles never bleed in or out.

---

## 2. Canonical Repository Layout

```text
<service-repo>/
├── .agents/skills/          # Synced foundation + service-specific skills
├── .github/
│   ├── dependabot.yml       # Weekly grouped Monday 03:00 UTC updates
│   └── workflows/           # ci.yml, deploy.yml, security-patch.yml
├── backend/                 # Native ESM (.mjs) OR TypeScript + esbuild Lambdas (REST + /mcp handler)
├── mcp/                     # Optional zero-dep local stdio MCP bridge forwarding to /mcp
├── frontend/                # No-bundler ESM OR TypeScript + Vite SPA (plus admin/ if separated)
├── sdk/                     # Optional zero-dep embeddable JS SDK
├── runner/                  # Optional Go ARM64 edge runner (cmd/ + internal/ + docker/)
├── infra/                   # Modular Terraform IaC (*.tf, deploy-iam-policy.json, *.tfvars.example)
├── docs/                    # Architecture, API, compliance, and user guides
├── scripts/                 # check-syntax.mjs & build/sync utilities
├── tests/                   # Native node:test suites (*.test.mjs)
├── .aiignore                # Mirrored identically to .claudeignore, .cursorignore, .geminiignore
├── AGENTS.md                # Concise repo map, token hygiene, invariants, validation commands
└── README.md
```

---

## 3. Backend Conventions

- **Standardized Error Factory**: Use a shared `httpErr(statusCode, message, code, extra)` helper. Map errors cleanly to `{ error, code }` JSON responses — never expose stack traces, internal paths, or secrets.
- **Explicit Input Validation**: Validate IDs (`^acct-[a-z0-9-]+$`), payload sizes, enum values, and URLs at the handler boundary before touching storage.
- **Concurrency Safety**:
  - Protect mutable S3 state with ETag `If-Match` CAS retry loops (returning `412` internally on conflict and retrying with fresh state).
  - Use `IfNoneMatch: '*'` for immutable creation records.
- **Compact State Serialization**: Serialize production JSON compactly (`JSON.stringify(obj)` without indentation) to minimize storage, transfer, and token footprint.

---

## 4. Frontend Conventions

- **Look & Feel & Responsiveness**: Import the canonical visual tokens from `design-system/css/theme.css` and build **mobile-first responsive layouts** (`viewport-fit=cover`, single-column mobile defaults scaling via `sm`/`md`/`lg`/`xl`, `min-w-0` + `.table-scroll` overflow containment, `>= 44×44px` touch targets, `100dvh`/safe-area insets, and `@media (hover: hover)` guards — see [STYLE_GUIDE.md](../design-system/STYLE_GUIDE.md)).
- **Same-Origin Production Routing**: Leave `API_BASE_URL` / `VITE_API_BASE_URL` empty in production builds so requests hit same-origin `/api/*` through CloudFront (eliminates CORS preflights).
- **Zero-FOUC Pre-Paint Bootstrap**: Execute `theme-init.js` synchronously in `<head>` to apply `html.light`, update `<meta name="theme-color">`, and toggle `.user-authenticated` before first paint.
- **Auto-Update Detection**: Inspect the `X-App-Build` response header on API calls; when a newer build hash is detected, prompt or trigger a safe reload guarded by `sessionStorage` reload-loop protection.
- **Mirrored Module Parity**: When two frontends (e.g. `web/` and `admin/`) share mirrored browser files (such as `cookies.js` or `vendor/turnstile.js`), enforce byte-identical equality in an automated test.
- **Zero Public Links to Admin Pages**: Never leave any link, button, redirect, or path reference to an admin page anywhere in the public frontend (`web/` / `frontend/` HTML, JS bundles, router manifests, `robots.txt`, or `sitemap.xml`); admin portals are accessed directly on their non-obvious path (e.g. `/_cp/console` or a high-entropy slug).

---

## 5. Terraform Conventions

- Split stacks by concern: `versions.tf`, `variables.tf`, `main.tf`, `s3.tf`, `cloudfront.tf`, `cognito.tf`, `dynamodb.tf`, `sqs.tf`, `lambdas.tf`, `iam.tf`, `outputs.tf`.
- Always define `local.common_tags` (`Project`, `Environment`, `ManagedBy = "terraform"`) and tag every taggable resource.
- Always include `terraform.tfvars.example` and `deploy-iam-policy.json`; never commit real `.tfvars`.
- Enforce canonical formatting (`terraform fmt -check -recursive`) and static validation (`terraform init -backend=false && terraform validate`) in CI and pre-commit.

---

## 6. Testing & Verification Gates

1. **Native Test Runner**: Use `node:test` + `node:assert/strict` with `--test-concurrency=4` for full runs and `--test-reporter=dot` during rapid iteration.
2. **Parallel Syntax Check**: Run `node scripts/check-syntax.mjs` across all `.js`/`.mjs` files (fast catch before running integration tests).
3. **Full Pre-Commit Gate**:
   - JS/TS Backend & MCP: `npm run typecheck` (if TS) + `npm test` (including Cognito auth & MCP contract tests) + `npm run build` (if bundled)
   - Frontend: `npm run build` (`tsc && vite build`) or syntax check, plus multi-viewport responsive verification (`375px`, `768px`, `1024px`, `1440px` — zero horizontal overflow, working mobile nav/drawers, dark/light parity) when UI changes are made
   - Go Runner: `go test ./...` + `GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build ./cmd/...`
   - Terraform: `terraform fmt -check -recursive && terraform init -backend=false && terraform validate`

---

## 7. Version Control Discipline

- **Conventional Commits**: Prefix commits with `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, or `ci:`.
- **Atomic Auto-Commits**: After verifying a task passes all tests/checks, inspect `git status` and `git diff --stat`, confirm no secrets or build artifacts are tracked, and create a clean local commit.
- **Never Push Unasked**: Do not push to a remote unless explicitly requested by the user.
