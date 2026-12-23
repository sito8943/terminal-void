# Games

**To make a new game, follow [the guide](GUIDE.md).** This page is the reference.

The app plays Terminal Void unless `GAME=<folder>` says otherwise: `GAME=drowned-bell pnpm dev` (also `build` and `play`).
`pnpm check-game [folder]` explains the mistakes in a game's data and look (all games without a name).
A game can also live [in its own project](GUIDE.md#in-your-own-project).

Each folder here is one game: plain data that the engine receives as `GameData`. The engine has the rules; a game says what
exists and combines the building blocks below. A new skill, spell, item or room feature doesn't touch the engine.

Ids are up to you. Their names, descriptions and pictures go in the game's `src/look/`
(see [How a game looks and sounds](#how-a-game-looks-and-sounds)).

## Skills

A skill has `cost` (`bonus` or `free`: the player uses it; `passive` or `reaction`: it works by itself) and one or more
blocks in `effects`. `uses` limits it per battle.

A skill the player uses is only refused if all it does would be wasted (healing at full HP, hiding when already hidden…).

| Block | What it does | Example |
|---|---|---|
| `heal` | Heals; `perLevel` adds that much per hero level | `{ do: "heal", dice: dice(1, 10), perLevel: 1 }` |
| `extraActions` | More actions this turn | `{ do: "extraActions", count: 1 }` |
| `markEnemy` | Marks an enemy (the skill's `target` is `"enemy"`) | `{ do: "markEnemy" }` |
| `conceal` | A check to hide: advantage for you, disadvantage against you | `{ do: "conceal", check: "sneak" }` |
| `aim` | Advantage on your next attack this turn | `{ do: "aim" }` |
| `critFrom` | Passive: critical hit from this d20 on | `{ do: "critFrom", roll: 19 }` |
| `attacks` | Passive: attacks in one attack action | `{ do: "attacks", count: 2 }` |
| `extraDamage` | Passive: extra damage on a weapon hit, `when` is `"marked"`, `"advantage"` or `"wounded"` | `{ do: "extraDamage", dice: dice(1, 6), when: "advantage", oncePerTurn: true, moreDieEvery: 2 }` |
| `guardAfterHit` | Passive: an enemy that hits you has disadvantage on its other attacks that turn | `{ do: "guardAfterHit" }` |
| `minimumRoll` | Passive: never roll under this in the checks your class is best at | `{ do: "minimumRoll", roll: 10 }` |
| `softenHit` | Reaction: you take only this share of a hit | `{ do: "softenHit", takes: 0.5 }` |

Extra damage lands in this order: `marked`, `advantage`, `wounded`. Of the `oncePerTurn` ones, only the first of those
lands each turn. `moreDieEvery: 2` adds a die at levels 3, 5, 7…

```ts
hunters_mark: { id: "hunters_mark", class: "hunter", level: 1, target: "enemy", cost: "bonus",
  effects: [{ do: "markEnemy" }, { do: "extraDamage", dice: dice(1, 6), when: "marked" }] },
```

## Spells

Plain fields: `roll` (`attack`, `none`, or the save `dex`/`con`/`wis`), `power`, `hits`, `maxTargets`, `cantrip`, `drain`,
`fire`, `cost`. Two more change what a spell does:

| Field | What it does | Example |
|---|---|---|
| `status` | Enemies that fail the save get it instead of damage. `asleep`: lose turns until they wake; `sleepless` enemies are immune | `{ roll: "wis", status: "asleep" }` |
| `shield` | With `reaction: true`: raised by itself when it turns a hit into a miss | `{ roll: "none", reaction: true, shield: { ac: 5 } }` |

## Items

A potion restores HP, MP or both. It can be drunk while something it restores isn't full.

```ts
elixir: { id: "elixir", type: "potion", effect: { hp: dice(2, 4, 2), mp: dice(1, 8) } },
```

## Room features

A row of `features`, placed in a room with `feature`. `check` is an id of `checks` (the rules also need `sneak` and `spot`).
`retry` allows another try after failing. `hurt` makes a failure cost that die once every two levels, never killing.

| Reward | What it gives | Example |
|---|---|---|
| `loot` | A d20: `itemFrom` or more is the item, else gold | `{ do: "loot", item: "potion", itemFrom: 11, gold: dice(5, 6, 10) }` |
| `mana` | MP: this die once every two levels | `{ do: "mana", sides: 8, only: "casters" }` |
| `xp` | This share of the XP to the next level | `{ do: "xp", share: 1 / 3, only: "others" }` |

`only` gives a reward just to `"casters"` or to the `"others"`.

```ts
chest: { check: "force", retry: true, hurt: { sides: 4 }, rewards: [{ do: "loot", item: "potion", itemFrom: 11, gold: dice(5, 6, 10) }] },
```

The game's texts need the words of every feature (`content.features`): TypeScript says which ones are missing.

## Saves of replaced enemies

`renamedEnemies` in `GameData` (old id → new id): saved heroes who beat the old one count the new one.

## Enemies that call others

`summons`: on its turn, at `below` this share of its HP or less, it calls these enemies, once.

```ts
wight: { /* … */ boss: true, summons: { below: 0.5, enemies: ["skeleton", "skeleton"] } },
```

`boss: true` is apart: beating it ends the story and gives the class's legendary weapon.

## Races

Optional. With `races` in the game's data, the player picks one after the name and before the class; without it, nobody is asked.
A race adds to the numbers of the class. It can have any of these, or none:

| Field | What it adds |
|---|---|
| `hpPerLevel` | Max HP for every level |
| `mpPerLevel` | Max MP for every level, only for casters |
| `initiative` | To the initiative roll |
| `armor` | To AC |
| `attackBonus` | To weapon attack rolls (not to damage) |

```ts
races: { human: { id: "human" }, dwarf: { id: "dwarf", hpPerLevel: 1 } },
defaultRace: "human",
```

`defaultRace` is needed with `races`: heroes saved before the game had them get it. If people already play, make it one that adds
nothing. The names go in `content.races`, the portraits (optional, square, transparent) in `pictures.races`: `{ dwarf: { src: dwarf } }`, and the text of the screen in `words.ui.lines.raceStory`.

## How a game looks and sounds

Everything a player sees or hears that belongs to one game is in its `src/look/`, exported as `@terminal-void/game/look`
(a `GameLook`, see `packages/look`). The app has the texts, sounds and layout every game shares. The rules never load the look.

### Where the files go

| File | What goes there |
|---|---|
| `src/look/app.ts` | Id, names, description, colors, font (optional), icons. No asset imports: the app builds the page from it |
| `src/look/texts/<lang>/content.ts` | Names and descriptions of everything in the game's data |
| `src/look/texts/<lang>/story.ts` | Engine messages that tell this game's story |
| `src/look/texts/<lang>/words.ts` | App texts that name this world |
| `src/look/pictures.ts`, `src/look/assets/` | Area backgrounds and monsters (WebP) |
| `src/look/elements.ts` | The element of each spell |
| `src/look/credits.ts` | Extra lines of the Credits screen |
| `src/look/index.ts` | `LOOK`: puts it all together, and sets the battle order |
| `public/` | Font (with its license) and icons, served as they are |

### Name, colors, font and icons

```ts
export const APP: AppLook = {
  id: "terminal-void", // saves and offline cache: never change it once people play
  name: "Terminal Void", shortName: "Terminal Void", description: "A text RPG inside a dead computer. Works without internet.",
  colors: { bg: "#0b0f0c", fg: "#b6f5c0", dim: "#789c80", accent: "#5dff7a", good: "#5dff7a", bad: "#ff5d6c", warn: "#ffd65d", story: "#8fd3ff", dice: "#c4a7e7" },
  font: { family: "Departure Mono", file: "fonts/DepartureMono-Regular.woff2" }, // optional: .woff2 inside public/. Without it, the system's monospace
  icons: { page: { src: "icons/icon-192.png", type: "image/png" }, app: [{ src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" }] },
};
```

### Texts

A game offers the languages it has texts for, among the ones the app knows (`en`, `es`). `defaultLang` must be one of them.
With only one, Settings hides the language option. A missing name, room or line doesn't compile.

```ts
// content.ts
enemies: { orc: "Orc" /* … */ },
summons: { wight: ({ enemy, enemies }) => `${enemy} raises the dead: ${enemies}!` }, // one per enemy that `summons`
// story.ts
"boss.appears": ({ enemy }) => `The ${enemy} rises!`,
// words.ts
ui: { titles: { title: "Welcome to the Terminal Void" }, /* … */ },
```

### Pictures, elements, sounds and credits

| Part | Example | Notes |
|---|---|---|
| Area | `boot_sector: { src: bootSector, focus: "68% 50%" }` | `focus` is a CSS `object-position`: what stays in view on a phone |
| Enemy | `slime: { src: slime, height: 0.55 }` | `height` next to the tallest one (1) |
| Element | `firebolt: "fire"` | `fire`, `cold`, `force` or `dark`: the spell's sound and color |
| Sound | `sounds: { hit: [{ frequency: 190, durationMs: 25, gain: 0.12, waveform: "square", delayMs: 0, releaseMs: 60 }] }` | Optional. Replaces a standard sound, on the same volume |
| Credits | `credits: [SRD_ATTRIBUTION]` | Same text in every language |

Don't use Tailwind classes here: Tailwind doesn't read this folder.

### Battle menu order

Optional. A class's `battleOrder` (in `LOOK`) says which options of its battle menu go first; the rest follow in the usual
order, so none disappears. Classes without an entry keep it: `attack`, `skills`, `spells`, `potions`, `flee`, `reactions`,
`endTurn`.

```ts
battleOrder: { mage: ["spells", "attack"] }, // Spells, Attack, then the others
```

### Only in camp, and auto-save

Optional, both in `LOOK`:

```ts
campOnly: ["character", "inventory", "log", "save"], // not in the game menu: the hero has to camp for them
autoSave: true,                                      // starts on, and new players are asked about it
```

- `campOnly`: any of those four. Without it, they are both in the game menu and in camp.
- `autoSave`: the game saves itself after each battle. `false` also asks new players, with "No" first; without it, it starts off and
  nobody is asked. Players can always change it in Settings.

### Option icons

Optional. `options` (in `LOOK`) says how each option of the menus is shown: `"text"`, `"both"` (icon and text) or `"icon"` (a small
button with only the icon). Without it, everything is text.

```ts
options: {
  default: "both",                // the ones not listed
  save: "icon",
  camp: { icon: MY_TENT },        // your own drawing, shown as the default says
  log: { show: "icon", icon: MY_BOOK },
  walk: { wide: true },           // on a phone, a button as wide as the list
},
```

The options are `walk`, `leave` (walk to another area), `boss` (walk to a boss the hero knows is there), `search` (what there is to try
in a room), `camp`, `rest`, `map`, `character`, `inventory`, `shop`, `log`, `help`, `save`, `mainMenu`, `back`, `continue`, `newGame`,
`heroes`, `delete`, `settings`, `credits`, `attack`, `skills`, `spells`, `potion`, `flee`, `sneak` and `endTurn`.

- A drawing is 16 texts of 16 characters: `#` is painted in the color of the text, `.` is not. The engine's are in
  `apps/web/src/lib/icons/constants.ts`.
- Options with only an icon go to the end of the list, together in one row. With a mouse the name of the highlighted one is written
  under them, but a phone has no way to show it: use `"icon"` for drawings everybody knows.
- `walk`, `leave`, `boss`, `search`, `attack` and `potion` need their text, because it changes: the check says so.
- An option with an explanation under it keeps its text.
