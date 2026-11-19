# Terminal Void — project rules

TS port + continuation of the Python midterm RPG
(`~/Documents/HSCode/HS Ecole/Introduction to Python 2/midterm`). Read it for current mechanics/balance before porting.

## Architecture (non-negotiable)

Read `ARCHITECTURE_RULES.md` before any code change (adapted from `../../apps/ARCHITECTURE_RULES.md`).

- `packages/engine` is pure: no DOM, no `console`, no `Math.random`, no timers, no fetch.
- Single entry: `step(state, action, rng) → { state, messages }`. Immutable state. RNG injected (seedable → testable, replayable, server-authoritative later).
- UI (`apps/web`) only renders state/messages and sends actions. Same action from typed command or tapped button.
- Online server (`apps/server`) reuses the engine; it is the authority. Build last.
- Every engine feature ships with vitest tests (use a fixed RNG).

## Stack

pnpm workspaces · TypeScript strict · Vite + React 19 · vitest. Node 22.

## Roadmap (in order)

0. Port the current Python game to the engine (character, enemies, combat, explore, level up, save).
0.5. i18n: engine emits message keys + content ids; web translates (en, es).
1. Dice 🎲 for explore (treasure / combat / surprise attack), attack, dodge, miss, turn order.
2. Rest: no heal after battle; rolls during and after rest.
3. Areas → scenarios → rooms; player picks where to walk from the scenario's options.
4. Monster groups, mixed types.
5. Remove classes: pick a skill on level up, build your own character.
6. More weapons. Casters (MP finally used).
7. ASCII portrait builder for the character; ASCII portraits for monsters.
8. Settings: language selector (i18n en/es already in place), text speed. UI sound (consider `sito-sound-provider` in `../sito-sound-provider`).
9. Online mode: players in the same scenario can meet.
10. Android: wrap web build (PWA or WebView like the midterm APK).

## Status

Step 0 done (2026-11-19): Python game ported 1:1 (balance included).

- Engine: one folder per domain (`character`, `game`, `explore`, `battle`, `inventory`, `shop`, `save`, `step`…),
  balance in `src/data`. Save = own JSON v1 + imports Python `game_data.json`. 49 tests.
- Not ported: D&D 5e API monsters (engine can't fetch; prefab enemies only), "Exit" option.
- Known Python quirk kept: DEF is shown but never reduces damage → address in step 1 (dice/dodge).
- Step 0.5 done: engine has no text (keys + ids, save v2 migrates v1/Python), web `lang/en` + `lang/es`,
  `LocaleProvider` picks the browser language. Names accept any Unicode letter.
- Web: `GameProvider` + `useGame`, `SaveManager` (localStorage), one view builder per screen in `views/`,
  Tailwind v4 with tokens in `styles/global.css`, UI strings in `lang/`. Options = buttons = typed commands.
