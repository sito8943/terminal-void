# TypeScript for the Node tools

Date: 2026-12-24

Status: **planned** (user chose real TypeScript over JSDoc + `checkJs`, "to prevent mistakes"; after `feat/enemy-skills`)

Summary: ~1,300 lines of plain `.mjs` have no type checks: `packages/kit/src` (CLI + studio server), `packages/create`,
`apps/web/tooling`, `apps/web/game-choice`, `apps/web/pwa/build.mjs`, `scripts/`. They are `.mjs` only because a maker's
project runs them from `node_modules`, where Node won't strip types. Fix: write them in `.ts`, compile to `dist/` before
packing (as engine/loader/checker already do with `scripts/build-dist.mjs`).

## Approach

- Source in `.ts`, imports with `.ts` extensions; tsconfig `allowImportingTsExtensions` + `rewriteRelativeImportExtensions`
  (TS ≥ 5.7, repo has 5.9) so `tsc` writes `.js` paths itself. Only erasable syntax (`erasableSyntaxOnly`: no enums,
  no namespaces, no parameter properties) so Node can also run the source directly.
- In this repo: run the source. Node ^22.13 needs `--experimental-strip-types` (default only from 22.18). Option: raise
  `engines.node` to `^22.18` and drop the flag. **User decides.**
- Packed: `prepack` compiles `src/` to `dist/`; `bin/*.mjs` (5-line entry files) import `dist/` when it exists, else `src/`.
  A maker's project needs no TypeScript.
- Vite configs import `game-choice` / `pwa`: Vite's config loader already reads `.ts`.
- Tests stay vitest (it reads `.ts`).

## Order (one PR each, smallest blast radius first)

1. `scripts/` (repo only, never packed): proves the tsconfig and the run command.
2. `packages/create`.
3. `apps/web/game-choice`, `pwa/build`, `tooling` (used by `pnpm play`, `check-game`, studio, and Vite configs).
4. `packages/kit/src` (studio server + CLI).
5. Update ARCHITECTURE_RULES (remove the `.mjs` exception), CLAUDE.md, check-imports `SOURCE` list.

Each: `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm play`, `pnpm check-game`, `studio`, and `pnpm pack-kit` into a
folder outside the repo + `dev`/`play`/`studio` there.

## Open

- `engines.node` ^22.18 vs `--experimental-strip-types` flag in scripts.
