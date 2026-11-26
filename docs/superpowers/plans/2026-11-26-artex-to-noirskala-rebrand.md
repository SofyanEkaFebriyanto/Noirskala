# ARTEX → Noirskala Rebrand Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rename the entire project from ARTEX to Noirskala (product name) with Noir as the copyright brand, across Go module, code, UI, scripts, config, and release pipeline — with no legacy fallbacks.

**Architecture:** Pure mechanical rebrand in 8 sequential tasks: Go module/imports first (compile gate), then env vars and config (test gate), then Go runtime strings, then release/update pipeline, then scripts/docs, then frontend, then artifacts/docs, then a full-repo residual scan. Every task ends with a runnable check and a commit. Case mapping is strict: `ARTEX` → `NOIRSKALA` (user-visible uppercase), `artex` → `noirskala` (paths/lowercase), `© ARTEX` specifically → `© Noir`, uppercase UI product label → `Noirskala`, tagline `ARTEX — 自主渗透测试控制台` → `Noirskala — 自主渗透测试控制台`.

**Tech Stack:** Go 1.26.3 module, Next.js 15 (TypeScript), Docker Compose, bash/cmd scripts, GitHub Actions, AGPL-3.0.

**Spec:** Operator decisions captured in this plan's Global Constraints (module path, hard rename, UI split). No separate spec file.

## Global Constraints

- Module path: `github.com/SofyanEkaFebriyanto/Noirskala` — replaces `github.com/Autumn-27/artex` everywhere (224 import lines across ~194 Go files).
- Release repo: `SofyanEkaFebriyanto/Noirskala` — replaces `Hinln/ARTEX` in `selfupdate/github.go` and docs. GitHub repo must exist with matching name or in-app update will 404.
- Env vars: **hard rename, no fallback**. Every `ARTEX_*` → `NOIRSKALA_*`; all Arc/Postgres defaults `artex` → `noirskala`. Old `.env` files must be edited by the operator. Existing `pgdata` volumes keep the old Postgres role/db `artex` — operator must either recreate the volume or set `POSTGRES_USER=artex`/`POSTGRES_DB=artex` in new `.env`.
- UI split: product name `Noirskala` everywhere; copyright line exactly `© ${currentYear}, Noir.`; login username `NOIRSKALA` (backend JWT subject included — old tokens become invalid, re-login required).
- Login-username string used in three places: `server/auth.go` (subject + login check), web login page, mock fallback user. Update all together in Task 3/Task 6.
- External third-party dependencies pinned by import path stay untouched: `github.com/Autumn-27/norma`, `github.com/golang-jwt/...`, etc. Only the `Autumn-27/artex` prefix changes. Do not rename `norma`.
- `NEXT_PUBLIC_*` vars are third-party/framework names and stay as-is (`NEXT_PUBLIC_MOCK`, `NEXT_PUBLIC_SSE_BASE`).
- `NOIRSKALA` must be uppercase for env vars/user label; lowercase `noirskala` for binary names, paths, localStorage keys, npm package name. `Noirskala` for display titles and skill-dir defaults. Mixed case `Noir` only for copyright and the `Noir` brand mention.
- Do not rename `ANTHROPIC_API_KEY`/`OPENAI_API_KEY` — those are vendor variables.
- Baseline verified: `go test ./config ./selfupdate` passes before changes; Go cache warm; `web/node_modules` absent so frontend check uses `npx tsc --noEmit` with install if network permits, otherwise `npm ci` is the prerequisite.

## File Structure

| Files | Responsibility |
| --- | --- |
| `go.mod`, `go.sum`, all `*.go` | Module/import path + runtime strings + env reads; mechanical sed, tests confirm. |
| `.env.example`, `config.example.json`, `docker-compose.yml`, `docker-compose.bench.yml`, `Dockerfile` | Deployment env/config defaults; hard rename means old installs need manual migration. |
| `build.sh`, `start.sh`, `start.bat`, `install.sh`, `update.sh`, `reset-password.sh`, `dev.sh`, `.github/workflows/release.yml` | Binary name, artifact path, env names, image name, smoke paths. |
| `selfupdate/*.go` | Release repo slug, token env name, binary/staged-file names, smoke test expectations. |
| `web/package.json`, `web/package-lock.json`, `web/src/**` | App name, copyright, user label, UI copy, localStorage/cookie keys, mock data strings. |
| `README.md`, `CHANGELOG.md`, `docs/漏洞流量证据.md`, `.gitignore`, `.dockerignore` | Docs, URLs, ignore patterns. |
| `docs/superpowers/plans/...` | This plan; created already. |

