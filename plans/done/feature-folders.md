# Feature folders — apps/web and the studio page

Date: 2026-12-24

Status: **done** (2026-12-24, branch `refactor/feature-folders`): web features hero, battle, explore, shop, settings, log, update, session; studio page features map, things, texts, menus, checker, data. Rules are in ARCHITECTURE_RULES §7.

Summary: `apps/web/src` and `packages/kit/page/src` are grouped by kind (`views/`, `components/`, `hooks/`, `lib/`), so
one screen's code is spread over four folders. The user's other apps (notes, habbit-tracker, cast-nd-free, sito-chat,
wallet RN) use `src/{app,features,shared}`. Same layout here. The engine already has one folder per domain: unchanged.

## Rules (go into ARCHITECTURE_RULES §7, replacing the current tree)

```txt
src/
  app/                  # App, main, layouts, the providers that wrap everything
  features/<feature>/   # one per part of the game: views (screen builders), components, hooks, providers, utils, constants, types, index.ts
  shared/               # used by 3+ features: components, hooks, lib (engine, game, session, utils…)
  lang/  styles/  cli/  # unchanged
```

- A feature imports another feature only through its `index.ts` (`@/features/shop`), never its inner files.
- `shared/` never imports `features/`. Something moves to `shared/` at its third user, not before (sito-web §4c).
- Imports stay `@/…`; `pnpm check-imports` keeps the `../` rule.

## apps/web/src: where each thing goes

| Feature            | Gets                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `features/hero`    | `nameView`, `raceView`, `genderView`, `classView`, `heroesView`, `characterView`, `skillsView`, `spellsView` (+ tests) |
| `features/battle`  | `battleView`, `encounterView`, `diceDetailsView`, `EnemyScene`, weapon/mage/skill view tests                          |
| `features/explore` | `mapView`, `mapTree/`, `campView`, `menuView`, `MapPanel`, `AreaBackground`                                          |
| `features/shop`    | `shopView`, `boughtView`, `inventoryView`                                                                            |
| `features/settings`| `settingsView`, `textSpeedView`, `SettingsProvider`, `lib/settings`                                                  |
| `features/log`     | `logView`, `helpView`, `creditsView`, `HistoryLog`, `lib/tips`                                                       |
| `features/save`    | `autoSaveView`, `lib/managers` (SaveManager)                                                                         |
| `features/update`  | `UpdateDialog`, `useAppUpdate`, `lib/pwa`                                                                            |
| `app/`             | `App`, `main`, `layouts/TerminalLayout`, `GameProvider`, `LocaleProvider`, `SoundProvider`                            |
| `shared/`          | `CommandPrompt`, `OptionList`, `OptionIcon`, `RichText`, `ScreenPanel`; the typing/scroll/cursor/sound hooks; `lib/{engine,game,session,effects,icons,utils}`, `screens.ts`, `tones.ts`, `narrative.ts`; `views/{buildView,types,utils,constants}` |

`titleView`, `pictures.test.ts`: decide while moving (title is the entry screen: `app/` or `features/hero`).

## packages/kit/page/src: where each thing goes

| Feature              | Gets                                                                 |
| -------------------- | -------------------------------------------------------------------- |
| `features/map`       | `MapView/`, `useMap`, `usePlace`, `lib/map`                          |
| `features/things`    | `ThingsView/`, `useThings`, `lib/things`, `lib/ids`                  |
| `features/texts`     | `TextsView`, `useTextField`, `GameText`, `GameTextField`, `LangPicker`, `lib/texts`, `lib/langs` |
| `features/menus`     | `MenusView`, `OptionRow`, `OptionSample`, `lib/menus`                |
| `features/checker`   | `CheckerView`, `ProblemNote`                                         |
| `features/data`      | `DataView`, `DiceField`, `lib/dice`                                  |
| `app/`               | App, main, `StudioProvider`/`StudioContext`, `Sidebar`, `TopBar`     |
| `shared/`            | `components/core` (stays apart: no words, no games), `Link`, `Table`, `Count`, `useChange`, `useStudio`, `lib/{api,project,routes,data,types}` |

## How (one PR per package, nothing else in it)

1. A move list (`old path → new path`) and a script that `git mv`s each file and rewrites every `@/old…` specifier to
   `@/new…` (same idea as `scripts/check-imports.mjs --fix`). Re-runnable, so a rebase means re-running it.
2. `index.ts` per feature; cross-feature imports go through it.
3. `pnpm check-imports`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm play`, `pnpm check-game`, `studio` opens.
4. Update ARCHITECTURE_RULES §7–8 and CLAUDE.md "Structure" in the same PR.

## Result (what changed from the tables above)

The tables were a first guess from file names; real usage (who imports what) changed these:

- Web: `buildView` and `session.ts` import every feature's views, so they cannot be in `shared/`: they form the `session` feature (with the title screen and the tests that join several features). `shared/lib/session` keeps the types and helpers.
- Web: no `save` feature. `SaveManager` and `SettingsManager` are shared (`lib/game` and the providers use them); `autoSaveView` and `diceDetailsView` are `settings` screens.
- Web: `lib/settings`, `lib/tips` and the Settings, Locale and Sound providers are in `shared/` (shared hooks and many features read them). Only `GameProvider` is in `app/`.
- Web: `CommandPrompt` and the typing, scroll, sound hooks only the layout uses are in `app/`; `useOptionCursor` and `useTypewriter` are shared (the update dialog uses them too).
- Web: tests that join features are in `features/session` or `app/tests` (storage keys, text joining).
- Studio page: the data layer (`menus`, `texts`, `map`, `areas`, `things`, `project`…) is shared: `project` and `data` read it. `GameText`, `GameTextField`, `useTextField`, `ProblemNote`, `useChange` are shared (3 features). `DiceField` and `lib/dice` are only used by `things`. `LangPicker`, `usePlace` and `lib/langs` are only used by `app`. `StudioContext` is shared (`useStudio` reads it); `StudioProvider` is in `app/`.

## Open (was)

- Which features are right is a first guess from file names; adjust while moving if a file is used by 2+ features.
