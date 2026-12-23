# Games

Each folder here is one game: plain data that the engine receives as `GameData`. The engine has the rules; a game says what
exists and combines the building blocks below. A new skill, spell, item or room feature doesn't touch the engine.

Ids are up to you. Their names and descriptions go in the language files of the app that plays the game
(`apps/web/src/lang`).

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

The language files need the words of every feature (`content.features`): TypeScript says which ones are missing.

## Enemies that call others

`summons`: on its turn, at `below` this share of its HP or less, it calls these enemies, once.

```ts
wight: { /* … */ boss: true, summons: { below: 0.5, enemies: ["skeleton", "skeleton"] } },
```

`boss: true` is apart: beating it ends the story and gives the class's legendary weapon.
