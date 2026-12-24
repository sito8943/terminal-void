# Code health plan — Terminal Void

Date: 2026-12-21

Status: **planned**

Summary: Small, clean pnpm monorepo: no TODOs, no flag-param functions, no duplication (jscpd: 0 clones), and storage failures are surfaced for saves. The gaps are tooling: no lint, no CI, no `no-empty` guard, and the root README/CLAUDE.md say `pnpm test` is "engine tests" while it runs all packages. Scope: grep + key files; `apps/server` is a placeholder (README only).

## Top gaps

1. No ESLint/oxlint at all (no config, no `lint` script in root or `apps/web`/`packages/engine`), so `no-empty`, floating promises and TODO rules cannot be enforced (`package.json:8-12`).
2. No CI (`.github/` missing): nothing installs, typechecks, tests and builds on a fresh machine. Roadmap step 10 (Android) and step 9 (online) will need it.
3. Silent catches around storage/parse: `SaveManager.ts:19` (`load` returns `null` → a corrupt save looks like "no save", player silently starts a new game and the next autosave overwrites it), `SettingsManager.ts:18,26` (settings write failure ignored, commented), `lib/settings/utils.ts:9`, `engine/src/save/save.ts:22`. `save()` failure is surfaced (`GameProvider.tsx:38`), so this is Partial.
4. Setup docs thin: `README.md` has commands but no Node/pnpm versions (they are in `package.json:6-7` and `.nvmrc`), no `.env.example` (none needed today; `.gitignore` already allows it).
5. `ROADMAP.md` step 7 mentions `sito-sound-provider` for UI sound: not used yet (no `Audio`/`AudioContext` in `apps`/`packages`). Fine; reuse it when sound lands instead of hand-rolling.

## Checklist

| #   | Check                      | Status       | Evidence                                                                                                                                              | Fix                                                                                   |
| --- | -------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 1   | TODO/FIXME without ticket  | OK           | 0 matches in `apps`, `packages` (rg, excluding node_modules/dist)                                                                                     | Add the lint rule (check 5) so it stays 0                                             |
| 2   | Wrong abstraction (flags)  | OK           | No function with 2+ boolean params; no `true, false` call sites in `apps`/`packages`                                                                  | None                                                                                  |
| 3   | Duplicated helpers         | OK           | jscpd `--min-lines 10` on `apps` and `packages`: 0 clones. `localStorage` access is centralised in `SaveManager`/`SettingsManager`/`safeLocalStorage` | Re-check when `apps/server` lands (engine is shared on purpose)                       |
| 4   | Silent fake success        | Partial      | `SaveManager.ts:19` load → `null` on error; `SettingsManager.ts:18,26`; `settings/utils.ts:9`; `save.ts:22`. No mock/fake data in non-test code      | Distinguish "no save" from "corrupt save" and tell the player; `console.warn` on fail |
| 5   | Lint guard                 | Missing      | No eslint/oxlint config or dependency; `.prettierrc` only (and CLAUDE.md says Prettier is not a devDependency)                                        | Add ESLint (or oxlint) with `no-empty`, `--max-warnings 0`; ask before installing     |
| 6   | One-command setup          | Partial      | `packageManager: pnpm@10.12.1`, `engines.node ^22.13.0`, `pnpm-lock.yaml`, `.nvmrc` present. README lacks versions; no `.env.example` (no env vars)   | Add "Requirements" to README; state "no env vars" explicitly                          |
| 7   | CI                         | Missing      | No `.github/`                                                                                                                                         | Workflow: pnpm install --frozen-lockfile, lint, typecheck, test, build                |
| 8   | Agent docs                 | OK / Partial | `CLAUDE.md` 41 lines: commands, structure, hard rules, on-demand docs. No explicit "search before writing a helper"; README says `pnpm test` = engine | Add one "reuse" line (engine helpers, `lib/utils`, `sito-sound-provider`); fix README |

## Steps

1. **PR1 (S)** Docs: README Requirements (Node ^22.13, pnpm 10.12, no env vars); correct `pnpm test` description; add "search `lib/utils`, engine `index.ts` and sibling libs before writing a helper" to `CLAUDE.md`. Files: `README.md`, `CLAUDE.md`.
2. **PR2 (M)** Lint: add ESLint/oxlint (`no-empty`, `no-console` outside web dev code, `--max-warnings 0`) and a root `lint` script. Needs installing deps: ask first. Files: `package.json`, new lint config.
3. **PR3 (M)** CI: `.github/workflows/ci.yml` (checkout, pnpm/action-setup with the pinned version, setup-node with `.nvmrc` + cache, install frozen, lint, typecheck, test, build). Use current action majors (checkout v7, setup-node v6, pnpm/action-setup v6 as in cast-nd-free). Files: `.github/workflows/ci.yml`.
4. **PR4 (S)** Storage errors: make `SaveManager.load` return a result (`ok | empty | corrupt`), show a message on corrupt and keep the bad blob (do not overwrite on next autosave); `console.warn` in the Settings catches. Add vitest tests. Files: `SaveManager.ts`, `utils.ts`, `GameProvider.tsx`, `lang/*`.

## Imports (2026-12-24)

Done: `@/` alias in `apps/web/src` and `packages/kit/page/src` (Vite, loader server of `pnpm play`, tsconfig, kit vitest);
`pnpm check-imports` keeps it. Left: three test files still reach into other packages with `../../`
(`engine/src/test/terminalVoid.ts`, `apps/web/pwa/utils.test.ts`, `kit/src/imports.test.mjs`): they need the game data
and `gameFrom` by package name, not an alias.

## TypeScript tools (2026-12-24)

Done: every Node tool is TypeScript (`plans/done/typescript-tooling.md`). Left `.mjs`: only the start files.

## Not verified

Engine internals beyond grep (no `console`/`Date` rule compliance), `apps/server`, runtime behaviour of corrupt-save flow, unit test pass state (no builds run).