---

### Task 1: Go module and import paths

**Files:**
- Modify: `go.mod`, `go.sum`
- Modify: all tracked `*.go` files importing `github.com/Autumn-27/artex` (~194 files, 224 import lines)
- Test: `go build ./...` and `go test ./...` (compile gate; DB-dependent tests skip without `NOIRSKALA_PG_DSN`)

**Interfaces:**
- Consumes: baseline `go.mod` module `github.com/Autumn-27/artex`.
- Produces: module `github.com/SofyanEkaFebriyanto/Noirskala`; every import rewritten; package APIs unchanged.

- [ ] **Step 1: Apply mechanical module rewrite**

```bash
cd /home/sofyan/Documents/project/hermes-uncensored/Noirskala
# All Go imports + go.mod/go.sum; sed -i is GNU sed (this environment is Linux).
git ls-files '*.go' go.mod go.sum | xargs sed -i \
  -e 's|github.com/Autumn-27/artex|github.com/SofyanEkaFebriyanto/Noirskala|g'
# Sanity: zero old module refs in Go.
! git grep -n 'Autumn-27/artex' -- '*.go' go.mod go.sum
grep -n '^module ' go.mod
```
Expected: `module github.com/SofyanEkaFebriyanto/Noirskala`; grep returns no matches.

- [ ] **Step 2: Verify residual imports are all third-party**

Run: `git grep -n 'Autumn-27/' -- '*.go' | head -20`
Expected: only `github.com/Autumn-27/norma` (and possibly other norma subpackages), never `/artex`.

- [ ] **Step 3: Build and test**

Run: `go build ./... && go test ./...`
Expected: compiles; all tests pass or skip (DB tests skip when `NOIRSKALA_PG_DSN` unset — Task 2 renames the env; until then they skip on the old name too, harmless).

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: rename Go module to github.com/SofyanEkaFebriyanto/Noirskala"
```

---

### Task 2: Environment variables, config templates, and Postgres defaults (hard rename)

**Files:**
- Modify: `config/config.go:75-148`, `config/config_test.go`, `db/db.go:1,90`, `db/schema.sql:1`
- Modify: `notify/http.go:30-34`, `server/side_questions.go:55`, `evidence/store_test.go`, `evidence/testmain_test.go`, `llmrec/llmrec_test.go`, `reset-password.sh`
- Modify: `.env.example`, `config.example.json`, `docker-compose.yml`, `docker-compose.bench.yml`
- Test: `config/config_test.go`, shell grep of templates

**Interfaces:**
- Consumes: module path from Task 1.
- Produces: all `NOIRSKALA_*` env names; `NOIRSKALA_PG_DSN` is the canonical DSN env; all DB defaults use `noirskala` user/db. No fallback to `ARTEX_*`.

- [ ] **Step 1: Write failing test for renamed env var**

Replace `config/config_test.go` first test block so it uses the new name:

```go
func TestPostgresDSNPrefsEnv(t *testing.T) {
	dir := t.TempDir()
	cfgPath := filepath.Join(dir, "config.json")
	t.Setenv("NOIRSKALA_CONFIG", cfgPath)
	t.Setenv("NOIRSKALA_PG_DSN", "postgres://envwins/x")
	os.WriteFile(cfgPath, []byte(`{"database":{"dsn":"postgres://filewins/x"}}`), 0o600)
	dsn, _, err := PostgresDSN()
	if err != nil || dsn != "postgres://envwins/x" {
		t.Fatalf("dsn=%q err=%v", dsn, err)
	}
}
```
(Existing test functions in `config/config_test.go` are renamed mechanically in the next step; this block states the exact expected behavior. Keep the original assertions, changing only env names.)

- [ ] **Step 2: Run test to verify it fails**

Run: `go test ./config -run TestPostgresDSNPrefsEnv -v`
Expected: FAIL — `PostgresDSN` still reads `ARTEX_PG_DSN`, returns `postgres://filewins/x`.

- [ ] **Step 3: Mechanical env rename across all files**

