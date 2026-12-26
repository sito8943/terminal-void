# ARCHITECTURE_RULES

Adapted from `sito-app/apps/ARCHITECTURE_RULES.md` for this monorepo.
All coding agents **must read this file before making any code change**.
Exceptions must be documented in the commit/PR notes.

Two layers, two rule sets:

- `packages/engine` — pure domain logic (sections 1–3).
- `games/*` — one package per game: its content as plain data, and its look (sections 2–3).
- `packages/look` — types only: what a game's look must provide to the app (section 3).
- `packages/checker` — pure functions that explain the mistakes in a game's data and look (sections 1–3).
- `packages/project` — a game's folder as the studio sees it: reads it, checks it, changes it (sections 1–3, minus RNG: no game
  rules). No Node and no DOM (`types: []`): it works on any `GameFolder` (Node's in `apps/web/tooling/folder.ts`, Tauri's later, one in
  memory for tests), so the desktop studio can run it in its window.
- `packages/kit`, `packages/create`, `apps/web/tooling` — Node tools for games in their own projects (I/O shell). No game
  rules and no game content. TypeScript like the rest: Node starts a small `.mjs` file (`bin/`, `apps/web/play.mjs`,
  `check-game.mjs`, `scripts/run.mjs`), which loads the `.ts` through Vite (`apps/web/run.mjs`, also from `node_modules`). Only
  `packages/create`, installed on its own with no Vite, is compiled into `dist/` before packing. The studio only reads, listens on localhost only, names no content table it doesn't need to (unknown ones show too), and is in
  English only.
- `apps/web` (and later `apps/server`) — UI / I/O shell (sections 4–9).
- `apps/studio` — the desktop studio (Tauri): an I/O shell around the kit's page. Rust only touches files; what a game is stays in
  `packages/project`. Its own files import each other with `./`: `@/` is the kit page's `src`, so the page's files resolve.

---

## 1) Engine purity (non-negotiable)

- No DOM, no `console`, no `Math.random`, no timers, no `fetch`, no `Date`.
- Single entry: `step(game, state, action, rng) → { state, messages }`. State is immutable, plain JSON data.
- The engine holds no game content. A game is a plain-data object (`GameData`); functions that need it take it as their first
  parameter. No global or hidden "current game". `createEngine(game)` returns the public functions with the game already given.
- RNG is always injected. Every feature ships with vitest tests using a fixed RNG.
- **Exception to "manager classes"**: the engine uses pure functions, not classes. Domain operations are
  functions that take data and return new data. Classes with internal state would break replay and
  server authority.

## 2) Models and domain design

- Typed models for every domain entity, each in its domain's `types.ts`. `packages/engine/src/types.ts` only re-exports the shared
  ones: never declare a type there. Properties that two models share, with the same meaning, go in a base interface
  (`Defenses`, `AttackSource`, `Scores`, `Learnable`, `BattleState`) they extend. No ad-hoc object shapes in UI code — import engine types.
- Game balance/content lives in the game's package (`games/terminal-void/src`, constants only), never in the engine.
- No rule may look for a content id. What content does is data, built from the blocks in `games/README.md`; add a block when
  none fits. Only the save migrations (`save/`) name content.
- Ids are plain `string` in the engine; the game package derives the literal types (`SpellKey`…). Read a table row with
  `lookup(game, table, id)` (throws for an unknown id); check data from outside with `entryOf` first.
- Validate all external data (localStorage, imported saves, server messages) before use.
  Saves go through `deserialize`; it returns `null` on invalid input.

## 3) Engine file structure

One folder per domain once it grows past a single small file:

```txt
packages/engine/src/
  types.ts           # re-exports the shared models of every domain, declares none
  game-data/         # GameData type, lookup, bindGame
  engine.ts          # createEngine
  rng.ts             # shared utils
  battle/            # one folder per domain
    battle.ts        # logic
    constants.ts     # constants only
    types.ts         # types only
    utils.ts         # helpers only
    battle.test.ts
    index.ts         # public exports
  step.ts            # action router → domain functions
  index.ts           # package public API
```

