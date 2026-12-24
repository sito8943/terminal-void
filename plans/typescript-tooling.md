# TypeScript for the Node tools

Date: 2026-12-24

Status: **in progress**: step 1 (`scripts/`) done; the rest waits for the user's go and a gap between the feature session's branches

Summary: ~1,300 lines of plain `.mjs` had no type checks: `packages/kit/src` (CLI + studio server), `packages/create`,
`apps/web/tooling`, `apps/web/game-choice`, `apps/web/pwa/build.mjs`, `scripts/`. They were `.mjs` because a maker's
project runs them from `node_modules`, where Node won't strip types. The user chose real TypeScript ("to prevent
mistakes"), run through Vite.

## Approach (user's idea: run it with Vite)

- Source in `.ts`. Node starts a 3–8 line `.mjs` file, which loads the `.ts` with Vite's `runnerImport` (Vite 7; also
  what loads `vite.config.ts`). No `dist/` for the tools, no Node version change, no `--experimental-strip-types`.
- Vite transforms files inside `node_modules` too, and every game project already installs Vite through
  `@terminal-void/web`, so installed projects run the same `.ts`.
- `tsc` checks them in `pnpm typecheck`; vitest already reads `.ts`.
- Costs: ~0.5 s more at start of each command; stack traces point at transformed code. `runnerImport` is marked
  experimental in Vite 7: repeat the pack-kit install outside the repo for every step.

## Order (one PR each)

1. **Done** `scripts/`: `scripts/run.mjs` runs `scripts/<name>.ts`; `tsc -p scripts` in `pnpm typecheck`; root has
   `vite`, `typescript`, `@types/node` as dev dependencies so the scripts find them. TypeScript at once found a
   `string | Buffer` gap in `build-dist`.
2. `packages/create`.
3. `apps/web/game-choice`, `pwa/build`, `tooling` (used by `pnpm play`, `check-game`, studio, and the Vite configs).
4. `packages/kit/src` (studio server + CLI); the `bin/*.mjs` become the start files.
5. Remove the `.mjs` exception from ARCHITECTURE_RULES; update CLAUDE.md.

Each: `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm play`, `pnpm check-game`, `pnpm check-imports`, and a pack-kit
install outside the repo with `check`, `play`, `build`, `dev`, `studio` there.
