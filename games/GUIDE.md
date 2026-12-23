# Make your own game

Copy `terminal-void`, give it your names, and change one thing at a time. You write data and texts. You don't touch the engine
or the app. You need Node 22.13, pnpm and some TypeScript. All commands run in the root of the repo.

## 1. Copy and rename

Here the new game is called `glass-hill`. The name of the folder is what you write in `GAME=`.

```bash
rsync -a --exclude node_modules games/terminal-void/ games/glass-hill/
```

Then change these:

| File | Change |
|---|---|
| `games/glass-hill/package.json` | `"name": "@glass-hill/game"` |
| `games/glass-hill/src/look/app.ts` | `id: "glass-hill"`, `name`, `shortName`, `description` |

The `id` names the saved games and the offline cache. Use lowercase letters, numbers and hyphens, the same as the folder.
Never change it once people play.

## 2. Run it

```bash
pnpm install
pnpm check-game glass-hill
GAME=glass-hill pnpm dev                                                   # web, http://localhost:5173
GAME=glass-hill pnpm --silent play --new --seed 1 new Ada human mage            # terminal
GAME=glass-hill pnpm --silent play walk fight                              # go on with the kept game
```

## 3. Change one thing at a time

The order matters: each step uses ids from the one before. After each step run `pnpm check-game glass-hill`: it says what is
missing, so you can follow its list. In the code, TypeScript also marks a missing text or a mistyped id.

| Step | What | Files in `games/glass-hill/src` |
|---|---|---|
| 1 | Rooms: areas, scenarios, exits, the start room | `world.ts`, then their names in `look/texts/en/content.ts` (and `es/`) |
| 2 | Enemies: numbers, groups per area, the boss | `constants.ts` (`ENEMIES`, `TITLES`), `world.ts` |
| 3 | Classes and their weapons, the shop, and [races](README.md#races) if you want them | `constants.ts` |
| 4 | Skills, spells, potions, checks, room features | `constants.ts` ([the building blocks](README.md)) |
| 5 | Story, words and credits | `look/texts/en/story.ts`, `words.ts`, `look/credits.ts` |
| 6 | Pictures, colors, sounds, icon | `look/pictures.ts`, `look/assets/`, `look/app.ts`, `look/sounds.ts`, `look/elements.ts`, `public/` |

The numbers of the rules (levels, XP, dice to explore, rest) are in `rules.ts`.

Terminal Void has its texts in English and Spanish. For only one, delete the other folder in `look/texts/` and take it out of
`look/index.ts`. The Drowned Bell (`games/drowned-bell`) is a much smaller game to look at: one language, no races.

Three things to know:

- The checks `sneak` and `spot`: the rules ask for them.
- The SRD attribution in `look/credits.ts`: the rules come from the SRD, and its license asks for it, word for word.
- `src/world.test.ts` tests Terminal Void's own map, so it fails once you change yours. Delete it:
  `rm games/glass-hill/src/world.test.ts`. The checker looks at the map of any game.

## 4. Test and build

```bash
pnpm --filter @glass-hill/game typecheck
pnpm --filter @glass-hill/game test
GAME=glass-hill pnpm build          # the web app is in apps/web/dist-glass-hill
```

Only Terminal Void is built into `apps/web/dist`, which is what `firebase.json` publishes. So building your game never replaces it.

## In your own project

The game doesn't have to live in this repo. A project of its own holds only the game (`src/`, `public/`); the engine, the web
app, the checker and the tools are dependencies. You don't fork anything.

The packages aren't published yet, so first pack them here:

```bash
pnpm pack-kit ~/tv-packages
mkdir /tmp/tv-create && cd /tmp/tv-create && npm install ~/tv-packages/terminal-void-create-*.tgz
cd ~/games && /tmp/tv-create/node_modules/.bin/create-terminal-void glass-hill --tarballs ~/tv-packages
cd glass-hill && pnpm install
```

Keep the `~/tv-packages` folder: the project installs from it. With npm instead of pnpm, `npm install` may need
`--legacy-peer-deps` (npm 10 fails on vitest without it). After a new version of the engine, pack again and reinstall.

| Command | What it does |
|---|---|
| `pnpm dev` | The game in the browser (`--port`, `--open`, `--host`) |
| `pnpm play` | The game in the terminal; the kept game is in `.play/` |
| `pnpm check` | What the checker says |
| `pnpm studio` | A local page with everything the game has and the checker's report, updated as you edit. Only reads |
| `pnpm build` | The web app, in `dist/` |

The project starts as a copy of Terminal Void with your names, so the steps above about what to change, and what to keep,
apply to it (its files are in `src/`).

To try the tools of this repo on a game folder somewhere else (it needs its own `node_modules`):
`GAME_DIR=/path/to/game pnpm dev` (also `build`, `play` and `check-game`).

## What the checker says

`error` means the game breaks or can't be finished: fix it. `warning` means it plays, but check it. Each line starts with the place.

| Message | What to do |
|---|---|
| `rooms.old_quay.exits: There is no room "eel_stret". Did you mean "eel_street"?` | Fix the id |
| `rooms.eel_street.exits: The way to "wreck_yard" has no way back.` | Add `eel_street` to the exits of `wreck_yard` |
| `rooms.cellar: No way leads here from "old_quay".` | Add an exit to it, and one back |
| `areas.bell_trench.groups: Nobody can show up for a hero of level 5.` | Add a group, or widen `minLevel` / `maxLevel` |
| `starterWeapons.diver: The class "diver" has no starter weapon.` | Add it to `starterWeapons` |
| `defaultRace: This needs the id of a race.` | Say which race older heroes get, or remove `races` |
| `skills.x.effects: The player uses it, but it has no block to use.` | Add a block, or set `cost: "passive"` |
| `rules.xpTable: It has 5 levels and maxLevel is 6.` | Add a number to `xpTable` and `mpTable` |
| `texts.en.content.enemies.reef_crab: This text is missing.` | Add the name in `content.ts` |
| `enemies.reef_crab: Nobody can meet it.` | Put it in a group, or delete it |
| `look.id: It is "drowned-bell" and the folder is "glass-hill".` | Change `id` in `look/app.ts` |
| `look.colors.dim: Hard to read on bg: contrast 3.1:1` | Use a lighter color |

## Play it from the terminal to try things

`pnpm play` takes a number or the start of an option, so you can try a change fast. A game keeps its own file
(`apps/web/.play/glass-hill.json`). The same seed and the same commands always give the same game.