- Do not declare reusable types/constants/helpers inside logic files; move them to siblings.
- Public API only through `index.ts`. The web imports `@terminal-void/engine`, `@terminal-void/look`, `#game` and
  `#game/look`, never deep paths. Only `apps/web/src/shared/lib/game` imports the two last ones (tests may read a game's files).
  `#game` is Terminal Void unless `GAME=<folder>` or `GAME_DIR=<path>` chose another one (`apps/web/game-choice`).
- A game holds no code: JSON files and pictures. `apps/web/game-choice` reads them, `packages/loader` turns them into `GameData` and
  `GameLook`, and `packages/checker` explains their mistakes (TypeScript can't: ids are plain text).

```txt
games/terminal-void/
  data/              # one file per table, game.json (start, shop, titles…) and rules.json (the numbers of the rules)
  texts/<code>.json  # content, story and words of each language
  look.json          # name, colors, font, icons, credits, how the menus look (see games/README.md)
  pictures/          # areas/, enemies/, races/: named like the id of what they show
  public/            # font and icons
packages/loader/src/   # those files → GameData and GameLook
packages/look/src/     # types of a game's look
```

- `@terminal-void/game` (the rules' data) never imports `look/`: the engine's tests load it in plain Node.
- The engine's tests run on Terminal Void's real content, which `@terminal-void/loader` turns into `GameData`. So the
  engine has `@terminal-void/loader` and `@terminal-void/game` as devDependencies, and the loader depends on the engine:
  a cycle in tests only (pnpm warns on install). It is on purpose: packing leaves tests out, and a game never installs
  devDependencies. Don't "fix" it by reaching into the loader's files with `../`.

---

## 4) State management and data flow (web)

- Game state lives in a `GameProvider` (Context + Provider) with a typed hook (`useGame`).
- No prop-drilling of shared state. Strictly local UI state (input text, focus) may stay in the component.
- Business logic stays in the engine. Orchestration (calling `step`, RNG, saving) stays in providers/managers,
  never in leaf components.

## 5) Managers (web)

- Side effects are wrapped in manager classes under `src/shared/lib/managers/` (e.g. `SaveManager` for
  localStorage, later `SoundManager`, `NetworkManager`).
- Managers are instantiated and exposed through providers. No global singletons imported by components.
- Managers never contain game rules — they call the engine.

## 6) Styling (Tailwind + global theme)

- Tailwind CSS for component styling (`className` utilities).
- Theme tokens (colors per message tone, font, spacing) as CSS variables in `src/styles/global.css`, with neutral values.
  The game's colors and font are written into the page by `apps/web/pwa`.
- No game name, story words, colors or pictures in `apps/web`: they come from the game's look.
- Global CSS stays minimal and token-oriented.

## 7) Web folder structure

```txt
apps/web/src/
  app/                  # App, main, TerminalLayout, GameProvider, hooks and CommandPrompt only the layout uses, tests across features
  features/<feature>/   # one per part of the game: views/ (screen builders), components/, hooks/, lib/, index.ts (public API)
  shared/               # used by 3+ features (or by shared itself): components, hooks, providers, lib, views (the view model)
  assets/               # images every game shares (none yet: a game's pictures are in its package)
  lang/                 # i18n resources
  styles/               # global.css
  cli/                  # terminal version (no React); tooling/play.ts does its file and console I/O
```

Features today:

- `hero`: name, race, gender, class, heroes, character, skills and spells screens.
- `battle`: battle and encounter screens, `EnemyScene`.
- `explore`: map (`mapTree` turns the rooms into ways), camp and game menu screens, `MapPanel`, `AreaBackground`.
- `shop`: shop, bought and inventory screens.
- `settings`: settings, text speed, auto-save and dice details screens.
- `log`: log, help and credits screens, `HistoryLog`.
- `update`: `UpdateDialog`, `useAppUpdate`, `lib/pwa` (turns on offline play; the service worker itself is in `apps/web/pwa`).
- `session`: the hub. `buildView` (screen id → the view of the feature that owns it), `session.ts` (typed text or tapped option → next
  state, shared by the web and the terminal version), the title screen, and the tests that put several features together.

`shared/` holds `components` (`OptionList`, `OptionIcon`, `RichText`, `ScreenPanel`), `hooks` (`useOptionCursor`, `useTypewriter`),
`providers` (`Settings`, `Locale`, `Sound`: shared hooks read them), `views` (`ScreenView`, `Option`, `matchCommand`… no screen of
its own), and `lib`: `game` (the one place that says which game this app plays, and its storage keys), `engine` (the engine bound to
that game), `managers`, `session` (types and helpers, no `buildView`), `settings`, `tips`, `effects`, `icons`, `utils`, `screens.ts` (see 9),
`tones.ts`, `narrative.ts`.

Rules:

- A feature imports another one only through its `index.ts` (`@/features/shop`), never its inner files. No feature imports `app/`.
- `shared/` never imports `features/` or `app/`. Something goes to `shared/` when three parts need it (or `shared/` itself does), not before.
- A file used by two features stays in the one that owns it; the other one imports it through the `index.ts`.
- `app/` and `cli/` may import features and shared. Tests that join several features live in `features/session` or `app/tests`.
- Imports are `@/…` (the alias is `src`), never `../`; `pnpm check-imports` checks it.
- The studio page (`packages/kit/page/src`) has the same layout and rules. Features: `map` (`MapView`, `useMap`), `things` (`ThingsView`, `useThings`,
  `DiceField`, `lib/dice`), `screens` (`SCREENS`: each screen of the game, its texts, options and where it goes; `ScreensView`, `ScreenPanel`, `ScreenSearch`, `OptionRow`, `OptionSample`, `WholeGame`, `useMenus`), `texts` (`TextsView`), `menus` (`MenusView`), `dice` (`DiceView`: the dice of `rules.json`), `checker`, `data` (`DataView`, `Table`). `app/` has
  `App`, `main`, `Sidebar`, `TopBar`, `LangPicker`, `StudioProvider`, `usePlace`. `shared/` has `components/core` (no words, nothing about games), the
  data layer in `lib` (`data`, `project`, `things`, `texts`, `menus`, `map`… the project model reads them), `useStudio`, `useChange`, `useTextField`.


## 8) Component / hook file structure

```txt
FeatureName/
  FeatureName.tsx|ts   # one component or one hook per file
  constants.ts         # constants only
  utils.ts             # helpers only
  types.ts             # types only
  index.ts             # public exports
```

- One hook per file (`useSomething.ts`), one component per file (`Something.tsx`).
- No helpers/constants/types declared inside component or hook files.
- Preserve public imports by re-exporting from `index.ts`.

## 9) Screens (replaces "routing conventions")

- There is no URL router: screens are a UI state machine. Screen ids are centralized in one
  `as const` object (`src/shared/lib/screens.ts`); never hardcode screen strings in views.
- Every option resolves to one typed effect, so a tapped button, a typed number and a typed command
  run the exact same code path.
- If a router is added later (e.g. PWA deep links), centralize routes the same way.

## 10) i18n

- The engine holds **no user-facing text**. Content has ids (`{ id: "war_hammer" }`), messages are
  `{ key, params, tone }` with names as `Ref`s (`{ ref: "enemy", id: "orc" }`); the player's name is a plain string.
- Every message key and its params are declared in `packages/engine/src/messages/types.ts`.
- Texts every game shares live in `apps/web/src/lang/<code>/` (`ui.ts`, `messages.ts`, `dice.ts`). Texts of one game
  (content, story messages, words that name its world) live in `games/<game>/texts/<code>.json`. `lang/join.ts` joins them.
  For the shared ones, types make TS fail if a language misses a key; for a game's, `check-game` says it — add the key to every locale in the same change.
- History and log are stored as data (keys/params), never as rendered text, so they re-translate on language change.
- Dice details: messages carry every roll and its thresholds; the web decides what to show via
  `settings.dice` (per category). A message that is only a roll renders "" when hidden and is skipped.
- Current languages: `en`, `es`; a game offers the ones it has texts for. Active language comes from `LocaleProvider`:
  the one chosen in the settings, or the browser's, or the game's `defaultLang`.

## 11) Implementation discipline

- Clear boundaries: UI → provider/manager → engine.
- Small, composable modules over monolithic files. Typed, explicit APIs.
- Imports: in `apps/web/src` and `packages/kit/page/src`, anything outside the file's own folder is imported from `@/` (that
  `src`), never with `../`. Other packages are imported by name. `pnpm check-imports` checks it (`--fix` rewrites them).
  **Exception:** the packages compiled for Node (`engine`, `checker`, `loader`, `create`) and the Node tools (`kit/src`,
  `apps/web/tooling`) keep `./` and `../`: `scripts/build-dist.ts` resolves no alias.
