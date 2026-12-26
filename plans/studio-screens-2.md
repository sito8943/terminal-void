# Studio screens, part 2

Status: open (steps 1-3 done, step 4 next)

## Goal

The Screens page (`plans/done/studio-screens.md`) is where the maker finds and writes every text of the game's screens. Part 2 makes
it say what is still missing, lets the maker name the buttons, arrange the cards with less work, and try a screen in the game.

## Steps

1. **Missing texts on the cards** (done). A text is missing as the language picker counts it (`missingIn` in `shared/lib/texts.ts`:
   empty, and the checker asks for it). Split its test into `isMissing(project, lang, row)`; `cardsOf` counts it per screen and
   language (`missing: Record<lang, number>`). The card shows a badge ("es 2") in both looks; the panel says how many are missing
   per language, and a button switches to that language and focuses the first one (`[data-key]` of `GameText`).
2. **Better arranging** (done). On the canvas: select several cards (Shift-click, or drag a box with Shift) and move them together; one
   save for all. A minimap (`MiniMap` of `@xyflow/react`) in a corner, hidden on small screens. "Tidy" stays as "Put every screen
   back in its place".
3. **Button labels as game texts** (done; step 7 of part 1). Optional overrides, so no game needs new keys:
   - `GameWords.ui.options?: Partial<Record<OptionKey, string>>` in `packages/look`, with the web's keys (`continueGame`,
     `makeCamp`…). `apps/web/src/lang/join.ts` merges them over `ui.options` (test in `join.test.ts`).
   - Each screen lists the keys of its buttons (`labels` in `SCREENS`); the app's labels come from `@terminal-void/web/options`
     (`apps/web/src/lang/{en,es}/options.ts`, no imports). Buttons whose text is built (walk, potion) or comes from elsewhere
     (search, leave, boss) have none.
   - In the panel each button with a key gets a field for `words.ui.options.<key>`, with the app's own text as placeholder:
     empty means "the usual one". Writing it creates the key; emptying it takes it out.
   - `isOn`: `words.ui.options.<key>` is on every screen that shows that option. `screens.test.ts`: content texts stay on exactly
     one screen; option labels on at least one.
   - Not done: a checker warning for an unknown key under `words.ui.options` (the checker can't see the app's keys; the studio only
     writes known ones).
4. **Play from a screen**, in two parts. The studio opens the game with `?screen=<id>`; the web, only when the studio opens it,
   builds a throwaway session there with a fixed seed and **never reads or writes the player's saves**.
   - Plumbing: `StudioBackend.play({ screen })`, `/api/play` passes it on (kit server), and the desktop adds it to `play.html`.
   - 4a: screens that need no engine state (speed, home, settings, credits, help, name, race, gender, class, heroes with a
     throwaway hero) and those that need a new hero (explore, camp via `makeCamp`, shop). Built with `step`, as `pnpm play` does.
   - 4b: encounter, battle, boss, fall, ending, by `step` actions from the game's own data (no room ids hardcoded). Screens with
     no place of their own (update, goodbye, treasure) get no button.

## Limits

- Routes between screens stay the game's (part 1).
- Dynamic button texts (`walkTo`, `usePotion`) and the settings' texts with numbers stay in the app.

## Open

- 4b: whether "ending" is worth it (it needs the last boss beaten).
