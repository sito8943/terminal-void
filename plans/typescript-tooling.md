# TypeScript for the Node tools

Date: 2026-12-24

Status: **done** (2026-12-24)

Summary: ~1,300 lines of plain `.mjs` had no type checks: `packages/kit/src` (CLI + studio server), `packages/create`,
`apps/web/tooling`, `apps/web/game-choice`, `apps/web/pwa/build.mjs`, `scripts/`. They were `.mjs` because a maker's
project runs them from `node_modules`, where Node won't strip types. The user chose real TypeScript ("to prevent
mistakes"), run through Vite.

## Approach (user's idea: run it with Vite)

- Source in `.ts`. Node starts a 3–8 line `.mjs` file, which loads the `.ts` through `apps/web/run.mjs`: one Vite loader
  (middleware mode, no port, no watching) kept open for the run, with `ssr.noExternal` for our packages so it also works
  from `node_modules`. Not `runnerImport`: it closes after the first file, and the kit imports more later. `scripts/`
  (one-shot, only in the repo) use `runnerImport` through `scripts/run.mjs`. No `dist/` for the tools, no Node change.
- `packages/create` is installed alone with npm, with no Vite: prepack compiles it into `dist/` (`build-dist`).
- Vite transforms files inside `node_modules` too, and every game project already installs Vite through
  `@terminal-void/web`, so installed projects run the same `.ts`.
- `tsc` checks them in `pnpm typecheck`; vitest already reads `.ts`.
- Costs: ~0.5 s more at start of each command; stack traces point at transformed code. `runnerImport` is marked
  experimental in Vite 7: repeat the pack-kit install outside the repo for every step.

## Order (one PR each)

1. **Done** `scripts/`: `scripts/run.mjs` runs `scripts/<name>.ts`; `tsc -p scripts` in `pnpm typecheck`; root has
   `vite`, `typescript`, `@types/node` as dev dependencies so the scripts find them. TypeScript at once found a
   `string | Buffer` gap in `build-dist`.
2. **Done** `packages/create`.
3. **Done** `apps/web/game-choice`, `pwa/build`, `tooling` (used by `pnpm play`, `check-game`, studio, and the Vite configs).
4. **Done** `packages/kit/src` (studio server + CLI); the `bin/*.mjs` become the start files.
5. **Done** Remove the `.mjs` exception from ARCHITECTURE_RULES; update CLAUDE.md.
6. **Done** `apps/web/pwa/sw.ts` (the service worker: WebWorker types, turned into a plain script by `pwa/build.ts`, the
   activate message shared with the page through `src/lib/pwa/messages.ts`) and `packages/kit/vitest.config.ts`.

Left as JavaScript, on purpose: the 6 start files Node runs first (`packages/kit/bin/terminal-void.mjs`,
`packages/create/bin/create.mjs`, `apps/web/{play,check-game,run}.mjs`, `scripts/run.mjs`). Not tried yet: offline play
in a real browser after the `sw.ts` change.

Each: `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm play`, `pnpm check-game`, `pnpm check-imports`, and a pack-kit
install outside the repo with `check`, `play`, `build`, `dev`, `studio` there.