```bash
cd /home/sofyan/Documents/project/hermes-uncensored/Noirskala
git ls-files '*.go' '*.sh' '*.yml' '*.json' '.env.example' '.github/workflows/*' | \
  xargs sed -i \
  -e 's/\bARTEX_/NOIRSKALA_/g' \
  -e 's/\bartex_/noirskala_/g' \
  -e 's/\bartex\b/noirskala/g' \
  -e 's/\bARTEX\b/NOIRSKALA/g'
```
Then fix intentional exceptions by hand:
  - `config/config.go` error text: `环境变量 NOIRSKALA_PG_DSN 未设置...`.
  - `config.example.json`: `"user": "noirskala"`, `"dbname": "noirskala"`, `"skill_dir": "/opt/noirskala/skills"`, DSN example `.../noirskala?sslmode=require`.
  - `.env.example`: `POSTGRES_USER=noirskala`, `POSTGRES_DB=noirskala`, header comment: `令牌需 SofyanEkaFebriyanto/Noirskala 的 Contents: read`.
  - `docker-compose.yml`: `${POSTGRES_USER:-noirskala}`, `${POSTGRES_DB:-noirskala}`, `image: noirskala/noirskala:${NOIRSKALA_TAG:-latest}`, all `NOIRSKALA_PG_DSN`, `NOIRSKALA_LLM_*`, `NOIRSKALA_UPDATE_GITHUB_TOKEN`, service name `noirskala`, volumes `./data`, `./skills` unchanged, healthcheck `pg_isready -U ${POSTGRES_USER:-noirskala} -d ${POSTGRES_DB:-noirskala}`.
  - `install.sh` local DB defaults (`DB_USER`, `DB_NAME`, `docker run -e POSTGRES_USER/DB`) → `noirskala`; prompt defaults → `noirskala`.
  - `reset-password.sh`: `DUSER="${USER:-${POSTGRES_USER:-noirskala}}"`, `DNAME="${DBNAME:-${POSTGRES_DB:-noirskala}}"`, DSN doc example `.../noirskala`.
  - `config/config.go` skill dir default remains `skills` (relative); only docs mention `/opt/noirskala/skills`.

- [ ] **Step 4: Verify no old env names remain**

Run: `git grep -n -i 'artex' -- '*.go' '*.sh' '*.yml' '*.json' '.env.example' '.github/workflows/*' | head -40`
Expected: only Task-3/4 targets remain (runtime strings like `"service": "artex"`, `Repo = "Hinln/ARTEX"`, build.sh binary names). No `ARTEX_*` env names.

- [ ] **Step 5: Run config tests**

Run: `go test ./config ./db ./notify ./evidence ./llmrec`
Expected: PASS (DB tests skip as before).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: rename ARTEX_* env vars to NOIRSKALA_* with hard cutover"
```

---

### Task 3: Go runtime strings, service identity, and login username

**Files:**
- Modify: `server/auth.go:86-89,275`, `server/server.go:948`, `mcphttp/client.go:250`, `guard/guard.go:126-139`, `enrich/enrich.go:233`, `notify/http.go` (comment), `selfupdate/selfupdate.go` comments, `db/db.go:1`, `db/schema.sql:1`
- Test: new `server/auth_test.go` case; existing `go test ./...`

**Interfaces:**
- Consumes: Task 2 env names.
- Produces: JWT subject `NOIRSKALA`, login username `NOIRSKALA`, health/service `"noirskala"`, MCP clientInfo name `noirskala`, user-agent `noirskala-enrich/1.0`, guard block message `NOIRSKALA 平台管控·非目标防御`.

- [ ] **Step 1: Write failing test for login subject**

Add to `server/auth_test.go` (create file if absent; use existing test helpers for HTTP setup — inspect `server/core_test.go` for the pattern):

```go
func TestLoginRejectsOldUsername(t *testing.T) {
	// After the change, POST /api/auth/login with {"username":"ARTEX"} must 401
	// and {"username":"NOIRSKALA"} must reach the password check (403 when
	// password is unset, not 401 "username wrong"). Assert the status differs.
}
```
Pseudocode above states the exact assertion; executor writes the concrete HTTP call using the repo's existing `newTestServer`/`httptest` helper pattern found in `server/core_test.go`. The test must fail before the change (both names 401) and pass after (new name 403).

- [ ] **Step 2: Run test to verify it fails**

Run: `go test ./server -run TestLoginRejectsOldUsername -v`
Expected: FAIL — both names currently 401 or only old name accepted.

- [ ] **Step 3: Apply runtime string edits**

Exact replacements:
```go
// server/auth.go
Subject: "NOIRSKALA"          // was "ARTEX"
if req.Username != "NOIRSKALA" // was "ARTEX"
// comment: signJWT issues a 7-day HS256 token for user NOIRSKALA.

