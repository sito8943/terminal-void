# Studio screens

Status: done (steps 1-6; step 7 only if the maker asks)

## Goal

The maker finds every text and menu by the screen it is on, on a map of the game's screens, like Android Studio's navigation
editor (also Xcode storyboards, Figma prototype mode, Twine, articy:draft). One "Screens" page takes the place of Texts and Menus,
which are too full and split one screen across two pages.

## What is wrong now

- Texts has 19 tabs. About 263 of its ~306 texts are names and descriptions of things (enemies, items, rooms…) that their own
  detail pages already edit. Only `words` (24) and `story` (19) have no other home. The "attacks" tab has no label.
- One screen is split: Menus has the home buttons, Texts has the home title; Menus has the settings, Texts the dice name.

## What the page is

Three panes, like Android's navigation editor:

1. **Left:** the screens, grouped by flow: Start, New hero, Adventure, Battle, System.
2. **Middle:** a canvas (`@xyflow/react`, as the Map), with the screens on a grid.
   - Every card is the same size; what does not fit is cut, and buttons past 4 show as "+n".
   - Two views: **Simple** (Twine-like: flow colour strip, first line, "n texts · n buttons") and **Preview** (a phone-shaped
     card in the game's own look).
   - One arrow per pair of screens, with the icon of the button that opens it on the arrow (Xcode's segue circle), "⚔2" when
     two buttons go there. Dashed: back links (only for the picked screen) and jumps the game makes on its own (⚡).
   - The first screen has an entry arrow; Home has ⌂; each flow has a label on its first card that zooms to the flow.
   - The arrows of the screens not picked are dimmed.
3. **Right:** the picked screen: Story (lines in order), Texts, Buttons (how each shows, full width on a phone; where it goes),
   "Goes on its own", and links to the pages of the things on that screen (Enemies, Items, Rooms…).

Top bar: a search through every screen text, which marks the cards and jumps to them.

Map stays its own page (the world, not the app). Both use the same canvas, cards, arrows and panel. Double-click Explore opens the
Map, with breadcrumbs back: "Screens › Explore › Map".

Sidebar after: Screens, Map, Dice rules, All the data, Checker. Texts and Menus go away.

## Limits

- The arrows are fixed: the engine (`step`) decides which screen comes next. The maker edits screens, not routes. New screens or
  routes would be a change to the engine; not now.
- Button labels ("Settings", "Walk"…) are in `apps/web/src/lang`, not in the game's `texts/`, so they cannot be edited yet.

## Steps

1. **List of screens** (done) (data, no UI): one file in `packages/kit/page/src/features/screens` that says, per screen, its flow, its
   texts (keys in `texts/<lang>.json`), its story lines, its buttons (`look.json` `options` keys) and where each goes, plus the
   jumps the game makes on its own. A test checks that every key in `words` and `story` belongs to exactly one screen, so a new
   text can't be lost.
2. **Canvas** (done): the screens canvas, with Simple and Preview cards, in the sidebar next to Texts and Menus for now. What
   it takes from the Map (`ZoomTools`, `motion`, `sides`) stays in `features/map` and comes through its `index.ts`: two
   features are not enough for `shared/` (ARCHITECTURE_RULES 7).
3. **Panel** (done): texts and story fields (as Texts edits them now), buttons (the rows of Menus' `OptionRow`), "For the whole game"
   options from Menus at the top when no screen is picked, links to things' pages.
4. **Search** (done) in the top bar over the screen texts.
5. **Swap the sidebar** (done): the texts of titles, genders, "names that change with the gender" and things in rooms had
   no other page: they are on the Gender, Boss beaten and Explore screens now; the checker's "Write it" opens the screen or
   the thing's page. Screens in, Texts and Menus out; the things' tabs of Texts are dropped (their pages edit them).
6. **Explore → Map** (done): double-click a screen opens the page of what it shows; the map's crumbs and Up go through
   Screens › Explore (`INSIDE` in `routes.ts`).
7. Later, only if asked: button labels as game texts (moves them from `apps/web/src/lang` into `texts/`).

## Open

- Name of the page: "Screens".
- Which view opens first: Simple or Preview.
