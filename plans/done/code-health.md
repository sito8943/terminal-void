# Code health plan — Terminal Void

Date: 2026-12-21

Status: **done** (2026-12-24)

Summary (as written 2026-12-21; every gap below is now closed, see the status columns): Small, clean pnpm monorepo: no TODOs, no flag-param functions, no duplication (jscpd: 0 clones), and storage failures are surfaced for saves. The gaps are tooling: no lint, no CI, no `no-empty` guard, and the root README/CLAUDE.md say `pnpm test` is "engine tests" while it runs all packages. Scope: grep + key files; `apps/server` is a placeholder (README only).

## Top gaps (all closed)

1. No lint: closed by PR2 (oxlint, commit 2afd2e5).
2. No CI: closed by PR3 (46fb6d8).
3. Silent catches around storage/parse: the corrupt save by PR4 (6fbf9fd, 2026-12-22); the rest by step 5 below (2080f74).
4. Setup docs thin: closed by PR1 (b792209); no env vars are needed.
5. `sito-sound-provider`: now in `apps/web`; the "search before writing a helper" rule in `CLAUDE.md` names it.

## Checklist

| #   | Check                     | Status | Evidence / fix                                                                                                                                      |
| --- | ------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | TODO/FIXME without ticket | OK     | 0 matches; `no-warning-comments` in `.oxlintrc.json` keeps it (2afd2e5)                                                                             |
| 2   | Wrong abstraction (flags) | OK     | No function with 2+ boolean params                                                                                                                  |
| 3   | Duplicated helpers        | OK     | jscpd: 0 clones. Re-check when `apps/server` lands                                                                                                  |
| 4   | Silent fake success       | OK     | Corrupt save: `ok \| empty \| corrupt`, backup kept, player told (6fbf9fd). Other fallbacks now warn or name who reports (2080f74)                    |
| 5   | Lint guard                | OK     | oxlint, `pnpm lint`, `--max-warnings 0`, `no-empty`, `no-explicit-any`, no `console` in the engine (2afd2e5)                                        |
| 6   | One-command setup         | OK     | README "Requirements" (b792209); no `.env.example` because there are no env vars                                                                    |
| 7   | CI                        | OK     | `.github/workflows/ci.yml` (46fb6d8); runs once pushed                                                                                              |
| 8   | Agent docs                | OK     | `CLAUDE.md`: reuse rule (b792209), `pnpm lint`; README `pnpm test` = every package                                                                  |
| 9   | Imports across packages   | OK     | No `../../` import in `apps`/`packages`; `pnpm check-imports` fails on it (dd7a4cd)                                                                 |

## Steps

1. **PR1** Docs: README Requirements, reuse line in `CLAUDE.md`: **done**, b792209 (the README `pnpm test` text was already right).
2. **PR2** Lint with oxlint, root `lint` script, findings fixed: **done**, 2afd2e5. Only the `correctness` category: `suspicious` gave ~100 style findings (`no-array-sort`, `consistent-function-scoping`, `no-shadow`) that are not bugs. `unicorn/no-thenable` is off: effects have a `then` field.
3. **PR3** CI: **done**, 46fb6d8.
4. **PR4** Corrupt save: **done**, 6fbf9fd (2026-12-22).
5. **PR5** Catches: **done**, 2080f74. No catch was empty. Warn: settings JSON, blocked localStorage, kept studio language, `studio.json`. Kept with a comment saying who reports: `parsePlay`, engine `deserialize` (SaveManager reports), `sendChange` (the studio shows the error), `decoded`, `placeIn`.
6. **PR6** `../../` in tests: **done**, dd7a4cd. Game JSON through `@terminal-void/game`, `gameFrom` through `@terminal-void/loader` (engine devDependency: a tests-only cycle, pnpm warns), the imports test moved to `scripts/`.

## Imports (2026-12-24)

Done: `@/` alias in `apps/web/src` and `packages/kit/page/src`; `pnpm check-imports` keeps it and also fails on `../../` anywhere (dd7a4cd).

## TypeScript tools (2026-12-24)

Done: every Node tool is TypeScript (`plans/done/typescript-tooling.md`). Left `.mjs`: only the start files.

## Not verified

`apps/server` (placeholder), whether CI passes on GitHub (not pushed yet).