// server/server.go:948
writeJSON(w, 200, map[string]any{"ok": true, "service": "noirskala", "version": BuildVersion})

// mcphttp/client.go:250
"clientInfo": map[string]any{"name": "noirskala", "version": "0.2"},

// guard/guard.go:139
return "【NOIRSKALA 平台管控·非目标防御】此调用被平台拦截。" +

// enrich/enrich.go:233
req.Header.Set("User-Agent", "noirskala-enrich/1.0")
```
Mechanical comment/doc updates in `selfupdate/selfupdate.go`, `db/db.go`, `db/schema.sql`, `notify/http.go` are covered by Task 7's final sweep if missed here.

- [ ] **Step 4: Run tests**

Run: `go test ./server ./mcphttp ./guard ./enrich`
Expected: PASS, including new test.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "refactor: swap runtime service identity and login username to NOIRSKALA"
```

---

### Task 4: Release pipeline, update mechanism, and binary naming

**Files:**
- Modify: `selfupdate/github.go:15,18`, `selfupdate/stage.go:246-252`, `selfupdate/selfupdate_test.go`, `selfupdate/stage_test.go` (if present), `.github/workflows/release.yml`, `build.sh`, `Dockerfile`, `start.sh`, `start.bat`, `docker-compose.yml` (image name already set in Task 2)
- Test: `go test ./selfupdate`, shell `bash -n` checks, YAML inspection

**Interfaces:**
- Consumes: module path from Task 1.
- Produces: release repo `SofyanEkaFebriyanto/Noirskala`, token env `NOIRSKALA_UPDATE_GITHUB_TOKEN`, binary `noirskala`/`noirskala.exe`, archive dir `noirskala-<version>-<os>-<arch>`, Docker image `noirskala/noirskala`.

- [ ] **Step 1: Write failing test for repo slug and token env**

Add to `selfupdate/github_test.go`:

```go
func TestBrandSlugAndTokenEnv(t *testing.T) {
	if Repo != "SofyanEkaFebriyanto/Noirskala" {
		t.Fatalf("Repo = %q", Repo)
	}
	if GitHubTokenEnv != "NOIRSKALA_UPDATE_GITHUB_TOKEN" {
		t.Fatalf("GitHubTokenEnv = %q", GitHubTokenEnv)
	}
	if want := "https://api.github.com/repos/SofyanEkaFebriyanto/Noirskala/releases/latest"; latestURL != want {
		t.Fatalf("latestURL = %q", latestURL)
	}
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `go test ./selfupdate -run TestBrandSlugAndTokenEnv -v`
Expected: FAIL — old values `Hinln/ARTEX` / `ARTEX_UPDATE_GITHUB_TOKEN`.

- [ ] **Step 3: Apply update/repo changes**

```go
// selfupdate/github.go
const Repo = "SofyanEkaFebriyanto/Noirskala"
const GitHubTokenEnv = "NOIRSKALA_UPDATE_GITHUB_TOKEN"
```

```go
// selfupdate/stage.go extractBinary
want := "noirskala"
if runtime.GOOS == "windows" { want = "noirskala.exe" }
// comment: 从发布包里取出 noirskala 可执行文件；包内结构是 noirskala-<版本>-<os>-<arch>/noirskala
```

Update `selfupdate/selfupdate_test.go` expected paths (`artex` → `noirskala`) and `stage` tests accordingly. Update `build.sh` mechanically:
```bash
sed -i \
  -e 's/\bARTEX_/NOIRSKALA_/g' \
  -e 's/\bartex\b/noirskala/g' \
  -e 's/\bartex-/noirskala-/g' \
  build.sh start.sh start.bat Dockerfile .github/workflows/release.yml .dockerignore .gitignore
