# Make your own game

A game is JSON files and pictures: you change names, numbers and sentences, and there is no code. Start from a copy of Terminal Void
and change one thing at a time. You need Node 22.13 and pnpm.

[In your own project](#in-your-own-project) is the way for a game of yours. The steps below are the same in both; here, all commands run
in the root of this repo.

## 1. Copy and rename

Here the new game is called `glass-hill`. The name of the folder is what you write in `GAME=`.

```bash
rsync -a --exclude node_modules games/terminal-void/ games/glass-hill/
```

Then, in `games/glass-hill/look.json`, change `id` (to `glass-hill`), `name`, `shortName` and `description`; and in
`games/glass-hill/package.json`, `"name": "@glass-hill/game"`.

The `id` names the saved games and the offline cache. Use lowercase letters, numbers and hyphens, the same as the folder.
Never change it once people play.

## 2. Run it

```bash
pnpm install
pnpm check-game glass-hill
GAME=glass-hill pnpm dev                                                   # web, http://localhost:5173
GAME=glass-hill pnpm --silent play --new --seed 1 new human female mage Ada            # terminal
GAME=glass-hill pnpm --silent play walk fight                              # go on with the kept game
```

## 3. Change one thing at a time

The order matters: each step uses ids from the one before. After each step run `pnpm check-game glass-hill`: it says what is
missing, so you can follow its list.

| Step | What | Files in `games/glass-hill/` |
|---|---|---|
| 1 | Rooms: areas, scenarios, exits (and, if you want, the way each goes: `directions`), the start room | `data/areas.json`, `scenarios.json`, `rooms.json`, `game.json`; their names in `texts/` |
| 2 | Enemies: numbers, what they leave, groups per area, the boss | `data/enemies.json`, `areas.json`, `game.json` (`titles`) |
| 3 | [Stats](README.md#stats) (D&D's six, or your own), classes (their scores and main stat) and their weapons, the shop, and [races](README.md#races), [genders](README.md#genders) and [damage types](README.md#damage-types) if you want them | `data/stats.json`, `classes.json`, `items.json`, `races.json`, `genders.json`, `damageTypes.json`, `enemyTypes.json`, `game.json`, and `names.json` ([names](README.md#names), optional) |
| 4 | Skills, spells, potions, checks, room features, [conditions](README.md#conditions) (prone, paralyzed, asleep, or your own) | `data/skills.json`, `spells.json`, `items.json`, `checks.json`, `features.json`, `conditions.json`, and `npcs.json` ([NPCs](README.md#npcs), optional: people who talk, give and run shops), `quests.json` ([quests](README.md#quests), optional) ([the building blocks](README.md)) |
| 5 | Story, words and credits | `texts/` (`story`, `words`), `look.json` (`credits`) |
| 6 | Pictures, colors, sounds, icon | `pictures/`, `look.json`, `public/` |

The numbers of the rules (levels, XP, dice to explore, rest, which stat goes on AC, HP and initiative) are in `data/rules.json`. A game
can go without stats: then `rules.abilityBonus`, `conBonus` and `checkBonus` give every hero the same numbers. `NOTES.md` says why Terminal Void's numbers are
what they are.

Things to know:

- NPCs can ask for [quests](README.md#quests): defeat enemies, go to a room or talk to someone, for a reward.
- `sneak` and `spot` are optional checks: without them there is no sneaking past, and ambushes are never a surprise. Say who is good at a check with `"checks": { "<id>": "proficient" | "expert" }` on classes and races.
- A room with `"canCamp": false` doesn't let the hero make camp there (the option isn't offered; typing it says so). Left out, they can.
- A room with `"spar": {}` lets the hero fight a made-up hero there (the "Spar" option). `levels`, `onLoss` and `xpShare` change it: [README](README.md#sparring).
- A group of an area shows up in all of the area. To keep it to some places, give it `scenarios` and/or `rooms` (ids of that area's): `{ "enemies": ["troll"], "rooms": ["toll_bridge"] }`.
- A group has 5 enemies at most, and a battle never has more than 5 standing: enemies that call others only call as many as fit, and wait while it is full.
- An enemy's attack can have a name, and other attacks it may make instead: each attack of its turn picks one at random. Their names go in `content.attacks` of the texts, shared by every enemy that uses them: `"attack": { "bonus": 4, "damage": "1d6+2", "count": 1, "damageType": "slashing", "name": "scimitar", "or": [{ "name": "shortbow", "damage": "1d6+2", "damageType": "piercing" }] }`, and in `texts/en.json` `"attacks": { "scimitar": "Scimitar", "shortbow": "Shortbow" }`. An attack's text can also say its hits its own way: `"bite": { "name": "Bite", "used": "{enemy} bites {target}: {damage} damage." }`. An attack in `or` without `bonus` uses the first one's.
- Keep the SRD attribution in the `credits` of `look.json`: the rules come from the SRD, and its license asks for it, word for word.
- Buttons say what the app says ("Make camp", "Fight"…) unless the game names them in `words.ui.options` of its texts: `"options": { "makeCamp": "Light a fire" }`. The studio writes them on the Screens page, under each screen's "Button labels".
- Terminal Void has its texts in English and Spanish. For only one, delete the other file in `texts/`.
- JSON is strict: names between double quotes, and no comma after the last thing of a list. The checker says which file is broken.
- The Drowned Bell (`games/drowned-bell`) is a much smaller game to look at: one language, no races.

## 4. Build

```bash
GAME=glass-hill pnpm build          # the web app is in apps/web/dist-glass-hill
```

Only Terminal Void is built into `apps/web/dist`, which is what `firebase.json` publishes. So building your game never replaces it.

## In your own project

The game doesn't have to live in this repo. A project of its own holds only the game; the engine, the web
app, the checker and the tools are dependencies. You don't fork anything.

The packages aren't published yet, so first pack them here:

```bash
pnpm pack-kit ~/tv-packages
mkdir /tmp/tv-create && cd /tmp/tv-create && npm install ~/tv-packages/terminal-void-create-*.tgz
cd ~/games && /tmp/tv-create/node_modules/.bin/create-terminal-void glass-hill --tarballs ~/tv-packages
cd glass-hill && pnpm install
```

Keep the `~/tv-packages` folder: the project installs from it. After a new version of the engine, pack again and reinstall.

| Command | What it does |
|---|---|
| `pnpm dev` | The game in the browser (`--port`, `--open`, `--host`) |
| `pnpm play` | The game in the terminal; the kept game is in `.play/` |
| `pnpm check` | What the checker says |
| `pnpm studio` | A local page to draw the map and change the areas, scenarios, enemies, enemy types, damage types, conditions, races, classes, skills, spells, items (weapons, potions and throwables), texts, menus and the dice of the rules, with undo; it also shows the rest of the game and the checker's report. What it saves goes to `data/` (areas, scenarios, rooms, enemies, items, classes, what `game.json` says about them, and the dice of `rules.json`), `texts/`, `look.json` and `pictures/` (click or drop an image on an enemy, an area, a scenario, a screen or a class portrait; it is saved as a `.webp` no bigger than the game shows it: 1344 px for areas, scenarios and screens, 512 for enemies, 320 for portraits, 256 for icons; `.svg` and `.gif` stay as they are); `studio.json` is only where you put each room on the map |
| `pnpm build` | The web app, in `dist/` |

The project starts as a copy of Terminal Void with your names, so the steps above about what to change, and what to keep,
apply to it (its files are in the project's folder).

To start from nothing instead: run the studio in an empty folder (`terminal-void studio`, from the kit). It asks for a name and an
id, writes a small game that already plays (one area, two rooms, a class, a weapon, a potion and a rat) and opens the studio on it.

### Import from D&D

The studio's pages of stats, damage types, enemy types, conditions, items, enemies, skills, spells, classes and races have an
**Import from D&D** button: a list of what the SRD 5.2.1 has, already in this engine's format, to search, filter and tick.

- **What comes along**: what the things you pick need and the game lacks (a monster's damage types, creature type and conditions; a
  class's stats, starter weapon and features). The dialog lists it under "Also adds"; what can be left out has a chip to untick.
- **Numbers as the SRD has them**: HP, AC, attack bonuses, damage, XP. MP costs and spell levels are this engine's scale.
- **Left out, and said**: each entry lists what the engine can't do (legendary actions, breath weapons, healing spells, subclasses,
  size and speed…). Nothing outside battle comes in.
- **Ids are the SRD's** (`goblin_warrior`, `fireball`, `wizard`). An id your game already has is not imported again: yours stays,
  texts and all. A spell or skill keeps only the classes your game has (or that come in the same import): Terminal Void's `mage`
  is not the SRD's `wizard`, so a wizard spell imported there comes for enemies only until you give it a class.
- **Texts**: English, plain, made from what each thing does: descriptions, battle lines, hit lines. Rewrite them in your game's
  voice; other languages show as missing in the checker.
- **Credits**: the first import adds the SRD's sentence to `look.json`. Keep it.
- A class's starter weapon goes in `game.json` (`starterWeapons`) if the class has none; the first race becomes `defaultRace`.
- Hide (the rogue's) needs a `sneak` check; a game from nothing adds it in `data/checks.json` only if it wants one.

To try the tools of this repo on a game folder somewhere else (it needs its own `node_modules`):
`GAME_DIR=/path/to/game pnpm dev` (also `build`, `play`, `check-game`, `game-rules` and `upgrade-game`).

## What the checker says

`error` means the game breaks or can't be finished: fix it. `warning` means it plays, but check it. Each line starts with the place.

| Message | What to do |
|---|---|
| `rooms.old_quay.exits: There is no room "eel_stret". Did you mean "eel_street"?` | Fix the id |
| `rooms.eel_street.exits: The way to "wreck_yard" has no way back.` | Add `eel_street` to the exits of `wreck_yard` |
| `rooms.cellar: No way leads here from "old_quay".` | Add an exit to it, and one back |
| `starterWeapons.diver: The class "diver" has no starter weapon.` | Add it to `starterWeapons` |
| `defaultRace: This needs the id of a race.` | Say which race older heroes get, or remove `races` |
| `skills.x.effects: The player uses it, but it has no effect to use.` | Add an effect, or set `cost: "passive"` |
| `skills.x.effects[0].damagetype: "damage" has no "damagetype". Did you mean "damageType"?` | Fix the field: [EFFECTS.md](EFFECTS.md) has them all |
| `spells.x.power: "power" is gone from spells…` | The game is from an older version: `pnpm upgrade-game <name>` |
| `rules.xpTable: It has 5 levels and maxLevel is 6.` | Add a number to `xpTable` and `mpTable` |
| `texts.en.content.enemies.reef_crab: This text is missing.` | Add the name in `texts/en.json` |
| `enemies.reef_crab: Nobody can meet it.` | Put it in a group, or delete it |
| `look.id: It is "drowned-bell" and the folder is "glass-hill".` | Change `id` in `look.json` |
| `texts.en.story.boss.appears: Nothing fills {enmy}, so players would read it as it is.` | Fix the blank: `{enemy}` |
| `data/items.json: … can't be read` | A quote, comma or bracket is missing or left over near that place |
| `look.colors.dim: Hard to read on bg: contrast 3.1:1` | Use a lighter color |

## Play it from the terminal to try things

`pnpm play` takes a number or the start of an option, so you can try a change fast. A game keeps its own file
(`apps/web/.play/glass-hill.json`). The same seed and the same commands always give the same game.
