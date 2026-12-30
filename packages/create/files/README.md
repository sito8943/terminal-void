# {{name}}

A text RPG made with the Terminal Void engine. This project holds only the game: JSON files and pictures, no code.
It starts as a full copy of Terminal Void, to change piece by piece.

```bash
pnpm install
pnpm check                                   # what is wrong in the data and the look
pnpm dev                                     # in the browser, updated as you edit
pnpm play --new --seed 1 new human female mage Ada  # in the terminal (race, gender, class, name)
pnpm studio                                  # a local page to draw the map and change the areas, scenarios, enemies, their skills, items, classes, texts and menus
pnpm build                                   # the web app, in dist/: put it on any static host
```

## Where things are

| Where | What it has |
|---|---|
| `data/` | What exists, one file per table: classes, spells, skills, items (weapons and potions), enemies, areas, rooms… |
| `data/game.json` | The start room, the starter weapons, the shop, the titles |
| `data/rules.json` | The numbers of the rules |
| `texts/` | One file per language. For only one, delete the other |
| `look.json` | Name, colors, icons, credits, and how the menus look |
| `songs/` | Music of the screens (`songs` in `look.json`) |
| `pictures/` | Areas, enemies, races, classes and items. Each picture is named like the id of what it shows: `pictures/enemies/goblin.webp` |
| `public/` | The icon and the font |

Dice are written `"2d4+2"`. In the texts, `{enemy}` is a blank that the game fills. JSON is strict: names between double quotes, and no
comma after the last thing of a list. `pnpm check` says which file is broken, and what is missing.

Keep two things:

- The checks `sneak` and `spot`: the rules ask for them.
- The SRD attribution in the `credits` of `look.json`: the rules come from the SRD, and its license asks for it, word for word.

The `id` in `look.json` names the saved games and the offline cache. Never change it once people play.