```
Then hand-fix in `build.sh`: `binary_name="noirskala"` / `"noirskala.exe"`, output dir `noirskala-${goos}-${goarch}`, `./cmd/noirskala`. In `.github/workflows/release.yml`: smoke test path `dist/noirskala-linux-amd64/noirskala -h`, artifact path `dist/noirskala-linux-${{ matrix.goarch }}/noirskala`, `images: noirskala/noirskala`.

- [ ] **Step 4: Rename `cmd/artex` directory (git mv)**

```bash
git mv cmd/artex cmd/noirskala
# Update Go references if any remain (imports of ./cmd/artex in scripts/docs).
git grep -n 'cmd/artex' || true
```
Expected: no remaining `cmd/artex` references.

- [ ] **Step 5: Run tests and syntax checks**

Run: `go test ./selfupdate && bash -n build.sh start.sh install.sh update.sh reset-password.sh dev.sh`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: point release pipeline and self-update at Noirskala"
```

---

### Task 5: Frontend app identity, login, and persisted keys

**Files:**
- Modify: `web/package.json`, `web/package-lock.json`, `web/src/config/app-config.ts`, `web/src/app/(auth)/login/page.tsx`, `web/src/app/(auth)/setup/page.tsx`, `web/src/app/(main)/_components/sidebar/app-sidebar.tsx`, `web/src/app/(main)/_components/sidebar/change-password-dialog.tsx`, `web/src/hooks/use-current-user.ts`, `web/src/lib/auth.ts`, `web/src/lib/api.ts`, `web/src/lib/chat-send-mode.ts`, `web/src/app/(main)/chat/page.tsx`, `web/src/app/(main)/function/findings/page.tsx`, `web/src/app/(main)/function/tasks/detail/_tabs/findings-tab.tsx`, `web/src/app/(main)/function/tasks/page.tsx`, `web/src/app/(main)/system/logs/page.tsx`, `web/src/app/(main)/system/notify/_components/channel-fields.ts`, `web/src/app/(main)/system/notify/page.tsx`, `web/src/app/(main)/system/settings/_components/update-card.tsx`, `web/src/lib/mock/data.ts`, `web/src/lib/types.ts`, `web/src/proxy.ts`
- Test: TypeScript check + grep of web/src

**Interfaces:**
- Consumes: backend username `NOIRSKALA` from Task 3.
- Produces: login posts `NOIRSKALA`; UI product label `Noirskala`; copyright `© YYYY, Noir.`; storage keys `noirskala_token`, `noirskala.chat.*`, `noirskala_*`; package name `noirskala-web`.

- [ ] **Step 1: Exact identity files**

`web/src/config/app-config.ts`:
```ts
export const APP_CONFIG = {
  name: "Noirskala",
  version: packageJson.version,
  copyright: `© ${currentYear}, Noir.`,
  meta: {
    title: "Noirskala — 自主渗透测试控制台",
    description: "LLM 驱动的自主渗透测试系统控制台",
  },
};
```

`web/src/lib/auth.ts`: `const TOKEN_KEY = "noirskala_token";` and fallback `payload.sub ?? "NOIRSKALA"`.
`web/src/proxy.ts`: `request.cookies.get("noirskala_token")`.
`web/src/lib/api.ts`: both `localStorage.getItem("artex_token")` → `"noirskala_token"`, cookie clear → `noirskala_token`, report title → `# Noirskala 渗透测试报告 — Acme Corp`.
`web/src/hooks/use-current-user.ts`: `FALLBACK = { id: "1", name: "NOIRSKALA", username: "noirskala", ... }`.
`web/src/app/(auth)/login/page.tsx:71`: `api.login("NOIRSKALA", password)`; `<Input id="username" value="NOIRSKALA" readOnly ...>`; all visible copy `ARTEX` → `Noirskala`; disclaimer title `Noirskala 使用须知与免责声明`; license paragraph `本软件（Noirskala）...`.
`web/src/app/(main)/_components/sidebar/change-password-dialog.tsx:69`: `用户名固定为 <b>NOIRSKALA</b>`.
`web/package.json:2` and `web/package-lock.json:2,8`: `"name": "noirskala-web"`.

- [ ] **Step 2: Mechanical sweep for the rest of web/src**

