# Terminal Void

TS port + continuation of the Python midterm RPG
(`~/Documents/HSCode/HS Ecole/Introduction to Python 2/midterm`). Read it for mechanics/balance before porting.

## Stack

- pnpm 10.12 workspaces, Node ^22.13, TypeScript strict, Vite + React 19, Tailwind v4, vitest 4.

## Commands

- `pnpm install` · `pnpm dev` (web, :5173) · `pnpm build` · `pnpm typecheck`
- Desktop studio: `pnpm studio:dev` · `pnpm studio:build` (Rust). Release: only when the user asks, by hand: run `studio-macos.yml` on a tag `studio-vX.Y.Z` → draft release with both macOS .dmgs (README). Pushing never releases
- Play it yourself: `pnpm --silent play --file /tmp/x.json --new --seed 1 new human female mage Ada`, then `pnpm --silent play --file /tmp/x.json walk fight` (README, "Play in the terminal")
- Lint: `pnpm lint` (oxlint, `.oxlintrc.json`, `--max-warnings 0`: `no-empty`, `no-explicit-any`, no `console` in `packages/engine`). Never silence it with disable comments: fix the cause. `unicorn/no-thenable` is off because effects have a `then` field.
- Imports: `pnpm check-imports` (no `../` in `apps/web/src` and `packages/kit/page/src`: use `@/`; `--fix` rewrites them). Run it with typecheck before every commit.
- All tests: `pnpm test 2>&1 | tail -40`
- Engine only: `pnpm --filter @terminal-void/engine exec vitest run --reporter=dot`
- Single file/test: `pnpm --filter @terminal-void/engine exec vitest run path/to.test.ts -t "name"` (same for `@terminal-void/web`)
- Before writing a helper, search `apps/web/src/shared`, the feature's own folder, the engine's `index.ts` and the `@sito/*` / `sito-sound-provider` libs, and extend what exists.
- Prettier config in `.prettierrc` (semi, double quotes, trailing commas "all"); not a devDependency, do not install.

## Structure

- `packages/engine`: pure game logic, one folder per domain (`character`, `game`, `explore`, `battle`, `inventory`, `shop`, `save`, `step`, `dice`…); public API via `index.ts` only. It holds no content: a game is plain data (`GameData`) it receives, as the first parameter or through `createEngine(game)`.
- `packages/checker` (`@terminal-void/checker`): explains mistakes in a game's data (`pnpm check-game`). Its `rules/` has every field of skills, spells and effects, once: the checker, the JSON schema and `games/EFFECTS.md` come from it (after a change: `pnpm --silent game-rules > games/EFFECTS.md`).
- `packages/project` (`@terminal-void/project`): reads, checks and edits a game's folder for the studio and `check-game`, with no Node (any `GameFolder`). Plan for the desktop studio: `plans/studio-desktop.md`.
- `packages/kit` (`@terminal-void/kit`): the `terminal-void` command (dev, play, check, studio, build) for a game in its own
  project, and the studio (edits `texts/`, the areas, scenarios, rooms, enemies, enemy skills, items and classes of `data/`, the dice of `rules.json`, part of `game.json` and of `look.json`; `studio.json` keeps where the maker put each room: `src/studio/edits.ts` says what, `json.ts` changes one value in place). Its page is
  `packages/kit/page` (React + `@sito/ui`; same `src/{app,features,shared}` layout as the web (features: map, screens, things, checker, data); its own fields are in `shared/components/core`, with no words and nothing about games, so other apps can share them later; `@sito/ui` takes no form inputs), built into `dist/page`; in this repo the `studio` command builds it each time. `packages/create`: writes that project from `games/terminal-void`, the starter. `pnpm pack-kit <folder>` packs
  everything such a project installs. The app's tools are in `apps/web/tooling`; `GAME_DIR=<path>` points them at a folder.
- `games/drowned-bell`: a second, tiny game (`GAME=drowned-bell pnpm dev|build|play`); how to make one: `games/GUIDE.md`.
- `games/terminal-void`: the content, as JSON: `data/` (one file per table, `rules.json`, `game.json`), `texts/<lang>.json`, `look.json`,
  `pictures/<kind>/<id>.webp`, `public/`. No code in a game. `NOTES.md`: why its numbers are what they are.
- `packages/loader` (`@terminal-void/loader`): makes the `GameData` and the `GameLook` from those files (dice, blanks of the texts).
  `apps/web/game-choice` reads them and gives the app `#game` and `#game/look`.
- `packages/look` (`@terminal-void/look`): types of a game's look.
- `apps/web`: Vite/React UI. `src/{app,features,shared}`: `app/` (App, layout, `GameProvider`+`useGame`), one folder per part of the game in `features/` (hero, battle, explore, shop, settings, history, update, session; each with its view builders in `views/` and an `index.ts`), `shared/` (components, hooks, providers, `lib` with `SaveManager`, the game in `shared/lib/game`), strings in `lang/` (en, es), neutral tokens in `styles/global.css`.
- `apps/studio` (`@terminal-void/studio`): the desktop studio, Tauri 2 + Vite: the kit's page (`mountStudio`) on a folder opened from a dialog, files through `tauri-plugin-sito-workspace`. `pnpm studio:dev` (needs Rust).
- `apps/server`: online server (reuses engine, authoritative). Build last.
- `ARCHITECTURE_RULES.md` (root) is the full rulebook.

## Hard rules (non-negotiable)

- Read `ARCHITECTURE_RULES.md` before any code change (adapted from `../../apps/ARCHITECTURE_RULES.md`); document exceptions in commit/PR notes.
- `packages/engine` is pure: no DOM, no `console`, no `Math.random`, no timers, no fetch, no `Date`.
- Single entry: `step(game, state, action, rng) → { state, messages }` (`createEngine(game).step` without `game`). Immutable state. RNG injected (seedable → testable, replayable, server-authoritative later).
- UI (`apps/web`) only renders state/messages and sends actions. Same action from typed command or tapped button (options = buttons = typed commands).
- Online server (`apps/server`) reuses the engine and is the authority. Build last.
- Every engine feature ships with vitest tests (fixed RNG).
- Engine emits message keys + content ids, no text; web translates (`lang/en`, `lang/es`, plus the game's `texts/`). Web imports packages by name, never deep paths, and only `src/shared/lib/game` imports the game (`#game`: Terminal Void unless `GAME=` chose another); bound engine functions come from `src/shared/lib/engine`.
- Validate external data (localStorage, imported saves) via `deserialize` (returns `null` on invalid).
- New UI motion respects prefers-reduced-motion.

## Plans

- `plans/<name>.md`: open work. When one is finished and checked, set its Status to done and `git mv` it to `plans/done/`.

## On-demand docs

- `ARCHITECTURE_RULES.md`: before any code change (sections 4-11 cover web state, styling, folders, screens, i18n).
- `ROADMAP.md`: roadmap steps (0-10) and per-step status/design details; read when planning or touching a feature's mechanics (dice, camp, rest, settings, typewriter).
- `README.md`: setup only.