```bash
cd /home/sofyan/Documents/project/hermes-uncensored/Noirskala
git ls-files 'web/src/**' | xargs sed -i \
  -e 's/ARTEX/Noirskala/g' \
  -e 's/artex/noirskala/g'
# Exceptions already hand-written in Step 1; sweep rewrites them harmlessly
# except for "NOIRSKALA" uppercase login strings — restore those explicitly:
sed -i 's/api.login("Noirskala"/api.login("NOIRSKALA"/' 'web/src/app/(auth)/login/page.tsx'
sed -i 's/value="Noirskala"/value="NOIRSKALA"/' 'web/src/app/(auth)/login/page.tsx'
sed -i 's/<b>Noirskala<\/b>/<b>NOIRSKALA<\/b>/' 'web/src/app/(main)/_components/sidebar/change-password-dialog.tsx'
sed -i 's/payload.sub ?? "Noirskala"/payload.sub ?? "NOIRSKALA"/' web/src/lib/auth.ts
sed -i 's/name: "Noirskala", username: "noirskala"/name: "NOIRSKALA", username: "noirskala"/' web/src/hooks/use-current-user.ts
# Copyright special case: sweep wrote "© YYYY, Noirskala." → restore Noir.
sed -i 's/copyright: `© ${currentYear}, Noirskala\.`/copyright: `© ${currentYear}, Noir.`/' web/src/config/app-config.ts
```
Note: `© ${currentYear}` contains a literal `$` inside a single-quoted shell string — safe. Verify after sweep with the exact grep in Step 3.

- [ ] **Step 3: Verify identity strings and no residue**

Run:
```bash
git grep -n -i 'artex' -- 'web/' | head -20   # expect empty
grep -n 'copyright\|name:\|title:' web/src/config/app-config.ts
grep -n 'NOIRSKALA\|noirskala_token' 'web/src/app/(auth)/login/page.tsx' web/src/lib/auth.ts web/src/proxy.ts web/src/lib/api.ts | head -20
```
Expected: no `artex` anywhere under web/ (package-lock included); copyright `© ${currentYear}, Noir.`; name/title `Noirskala`; login/cookies consistent.

- [ ] **Step 4: TypeScript check**

```bash
cd web
if [ ! -d node_modules ]; then npm ci; fi
npx tsc --noEmit
npm run check   # Biome lint/format gate
```
Expected: no type errors, Biome passes. If `npm ci` cannot reach registry, report it and run `npx` with the cached toolchain only if available; otherwise record as blocked and continue (frontend is mechanical string edits).

- [ ] **Step 5: Commit**

```bash
cd ..
git add -A
git commit -m "feat: rebrand frontend to Noirskala with Noir copyright"
```

---

### Task 6: Docs, changelog, screenshots metadata, and residual sweep

**Files:**
- Modify: `README.md`, `CHANGELOG.md`, `docs/漏洞流量证据.md`, `.gitignore`, `.dockerignore`, `LICENSE` (leave AGPL text intact — no brand changes inside), `start.bat`, `docker-compose.bench.yml` (if any residue)
- Test: exact full-repo grep

**Interfaces:**
- Consumes: Tasks 1–5.
- Produces: zero case-insensitive `artex` residues anywhere in tracked files except explicit historical CHANGELOG entries (see below).

- [ ] **Step 1: README rewrite**

```bash
sed -i \
  -e 's/ARTEX/Noirskala/g' \
  -e 's/artex/noirskala/g' \
  README.md CHANGELOG.md docs/漏洞流量证据.md
```
Then hand-edit README:
  - Title `# Noirskala`; intro stays `AI 自主渗透测试系统（Go 后端 + Next.js 前端）`.
  - Demo URL: `https://noirskala.vercel.app/` (operator must deploy there; if no demo exists, delete the demo badge and the "完整交互见在线 Demo" line — do NOT leave a dead link).
  - Clone URL: `https://github.com/SofyanEkaFebriyanto/Noirskala.git`; `cd Noirskala`.
  - `docker compose pull`/`up -d` service name `noirskala`; image reference `noirskala/noirskala`.
  - Add `[Unreleased]` CHANGELOG entry:
```markdown
## [Unreleased]

### 变更
- 全项目品牌由 ARTEX 更名为 Noirskala（版权署名 Noir）；Go module、Release 源、环境变量 `NOIRSKALA_*`、镜像与二进制名称同步变更。升级前需按新 `.env.example` 重建配置；旧 `.env` 中 `ARTEX_*` 不再被识别，旧 pgdata 卷的 Postgres 用户/库名需手动对齐或重建。旧 JWT 失效，需重新登录。
```

- [ ] **Step 2: Full residual scan**

```bash
cd /home/sofyan/Documents/project/hermes-uncensored/Noirskala
git grep -n -i 'artex' | head -60
```
Expected: zero matches. If any remain (e.g. inside CHANGELOG historical entries, license text, screenshots), fix case-by-case:
  - Historical CHANGELOG versions: keep as historical record BUT rename product mentions to `Noirskala` for consistency; module paths inside old entries also rename.
  - `screenshots/*.png` are binary; no textual rename possible. Ignore.
  - `.git/` history is immutable; ignore.

- [ ] **Step 3: Final all-language verification**

```bash
# Build everything, run all Go tests, frontend check already done in Task 5.
go build ./... && go test ./...
# Env/docs sanity:
git grep -n 'NOIRSKALA' -- '.env.example' 'docker-compose.yml' 'selfupdate/github.go' 'server/auth.go' | head -20
git status --short
```
Expected: build/tests pass; key files show `NOIRSKALA_*`/`Noirskala`; no unexpected untracked binary from `go build ./...` (it doesn't write binaries in module mode).

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "docs: finish Noirskala rebrand and verify zero ARTEX residue"
```

---

### Task 7: Post-rename deployment smoke test (manual gate)

**Files:** none (verification only).

**Interfaces:**
- Consumes: all previous tasks.
- Produces: confirmation that a fresh install works end to end.

- [ ] **Step 1: Fresh config smoke**

```bash
cd /home/sofyan/Documents/project/hermes-uncensored/Noirskala
cp .env.example /tmp/noirskala-smoke.env
grep -E 'NOIRSKALA_|POSTGRES_USER|POSTGRES_DB' /tmp/noirskala-smoke.env
# Expected: NOIRSKALA_TAG, NOIRSKALA_UPDATE_GITHUB_TOKEN, NOIRSKALA_LLM_*;
# POSTGRES_USER=noirskala, POSTGRES_DB=noirskala.
```

- [ ] **Step 2: Docker compose config validation (no daemon required)**

Run: `POSTGRES_PASSWORD=smoke docker compose config >/tmp/noirskala-compose.yaml && grep -E 'image:|container_name|noirskala' /tmp/noirskala-compose.yaml | head -20`
Expected: image `noirskala/noirskala:latest`, DSN uses `noirskala` user/db, no `artex`.

- [ ] **Step 3: Backend startup smoke with temp Postgres (optional, if Docker available)**

Run:
```bash
POSTGRES_PASSWORD=smoke docker compose up -d postgres
NOIRSKALA_PG_DSN='postgres://noirskala:smoke@127.0.0.1:5432/noirskala?sslmode=disable' \
  go run ./cmd/noirskala -addr :8787 -proxy :8788 &
sleep 3
curl -s localhost:8787/api/health   # adjust path to actual health endpoint in server/server.go
kill %1
docker compose down -v
```
Expected: service identity `noirskala`; login with username `ARTEX` → 401, `NOIRSKALA` → 403 (password unset) then set password via `/api/auth/setup` and login succeeds. If Docker unavailable, note skipped — Go tests + compose config still validate the rename.

- [ ] **Step 4: Final commit if any fixes were needed**

```bash
git status --short
# If clean, nothing to commit. Otherwise:
git add -A && git commit -m "fix: address rebrand smoke test findings"
```

---

## Self-Review Notes

- **Spec coverage:** module path ✓ (T1), hard env rename ✓ (T2), UI split ✓ (T5), release repo ✓ (T4), login username ✓ (T3/T5), docs ✓ (T6), smoke ✓ (T7).
- **Count arithmetic:** no predicted test counts asserted; gates use "PASS/FAIL" on named tests.
- **Type consistency:** `Repo`, `GitHubTokenEnv`, `latestURL` (T4 test) exist in `selfupdate/github.go`; `PostgresDSN()` (T2 test) exists in `config/config.go`; login username `NOIRSKALA` consistent across T3/T5.
- **Risk flagged:** GitHub repo `SofyanEkaFebriyanto/Noirskala` must be created before in-app updates work; Docker Hub namespace `noirskala/noirskala` must be created before release workflow image push works. These are external to the repo and listed in the operator handoff, not code tasks.
- **Risk flagged:** existing deployments lose login (JWT subject change) and DB env names; Task 6's CHANGELOG entry documents migration. No compatibility fallback by explicit operator decision.
