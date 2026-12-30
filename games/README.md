# Games

**To make a new game, follow [the guide](GUIDE.md).** This page is the reference.

The app plays Terminal Void unless `GAME=<folder>` says otherwise: `GAME=drowned-bell pnpm dev` (also `build` and `play`).
`pnpm check-game [folder]` explains the mistakes in a game's data and look (all games without a name).
A game can also live [in its own project](GUIDE.md#in-your-own-project).

Each folder here is one game: JSON files and pictures, no code. The engine has the rules; a game says what exists and combines the
effects below. A new skill, spell, item or room feature doesn't touch the engine.

Ids are up to you: lowercase letters, numbers and `_`. Dice are written like in any role-playing game: `"2d4+2"`.

| Where | What goes there |
|---|---|
| `data/` | What exists, one file per table (`items.json`, `enemies.json`, `rooms.json`…), and the numbers of the rules (`rules.json`) |
| `data/game.json` | The start room, the potions every new hero carries (optional), the starter weapons, the prices of the shop, the titles |
| `texts/` | One file per language: the names and descriptions of what is in `data/`, the story, and the app's words for this world |
| `look.json` | Name, colors, icons, credits, and how the menus look |
| `pictures/` | `areas/`, `enemies/`, `races/`, `classes/`, `items/` (and `npcs/`, …): a picture is found by its name, the id of what it shows |
| `public/` | The font (with its license) and the icon, served as they are |

## Skills

A skill has `cost` (`action`: instead of attacking; `bonus` or `free`: on top of it; `passive` or `reaction`: it works by itself)
and one or more `effects`. `uses` limits it per battle (see [Uses](#uses)), `below` keeps it for when the user's HP is at that share or less
(`0.5` is half), and `hp` makes it cost HP: it can't be used with that much HP or less.

Classes learn it with `classes`: each class id with the hero level at which it does, so several classes can share one
(`{ "warrior": 1, "hunter": 3 }`). Without `classes`, only the enemies that list it in their `skills` know it; heroes and
enemies use the same table (see [Skills of enemies](#skills-of-enemies)).

In any effect, `stat` and `dcStat` are an id of `stats`, or `"main"`: the main stat of the hero's class.

A skill the player uses is only refused if all it does would be wasted (healing at full HP, hiding when already hidden…).

An effect says what it does (`do`), when (`when`) and who it is for (`to`). There are 12 kinds, the same for skills and spells. Without
a `when` it happens at the first moment of its table row; without a `to`, it is for the usual one.

| `when` | The moment |
|---|---|
| `use` | The skill or the spell is used |
| `always` | All the time |
| `hit`, `miss` | An attack of its user hits or misses; for `heal` and `condition`, the `damage` of the same skill or spell lands |
| `hurt` | An enemy hits its user |
| `kill` | An enemy falls |
| `turnEnd` | The end of the turn of each enemy it is for, while the hero keeps the spell up |

All but `use` work by themselves, so a `passive` or `reaction` skill needs one of them, and the player never picks them.

| `do` | `when` | What it does | Example |
|---|---|---|---|
| `damage` | `use`, `turnEnd` (spells) | Hurts an enemy, or all of them with `to: "enemies"` (`maxTargets`: this many at most): `dice`, plus `perLevel` for each level and the modifier of `stat` (at least one of the three), of its `damageType`; `byLevel` changes the dice. It lands in one of three ways: with `roll: "attack"`, a d20 against their armor; with `save`, unless they save, for half (`onSave: "none"`: for nothing), against 8 + the modifier of `dcStat` + proficiency, or the user's spell save DC without it; with neither, always. `hits`: this many times, each at the enemy you pick (not with `save`; D&D's Magic Missile). `extraDamage`: see [Damage types](#damage-types). An enemy that has it hurts the hero | `{ "do": "damage", "dice": "1d8", "stat": "wis", "damageType": "radiant", "save": "con", "dcStat": "wis" }` |
| | `hit` (skills) | More damage on a weapon hit: `dice`, `perLevel`, `stat`, `byLevel`. `if`: only on the `"marked"` enemy, with `"advantage"`, or on a `"wounded"` one; `while`: only with that condition on you. Of the hit's damage type, or its own `damageType`; with `spells: true` it lands on spells that roll to attack too (not for enemies) | `{ "do": "damage", "when": "hit", "if": "advantage", "dice": "1d6", "oncePerTurn": true, "moreDieEvery": 2 }` |
| | `hit` with `spell` (skills) | Part of the damage of each hit of that spell: `stat` and `perLevel`, no dice (D&D's Agonizing Blast) | `{ "do": "damage", "when": "hit", "spell": "eldritch_blast", "stat": "cha" }` |
| | `miss` (skills) | A weapon attack that misses still does this, of the weapon's type (D&D's Graze) | `{ "do": "damage", "when": "miss", "stat": "str" }` |
| `heal` | `use` | HP back: `dice`, `perLevel`, `stat`, at least one. `upTo`: never above this share of the max HP (D&D's Preserve Life: `0.5`). `temporary: true`: as temporary HP (not for enemies) | `{ "do": "heal", "dice": "1d10", "perLevel": 1 }` |
| | `use` with `points` | The skill's `uses` are a pool of HP: it gives back what is missing while some are left, and takes no `dice`, `perLevel` or `stat` (D&D's Lay on Hands). An enemy takes the whole pool at once | `{ "do": "heal", "points": true }` |
| | `hit` | For each enemy the `damage` of the same skill or spell lands on, this `share` of what it did (D&D's Vampiric Touch) | `{ "do": "heal", "when": "hit", "share": 0.5 }` |
| | `kill` (skills) | Each time an enemy falls, the same fields as with `use` (D&D's Dark One's Blessing) | `{ "do": "heal", "when": "kill", "stat": "cha", "perLevel": 1, "temporary": true }` |
| `condition` | `use` | Leaves one of the [conditions](#conditions) on an enemy, or on all of them with `to: "enemies"` (`maxTargets` too). With `save`, unless they make it, and the same save, at each of their turns, ends it (D&D's Sleep); a list of saves is the best one they have (D&D's Shove); without it, always. With `dcStat`, against 8 + its modifier + proficiency. `sleepless` enemies never get `asleep` | `{ "do": "condition", "condition": "prone", "save": ["str", "dex"], "dcStat": "str" }` |
| | `use` with `to: "self"` | You give it to yourself, with no save; it lasts what the condition says (Rage, Reckless Attack) | `{ "do": "condition", "to": "self", "condition": "raging" }` |
| | `hit` | On each enemy the `damage` of the same skill or spell lands on (Guiding Bolt) | `{ "do": "condition", "when": "hit", "condition": "guided" }` |
| `mark` | `use` | Marks an enemy: each of your weapon hits on it does these `dice` more, of the hit's type or its own `damageType`; `spells: true`: spells that roll to attack too (D&D's Hex). In a spell it needs `concentration` and lasts while you keep it up; in a skill, until the enemy falls, and without dice it is only for damage with `if: "marked"` | `{ "do": "mark", "dice": "1d6" }` |
| `hide` | `use` | A check to hide: advantage for you, disadvantage against you. `target`: a fixed difficulty (D&D's Hide: 15). Each enemy looks for you before attacking: its `spot` against your roll; finding you ends it | `{ "do": "hide", "check": "sneak", "target": 15 }` |
| `armor` | `always` (skills) | `base` plus your modifiers in `stats` is your armor, when that is better than your class's (D&D's Unarmored Defense). `ac`: more armor on top of any (D&D's Defense) | `{ "do": "armor", "base": 10, "stats": ["dex", "wis"] }` |
| | `hurt` (`reaction` spells) | Raised by itself when it turns a hit into a miss, until your next turn (D&D's Shield) | `{ "do": "armor", "when": "hurt", "ac": 5 }` |
| `lessDamage` | `hurt` (`reaction` skills) | You take only this share of a hit (`takes`, D&D's Uncanny Dodge), or `dice`, `perLevel` and `stat` come off it (D&D's Deflect Attacks). `types`: only of these damage types or groups | `{ "do": "lessDamage", "takes": 0.5 }` |
| | with `sendsBack` | When nothing of the hit is left, extra damage included, its attacker makes the save `save` against 8 + the modifier of `dcStat` + proficiency, or takes `dice` (`byLevel` changes them) plus the modifier of `stat`, of the hit's type. `spends`: a skill that pays with one of its uses (without any left, nothing goes back); missing, it is free | `{ "do": "lessDamage", "dice": "1d10", "sendsBack": { "dice": "2d6", "byLevel": { "5": "2d8" }, "stat": "dex", "save": "dex", "dcStat": "wis", "spends": "flurry_of_blows" } }` |
| `roll` | `use` | One of: `gives: "advantage"` on your next attack this turn; or `dice`, a die kept for your next attack or save that fails by little enough; `byLevel` changes it (D&D's Bardic Inspiration) | `{ "do": "roll", "dice": "1d6", "byLevel": { "5": "1d8" } }` |
| | `always` (skills) | One of: `critFrom`, critical hits from this d20 on; `atLeast`, never roll under this in the checks your class is best at (not for enemies); or `gives: "advantage"` with `if: "pack"`, for enemies only, while another enemy stands and can act | `{ "do": "roll", "when": "always", "critFrom": 19 }` |
| | `hurt` (skills) | One of: `dice` that come off the attack roll of an enemy that hits (weapon or spell), as a `reaction`, only when that could make it miss and never off a critical hit (D&D's Cutting Words); or `gives: "disadvantage"` on its other attacks that turn | `{ "do": "roll", "when": "hurt", "dice": "1d6", "byLevel": { "5": "1d8" } }` |
| `moreAttacks` | `use` | More attacks this turn (`count`), on top of the action: with the weapon, or with `damage`, unarmed strikes with dice of their own, after the attacks of the action. With `damage`: `byLevel` changes the dice and `damageType` says their type (D&D's Martial Arts and Flurry of Blows) | `{ "do": "moreAttacks", "count": 1, "damage": "1d6", "byLevel": { "5": "1d8" } }` |
| | `always` (skills) | Attacks in one attack action | `{ "do": "moreAttacks", "when": "always", "perAction": 2 }` |
| | `hit` (skills) | Once per turn, after a weapon attack, hit or miss, one more at another enemy standing (D&D's Horde Breaker) | `{ "do": "moreAttacks", "when": "hit" }` |
| `moreActions` | `use` | One of: `count` more actions this turn; or `spell: "bonus"`, your next spell this turn that would take the action takes the bonus action; not with another spell that costs MP in the same turn (D&D's Quickened Spell) | `{ "do": "moreActions", "count": 1 }` |
| `shapeshift` | `use` (skills) | You take the armor and attack of an enemy of `data/enemies.json`, by the level it comes at, and cast nothing; using it again leaves the form for free. `perLevel`: temporary HP for each level (D&D's Wild Shape) | `{ "do": "shapeshift", "forms": { "2": "wolf", "5": "bear" }, "perLevel": 3 }` |
| `summon` | `use` | Enemies only: these enemies join the battle and act from the next round | `{ "do": "summon", "enemies": ["rat", "rat"] }` |

An older game with the kinds there were before (`extraDamage`, `aim`, `shove`…): `pnpm check-game` says how each is written now.

Damage on a hit lands in this order: with no `if`, then `marked`, `advantage`, `wounded`. Of the `oncePerTurn` ones, only the first of those
lands each turn. `moreDieEvery: 2` adds a die at levels 3, 5, 7…

Temporary HP go before your own, don't add up (the larger ones stay) and end with the battle.

### Uses

`uses` is a number, or one that grows: `{ "perLevel": 5 }` is that many per level, `{ "stat": "cha" }` the modifier of that stat,
and both add up; 1 at least (D&D's Bardic Inspiration: `{ "stat": "cha" }`). `sharesUses` names another skill: it spends that
one's uses instead of its own (D&D's Cutting Words spends Bardic Inspirations); the other one has `uses` and shares nobody's.
`spends` is how many it takes each time, `1` if missing (D&D's Quickened Spell: `2` sorcery points).

```json
"hunters_mark": { "classes": { "hunter": 1 }, "cost": "bonus",
  "effects": [{ "do": "mark", "dice": "1d6" }] },
```

A condition can be something good, or good and bad at once. D&D's barbarian, in `skills.json` and `conditions.json`:

```json
"rage": { "classes": { "barbarian": 1 }, "cost": "bonus", "uses": 1, "effects": [{ "do": "condition", "to": "self", "condition": "raging" }] },
"reckless_attack": { "classes": { "barbarian": 2 }, "cost": "free", "effects": [{ "do": "condition", "to": "self", "condition": "reckless" }] },
"frenzy": { "classes": { "barbarian": 3 }, "cost": "passive",
  "effects": [{ "do": "damage", "when": "hit", "if": "advantage", "while": "raging", "dice": "2d6", "oncePerTurn": true }] }
```

```json
"raging": { "damageBonus": 2, "resists": ["physical"] },
"reckless": { "ownAttacks": "advantage", "attacksAgainst": "advantage", "ends": ["ownTurn"] }
```

A condition like `reckless`, which only betters your attacks until your next turn, needs an attack left.

## Spells

A spell has what casting it takes, and in `effects` what it does: the same effects as [skills](#skills), in the same form.

```json
"fire_bolt": { "classes": { "wizard": 1 }, "cost": 0, "cantrip": true, "effects": [{ "do": "damage", "dice": "1d10", "damageType": "fire", "roll": "attack" }] },
"guiding_bolt": { "classes": { "cleric": 1 }, "cost": 2, "effects": [
  { "do": "damage", "dice": "4d6", "damageType": "radiant", "roll": "attack" },
  { "do": "condition", "when": "hit", "condition": "lit" }
] }
```

| Field | What it says | Example |
|---|---|---|
| `cost` | MP; `0` is free | `"cost": 2` |
| `hp` | HP it costs too: it can't be cast with that much HP or less | `"hp": 3` |
| `bonusAction` | Takes the hero's bonus action, so they can still attack or cast another | `"bonusAction": true` |
| `cantrip` | Grows at the levels of `rules.cantripLevels`: `true` is one more die (D&D's Fire Bolt), `"hits"` one more hit (Eldritch Blast) | `"cantrip": "hits"` |
| `concentration` | The hero keeps it up, one at a time: it ends when they cast another, lose a turn, or are hurt and fail the save, and takes its mark or condition with it (see below) | `"concentration": true` |
| `repeats` | With `concentration`: casting it again while it is up costs no MP (D&D's Call Lightning) | `"repeats": true` |
| `afterHit` | Cast right after a weapon hit of this turn, at the enemy it hit, with twice the dice after a critical: `"melee"` (not after a ranged one) or `"any"`. Needs a `damage` that doesn't roll to attack; not a `reaction`, and not for enemies (D&D's Divine Smite) | `"afterHit": "melee"` |
| `reaction` | Cast by itself, once until the hero's next turn: with `armor`, when it turns a hit into a miss (D&D's Shield); with an effect for an enemy, at the one that has just hurt them with an attack or a spell (Hellish Rebuke) | `"reaction": true` |

These effects are only for spells, or say something more in them:

| Effect | What it does | Example |
|---|---|---|
| `damage` with `when: "turnEnd"` | With `concentration`: it hurts each enemy at the end of that enemy's turn (D&D's Spirit Guardians) | `{ "do": "damage", "when": "turnEnd", "to": "enemies", "dice": "3d8", "save": "wis" }` |
| `mark` | With `concentration`: the hero's weapon hits on that enemy do `dice` more, of the hit's type or its own `damageType`; with `spells: true`, so do the spells that roll to attack (D&D's Hex and Hunter's Mark). Not for enemies | `{ "do": "mark", "dice": "1d6" }` |
| `armor` | With `reaction: true`: this much more armor until the hero's next turn | `{ "do": "armor", "ac": 5 }` |

Without `dcStat`, enemies save against the spell save DC of the hero.

The save that keeps a `concentration` spell up is in `rules.json`: `"concentration": { "save": "con" }`, against 10 or half of
the damage if that is more (30 at most). Without it, being hurt never ends one.

Spells learn the same way, with `classes`, and a class with a spell has MP. A spell can have no `classes`: only the enemies that list it, in their `spells` or in a
[mechanic](#mechanics), know it, like a skill without classes. `summon` is an effect only they can use:

```json
"raise_the_dead": { "cost": 0, "effects": [{ "do": "summon", "enemies": ["skeleton", "skeleton", "skeleton", "skeleton"] }] }
```

These enemies join the battle and act from the next round. The spell can't have `classes` (the checker says so). An enemy
casts it only from a mechanic, not from its `spells`. Its texts have `used` besides `name` and `description`: the line players read,
with `{enemy}` and `{enemies}`.

### Enemies that cast spells

An enemy lists the spells of `data/spells.json` it casts, and pays for them like a hero:

| Field of an enemy | What it is |
|---|---|
| `spells` | Ids of spells. Each action it casts the first ready one instead of attacking: enough `mp`, and not a `reaction`, one that only does something to its user, or one with `mark` or `afterHit` (the checker says so) |
| `mp` | What it pays them with. Without it, only free spells (cantrips) |
| `spellDc` | What the hero's save has to reach. Without it: `spellDcBase` of `rules.json` + its attack bonus |
| (caster level) | Not a field: cantrips and skills that grow with the level use its challenge rating, from `xpReward` as in D&D (200 XP is CR 1, 1800 is CR 5), and 1 below CR 1 |

An attack spell rolls its attack bonus against the hero's armor. A spell with a save asks the hero for one. A `condition` effect
puts it on the hero when they fail: with `asleep` (built in), they lose their turns, the same save at the start of each turn can
wake them, a hit wakes them, and they sleep three turns at most.

```json
"orc_mage": { …, "mp": 6, "spellDc": 12, "level": 2, "spells": ["spark", "lullaby"] },
```

### Good saves of a class

As in D&D, a hero's save is the modifier of that stat, plus proficiency in the saves their class is good at. A class says which
with `saves` (ids of `stats`; none if missing). In a game without stats the saves are `"dex"`, `"con"` and `"wis"`, and the
class's ability bonus stands in for the modifier:

```json
"knight": { …, "saves": ["con"] },
```

## Stats

`data/stats.json` lists the stats heroes and enemies have scores in, in the order they are shown, with a `name` and a `short`
name in the texts (`content.stats.str = { "name": "Strength", "short": "STR" }`). A game may leave the file out.

- A class gives the scores: `"stats": { "str": 16, "dex": 12, … }` (1–30, 10 if missing). A race adds to them: `{ "con": 2 }`.
- An enemy has its own scores and the saves it is good at: `"stats": { "dex": 15, "con": 12 }, "saves": ["dex"]`. Its save is
  the modifier, plus the proficiency of its challenge rating in its good saves.
- The modifier is D&D's: 10 and 11 add nothing, each 2 more add 1.
- A class's `mainStat` (like `"str"`) puts its modifier on weapon attacks, their damage and spells. It goes up by 2 at each level of
  `rules.statIncreases` (`[4, 8]`), up to 20. A class's `attackBonus` still adds to weapon attacks on top (a fighting style).
- A game without stats uses `rules.abilityBonus` instead: `[from this level, bonus]` pairs, for every class.
- `rules.statFor` says which stat does what: `{ "armor": "dex", "hp": "con", "initiative": "dex" }`. Its modifier goes on AC, on
  each level's HP (and resting) and on initiative. A class's `armorStatMax` caps what goes on AC (heavy armor: 0, medium: 2), and
  its `armor` is the armor before it (leather 11, Mage Armor 13). An enemy without `initiative` uses its DEX.
- A game without `statFor.hp` gives every hero `rules.conBonus` instead.
- A check's `stat` (`checks.json`: sneak `"dex"`, spot `"wis"`…) puts its modifier on the hero's roll. Who is good at it is said by
  classes and races: `"checks": { "sneak": "expert", "pick": "proficient" }` on a class or a race (a subrace's go over its race's, by
  check). Proficient adds the proficiency once, expert twice; the best of the hero's class and race counts. A check without a stat
  uses `rules.checkBonus`, `checkProficientBonus` (`checkBonus` if missing) and `checkExpertBonus` (+1 every `checkLevelsPerBonus`
  levels). The old `expert` on a check (the one class that is best at it) still works, and the checker warns to move it to the class.
  `sneak` and `spot` are optional: without `sneak` there is no "Sneak past" when meeting enemies; without `spot` an ambush is never a
  surprise.
- A check's `opposedBy` (sneak: `"spot"`) makes it go against the enemies there: 10 + the best of their bonuses in that check,
  their own `checks` (a goblin's `{ "sneak": 6 }`) or their score in its stat. Sneaking past, hiding in battle and spotting an
  ambush work this way; with no enemies it is the check's `target`.

## Conditions

What can happen to someone in battle (D&D's Prone, Poisoned, Charmed…), in `data/conditions.json`: one row per condition, its id
free (`poisoned`, or a game's own `burning`). The file is optional: a game without it has three built in, with the numbers below.
A condition is a set of pieces the engine knows, all optional:

| Piece | Value | Example |
|---|---|---|
| `attacksAgainst` | `"advantage"`, `"disadvantage"`, or `{ "melee": …, "ranged": … }` | Prone: `{ "melee": "advantage", "ranged": "disadvantage" }` |
| `ownAttacks` | `"advantage"` or `"disadvantage"` | Poisoned, Frightened |
| `damageBonus` | A whole number added to every hit of its weapon, or of its attacks | Raging: `2` |
| `attackStat` | A stat: its modifier, 1 at least, on your weapon attack rolls (heroes only) | D&D's Sacred Weapon: `"cha"` |
| `spellAttacks` | `"advantage"` or `"disadvantage"` on your spells that roll to attack (heroes only) | D&D's Innate Sorcery: `"advantage"` |
| `spellDc` | A whole number added to what others must reach to save from your spells (heroes only) | D&D's Innate Sorcery: `1` |
| `resists` | Damage types it takes less of while it lasts, like the `resists` of a race: a list, or percents by type. It goes before its own and they don't add up | Raging: `["physical"]` |
| `checks` | `"disadvantage"`: its sneak, spot and other checks | Poisoned |
| `saves` | `{ "<stat>": "disadvantage" or "fail" }` | Paralyzed: `{ "str": "fail", "dex": "fail" }` |
| `skipsTurn` | `true`: it loses its turns (no actions, no reactions) | Paralyzed, Asleep |
| `noReactions` | `true` | Incapacitated |
| `cantAttack` | `true`: it can act, but not attack (spells that don't attack still work) | Charmed |
| `cantFlee` | `true` | Grappled, Restrained |
| `meleeCrits` | `true`: hits up close are critical | Paralyzed |
| `hurts` | `{ "dice": "1d4", "damageType": "fire" }`: damage at the start of each of its turns (not D&D) | a game's Burning |
| `ends` | One or more of: `"ownTurn"` (at the start of its turn, unless the turn is lost), `"save"` (a save at each of its turns, against what caused it; 10 turns at most), `"damage"` (when hurt), `"attacked"` (after the next attack roll against it), `{ "turns": n }` | Prone: `["ownTurn"]` |

```json
{
  "prone": { "attacksAgainst": { "melee": "advantage", "ranged": "disadvantage" }, "ownAttacks": "disadvantage", "ends": ["ownTurn"] },
  "paralyzed": { "attacksAgainst": "advantage", "saves": { "str": "fail", "dex": "fail" }, "skipsTurn": true, "meleeCrits": true, "ends": ["save"] },
  "asleep": { "attacksAgainst": "advantage", "skipsTurn": true, "ends": ["damage", "save", { "turns": 3 }] }
}
```

Those three are the built-in ones. Once a game has the file, only its rows exist: keep them if anything names them.

Their texts go in `content.conditions.<id>`: `name` and `description`, and, optional, the battle lines with the blank `{target}`:
`gain` ("{target} is poisoned!"), `resist`, `stays`, `end`, and `hurts` (also `{damage}`). Without them the app says it with the
name ("Ada is no longer poisoned."); the built-in three have their own lines.

Advantage and disadvantage together cancel. What they do is `rules.advantage`: `{ "dice": 2 }` rolls that many d20 and keeps the best
or the worst (D&D's two, if missing), and `{ "bonus": 5 }` rolls one and adds or takes away that number; critical hits and sure misses
still look at the die alone. `words.rolls` says it to players with `{dice}` ("2d20") or `{bonus}`, whichever the rule has.

Where the conditions come from, each by its id:

- An enemy attack's `onHit`: `{ "condition": "prone", "save": "str", "dc": 11 }` (the wolf's Bite). It works on its `or` attacks
  too.
- A race's `"conditionImmunities": ["paralyzed"]`: its heroes never get them, from anything (Terminal Void's elves). An enemy's
  too: a wraith is never knocked prone, so Shove is refused.
- `"ranged": true` on a weapon or an enemy attack (bows, slings, javelins): from afar, for prone.
- The effect `condition` of a skill or a spell (see [Skills](#skills)): the Sleep spell's `"asleep"`, or a shove, `{ "do": "condition",
  "condition": "prone", "save": ["str", "dex"], "dcStat": "str" }`.

## Items

Everything a hero can find, buy or start with is in `data/items.json`. `type` says what it is, and what else it has.

A `potion` restores HP, MP or both. It can be drunk while something it restores isn't full.

A `throwable` is thrown at one enemy in battle, takes the action and is used up. It always lands (no attack roll); the enemy's
defenses still count. It has `damage` (dice) and, if the game has damage types, `damageType` (an id of `damageTypes`). It needs a
name and a description in the texts, like a potion, and it is sold, dropped or found like any item. Outside battle it can't be used.

```json
"elixir": { "type": "potion", "effect": { "hp": "2d4+2", "mp": "1d8" } },
"war_hammer": { "type": "weapon", "class": "warrior", "damage": "1d10", "bonus": 1 },
"holy_water": { "type": "throwable", "damage": "2d8", "damageType": "holy" },
```

| Field of a `weapon` | What it does |
|---|---|
| `damage` | Rolled on every hit |
| `class` | Only this class finds it or can buy it. Without it, every class |
| `bonus` | Added to attack and damage rolls |
| `crit` | The lowest d20 that is a critical hit |
| `spellBonus` | Added to spell attacks and to the save against the hero's spells |
| `damageType` | An id of `data/damageTypes.json`: what kind of damage it does (skills' extra damage on its hits too) |

In `data/game.json`, `shopItems` has the price of each item on sale, and `sellValues` what a weapon that is never on sale is worth.
A weapon in neither can't be sold. The shop never offers a weapon worse than one the hero has, unless it deals another damage type (a holy one against the
undead). In the texts, a weapon only needs its `name`.

### What new heroes carry

A new hero holds the starter weapon of their class (`starterWeapons` in `data/game.json`, needed for every class) and carries:

- `starterPotions` of `potionItem` (both in `data/game.json`): the same for every hero. Optional: 0 or missing, none.
- The `startingItems` of their class and of their race (`data/classes.json`, `data/races.json`): item id → how many, a whole
  number from 1. A subrace's go on top of its race's (the same item: the subrace's count). Weapons go with the spare ones, the
  rest in the bag.

```json
{ "rogue": { "startingItems": { "holy_water": 1, "dagger": 1 } } }
```

## Damage types

Optional. A game without them works as always: nothing is weak to anything.

`data/damageTypes.json` lists the kinds of damage, one row each. A row is empty (`{}`) or says its group; its name goes in
`content.damageTypes.<id>` of every language, as a plain text (`"fire": "Fire"`) or with a description (see [Texts](#texts)).

```json
{ "slashing": {}, "fire": {}, "holy": {} }
```

A type can be in a group, another row that others name with `of` (one level: a group is in none). A group deals no damage
itself (`check-game` says so when something does): it sorts the types, and `weak`, `resists`, `immune`, `absorbs` and
`stoppedBy` can name it to cover all its types. A type's own entry, in `weak` or in `resists`, replaces all its group's:
`"resists": { "physical": 30, "slashing": 50 }` takes half the slashing and 30% less piercing, and `"weak": { "radiant": 150 }`
with `"resists": { "magical": 35 }` takes 250% of the radiant. `"weak": { "radiant": 0 }` is plain radiant damage, whatever its
group says.

```json
{ "physical": {}, "slashing": { "of": "physical" }, "piercing": { "of": "physical" }, "magical": {}, "fire": { "of": "magical" } }
```

Put a `damageType` on what hurts: a weapon (`data/items.json`), a `damage` effect of a skill or a spell and an enemy's
`attack` (`"attack": { "bonus": 4, "damage": "1d8", "count": 1, "damageType": "slashing" }`). A hit with none is plain damage, which
nobody resists. `check-game` warns about a damage spell without a type. The app shows the type next to the weapon's and the spell's dice.

A hit can deal more than one type: `extraDamage` on a weapon, a throwable, a `damage` effect or an attack (its `or` ones too)
lists more damage that comes with it, each part with its dice and a type (not a group). With `against`, a list of ids of
`data/enemyTypes.json`, a part only comes against enemies of those types (D&D's Divine Smite:
`{ "damage": "1d8", "damageType": "radiant", "against": ["fiend", "undead"] }`); never against the hero.

```json
"leafblade": { "type": "weapon", "damage": "1d8", "damageType": "slashing", "extraDamage": [{ "damage": "1d4", "damageType": "nature" }] }
```

Each part is rolled only when the hit lands, twice its dice on a critical, and halved with the rest when the target saves
or a reaction softens the blow. It meets the defenses of its own type: a foe that resists slashing takes all the nature. The
battle says each part on a line of its own; the app shows them after the weapon's and the spell's dice ("1d8 slashing + 1d4 nature").

`data/enemyTypes.json` (optional too) lists kinds of enemies (undead, beast…). An enemy says which with `type`; its name goes in
`content.enemyTypes.<id>`. A type and an enemy can both have these lists of damage type ids (the enemy's own are added to its type's):

| Field | What it does |
|---|---|
| `weak` | Takes more: a list, `rules.damage.weak` times the damage; a table, that percent more |
| `resists` | Takes less: a list, `rules.damage.resists` times the damage; a table, that percent less |
| `immune` | Takes none |
| `absorbs` | Heals that much instead |

`weak` and `resists` can say how much by type, in whole percents: `"resists": { "dark": 20 }` takes a fifth less dark damage
(1 to 100), `"weak": { "fire": 50 }` half again more fire (1 or more). A list keeps the rule's numbers for each of its types.

```json
"dark_elf": { "of": "elf", "resists": { "dark": 20 } }
```

When an enemy and its type both say how much for the same type, the enemy's own says; so does a subrace over its race (the other
types of the race's list keep the rule's numbers). Weak and resists on the same type multiply (150% × 80% = 120%), so the rule's
double and half cancel out. Absorbs beats immune, which beats the rest. [Races](#races) can have them too, for the hero.

Only in an enemy type:

| Field | What it does |
|---|---|
| `healing` | How much of any healing its enemies get: `0.5` is half, `-1` makes healing hurt them (`1` if missing). It counts for the enemy's own heals and for drain |
| `sleepless` | Its enemies never fall asleep (an enemy can say it too) |
| `regeneratesMp` | Share of the `mp` they started with that its enemies get back at the start of each of their turns: `0.05` is 5%, 1 MP at least (an enemy can say it too, and its own replaces it) |

Only in an enemy: `stoppedBy`, a list of damage types that stop its `regenerates` for its next turn (it was `fire: true` on spells):

```json
"troll": { "type": "giant", "weak": ["fire"], "regenerates": 15, "stoppedBy": ["fire"] }
```

`rules.json` says how much a list does: `"damage": { "weak": 2, "resists": 0.5 }` (D&D's, if missing). `weak` is 1 or more; `resists` from 0 to 1.

In `look.json`, `damageElements` gives each damage type its sound and color (see [Pictures](#pictures-elements-sounds-and-credits)).

## What enemies leave

`drops`: when the enemy falls, each one is tried on its own. `chance` goes from 0 to 1 (always).

```json
"goblin": { …, "drops": [{ "item": "potion", "chance": 0.25 }, { "item": "axe", "chance": 0.05 }] },
```

A weapon of another class, or one the hero already has, never drops: a boss can have one for each class, all with `"chance": 1`.
The weapon of a boss is told with `boss.loot` of the story; the rest, with the app's own words.

## Where enemies show up

An area's `groups` bring enemies to every room of its scenarios. `scenarios` on an enemy keeps it to some of them:

```json
"skeleton": { …, "scenarios": ["null_cathedral"] },
```

A group comes to a room only if all of its enemies may come to that room's scenario. Without `scenarios` (or with an empty list), an
enemy comes to every scenario of its areas. A room where no group may come has no battles, also while camping. `check-game` warns about
a scenario outside the enemy's areas, and about a group that no scenario takes. Bosses wait in their room: this is not for them.

A boss waits in one room only (`"boss"` of that room in `rooms.json`): beaten once, it is gone for that hero, so a second room would
never have it. `check-game` says so. To meet it again somewhere else, add a new enemy with the same numbers (or weaker ones), without
`boss`, and put it in groups like any other.

A boss always fights and nobody gets past its room without beating it, so a boss room on the way is a gate. Only the last boss
(`"final": true`, a boss too, one per game) ends the story: the `boss.intro` and `boss.ending` texts and the title are for it.

## Room features

A row of `features`, placed in a room with `feature`. `check` is an id of `checks` (the rules also need `sneak` and `spot`).
`orChecks` lists other checks that try it too: each is its own option, and the hero picks one (force a chest with STR, or pick its lock
with DEX). Their option words go in `options` of the feature's texts, by check id. `retry` allows another try after failing. `hurt` makes a failure cost that die once every two levels, never killing.

| Reward | What it gives | Example |
|---|---|---|
| `loot` | A d20: `itemFrom` or more is the item, else gold | `{ "do": "loot", "item": "potion", "itemFrom": 11, "gold": "5d6+10" }` |
| `mana` | MP: this die once every two levels | `{ "do": "mana", "sides": 8, "only": "casters" }` |
| `xp` | This share of the XP to the next level | `{ "do": "xp", "share": 0.33, "only": "others" }` |

`only` gives a reward just to `"casters"` (the classes with spells) or to the `"others"`.

```json
"chest": { "check": "force", "orChecks": ["pick"], "retry": true, "hurt": { "sides": 4 }, "rewards": [{ "do": "loot", "item": "potion", "itemFrom": 11, "gold": "5d6+10" }] },
```

The game's texts need the words of every feature (`content.features`): `check-game` says which ones are missing.

## Saves of replaced enemies and rooms

`renamedEnemies` in `data/game.json` (old id → new id): saved heroes who beat the old one count the new one.
`renamedRooms`, the same for rooms: heroes saved in the old one wake up in the new one. Without it, they go back to the start room.

## Skills of enemies

An enemy lists ids of `data/skills.json` in its `skills`, the same table as heroes. On its turn it uses each one as soon as it can,
in its order (uses left, HP under `below`, more HP than `hp`, the part of its turn free): one action and one bonus action per turn,
like heroes. Then it attacks with the actions left.

Skills and spells can also be triggered by a condition, with no need of their cost: see [Mechanics](#mechanics).

What enemies can use for now: `summon` (only enemies: these enemies join the battle and act from the next round), `damage`,
`moreActions` with `count`, `heal` (`perLevel` counts its caster level, from its challenge rating) and, as passives on its attacks, `moreAttacks` with `perAction`, `roll` with `critFrom`, `damage` on a `hit` with
`if: "wounded"`, and `roll` with `if: "pack"` (only enemies, like the SRD's Pack Tactics: advantage on its attacks while another enemy of the battle
stands and can act; asleep or paralyzed ones don't count, prone ones do). `condition` too, on the hero, or on itself as soon as it doesn't have it, and `hide` (the SRD goblin's Nimble Escape): a
skill with only `hide` waits until the enemy has attacked, then it rolls its check against its `target` (or 10 + the hero's
opposing one); hidden, the hero attacks it with disadvantage and its next attack has advantage. Before attacking it, the hero looks
for it: their `spot` against its roll; finding it ends the hiding. The checker says which effects an enemy can't use yet.

```json
"toll_the_bell": { "cost": "action", "uses": 1, "below": 0.5, "effects": [{ "do": "summon", "enemies": ["drowned", "drowned"] }] }
```

```json
"sexton": { …, "boss": true, "skills": ["toll_the_bell"] },
"orc": { …, "skills": ["action_surge"] },
```

Its texts are in `content.skills`: `name`, `description`, and for a `summon`, `used`: the line players read.

`boss: true` is apart: beating it ends the story.

## Mechanics

An enemy can have `mechanics`: when a condition holds, it casts a spell or uses a skill without paying for it (no MP, no HP, no
uses of the skill). Like the phases of a boss in other games.

```json
"wight": { …, "boss": true, "mechanics": [{ "when": { "hpBelow": 0.5 }, "cast": "raise_the_dead", "cost": "action" }] }
```

| Field | What it is |
|---|---|
| `when` | The condition: an object where every field has to hold |
| `cast` / `use` | An id of `spells` / of `skills`. One of the two |
| `uses` | Times in one battle; `1` if missing |
| `cost` | What it takes from the enemy's turn: `"free"` (default), `"bonus"` or `"action"` |
| `pays` | `true`: it uses the spell or skill for real: it pays its MP, HP and the part of the turn the spell (an action) or the skill says, and `cost` is ignored. It only fires, and only counts a use, when it can pay |

Conditions (more will come, one by one):

| `when` | Holds when |
|---|---|
| `hpBelow` | Its HP is at this share of its max or less (`0.5` is half) |
| `fromRound` | The battle is at this round or later (the first is `1`) |
| `alone` | `true`: every other enemy has fallen |
| `mpAtLeast` | It has at least this much MP |

When: at the start of the enemy's turn, before its skills, spells and attack, each mechanic whose condition holds and has uses left,
in order. It fires even if the enemy has no action left, and then takes what is left of the turn: the Wight above raises the dead
instead of attacking, once, the turn it goes below half its HP. The checker explains what a mechanic gets wrong (unknown fields,
shares, references, both `cast` and `use`…). Reactions and spells on itself (other than `summon` ones) don't work for enemies yet.

## Races

Optional. With a `data/races.json`, the player picks one before the gender and the class; without it, nobody is asked.
A race adds to the numbers of the class. It can have any of these, or none:

| Field | What it adds |
|---|---|
| `hpPerLevel` | Max HP for every level |
| `mpPerLevel` | Max MP for every level, only for classes with spells |
| `initiative` | To the initiative roll |
| `armor` | To AC |
| `attackBonus` | To weapon attack rolls (not to damage) |
| `weak`, `resists`, `immune`, `absorbs` | Lists of damage type ids, as in an [enemy type](#damage-types): what the attacks and spells of enemies do to the hero |
| `healing` | How much of any healing the hero gets, above 0: `0.5` is half (`1` if missing) |
| `mpRegen` | The same for MP got back (potions, rest, places), 0 or more: `0` is none (`1` if missing) |
| `regeneratesHp`, `regeneratesMp` | Share of their max HP, or MP, that the hero gets back at the start of each of their turns in battle: `0.05` is 5%, 1 at least. `healing` and `mpRegen` don't change it |
| `spellSaves` | To the hero's saves against enemies' spells |
| `magicResistance` | `true`: those saves roll with advantage |
| `playable` | `false`: no hero can be of it, only enemies (missing: playable). Not the `defaultRace` |
| `conditionImmunities` | Conditions its heroes never get (ids of [`conditions`](#conditions)) |
| `startingItems` | What its new heroes carry, on top of their class's ([what new heroes carry](#what-new-heroes-carry)) |

```json
{ "human": {}, "dwarf": { "hpPerLevel": 1 } }
```

`defaultRace` (in `data/game.json`) is needed with races: heroes saved before the game had them get it. If people already play, make it one that adds
nothing. The names go in `content.races` of the texts, the portraits (optional, square, transparent) in `pictures/races/`, and the text of the screen in `words.ui.lines.raceStory`.

### Subraces

A race with `"of"` is a subrace of another one: the player picks the race, then which of its subraces (the screen's text is
`words.ui.lines.subraceStory`). A subrace is its race with its own fields on top: numbers replace the race's, `stats` go by
stat, the lists add to the race's, and `magicResistance` in either counts. One level only: a subrace's race has no `of`.
`playable` is each one's own: an unplayable race can have playable subraces (players still pick it, then one of those),
and a race whose subraces are all unplayable is picked as it is.

```json
{ "elf": { "initiative": 1, "stats": { "dex": 2 } }, "wood_elf": { "of": "elf", "stats": { "wis": 1 } }, "dark_elf": { "of": "elf", "resists": ["necrotic"] } }
```

A race with subraces can't be picked as it is, nor be `defaultRace`. Each subrace has its own name in `content.races` ("Wood
Elf"); without a portrait of its own, it shows its race's.

## Genders

Optional, like races. With a `data/genders.json`, the player picks one right before the class. It changes names and portraits, no numbers.

```json
{ "female": {}, "male": {} }
```

`defaultGender` (in `data/game.json`) is needed with genders: heroes saved before the game had them get it. The names go in `content.genders`, and
the text of the screen in `words.ui.lines.genderStory`. If classes, races or titles have another name in a language, say only those:

```json
"byGender": { "female": { "classes": { "mage": "Maga" }, "races": { "elf": "Elfa" } } }
```

Portraits are found by race and gender (`pictures/races/elf_female.webp`), or by race if one is enough for all (`pictures/races/elf.webp`).

## Names

Optional. `data/names.json` is a dictionary of names for characters the game makes up (NPCs and sparring opponents use it). By
race, then by gender, then a list; `any` at each level stands for the rest:

```json
{ "elf": { "female": ["Aelin"], "male": ["Thalion"], "any": ["Sylas"] }, "any": { "any": ["Robin"] } }
```

A name is picked from the race's list for the gender plus the race's `any`. If both are empty, a subrace uses its race's, and then
`any.<gender>` plus `any.any` do. With none at all there is no name. Keys are ids of `races` and `genders`; names are not translated.
The studio has a **Names** page for it.

## NPCs

Optional. `data/npcs.json`: people who stand in a room and talk. One row each, in the order they are listed in the room:

```json
{ "clerk": { "room": "headmaster_s_office", "race": "elf", "gender": "female", "class": "mage", "gives": [{ "do": "xp", "share": 0.1 }] } }
```

- `room` (needed): where it stands. A room may have several. In it, the menu has one option per NPC: "Talk to <name>" (also typed).
- `race`, `gender`, `class` (optional): what it is. The race and gender choose its name from [`names`](#names).
- `gives` (optional): rewards like the ones of a [room feature](#room-features) (`loot`, `mana`, `xp`), given the first time the hero talks to it (the save remembers who gave).
- `shop` (optional): ids of the items it sells, at the usual prices (each needs one in `shopItems`). If any NPC in the game has a `shop`, the shop is only in the rooms where such an NPC stands (the menu shows "Trade with <name>" there, and buying or selling elsewhere fails); several shop NPCs in a room sell the union of their lists. With none, the shop stays everywhere and sells all of `shopItems`. An item no NPC sells can never be bought (the checker warns).
- Texts: `content.npcs.<id>` = `{ "name"?, "description"?, "lines"? }`. `lines`: what it says, one picked at random each time. Without `name`, the dictionary
  names it once from its id (so it never changes), else it shows as its race and class, else its id. The words of what it gives are the app's.
- Picture: `pictures/npcs/<id>.webp`, optional, a square portrait (the web app doesn't show it yet).

## Sparring

Optional. A room with `spar` in `rooms.json` lets the hero fight another hero, made up for each fight (the menu shows "Spar", also typed):

```json
"sparring_arena": { …, "spar": { "levels": [-1, 1], "onLoss": "keep", "xpShare": 0.1 } }
```

- `levels` (default `[0, 0]`): the opponent's level compared with the hero's, from the lowest to the highest, both included. The result stays between 1 and `rules.maxLevel`.
- `onLoss` (default `"keep"`): `"keep"` ends the fight at 0 HP, the hero stays in the room and keeps gold and items; `"respawn"` is a normal defeat (wake up at the respawn room, lose part of the gold).
- The hero goes into a practice fight with full HP and MP, and comes out of it (won or kept) with full HP and MP again.
- `xpShare` (default 0.1): a win gives this share of the XP the hero needs for their next level (nothing at the last one). No gold, no drops, and it is not a defeated enemy for titles. Fleeing works as in any battle.
- The opponent is picked with the battle's RNG (the same seed, the same fight): a race a hero could choose (a subrace where the race has some), a class, a gender if the game has them, and a name from [`names`](#names) (without one, the game shows its race and class: "Elf Mage"). It is built like a hero of that level: HP, AC, attack and damage with the class's starter weapon, scores, saves, the race's defenses, and the skills and spells its class knows then that enemies can use (the blocks enemies can use, no reactions like a shield, and no spells with `marks` or `afterHit`). It needs at least one class (the checker says so).
- It shows the portrait of its race (and gender) or, without one, of its class, from `pictures/races/` or `pictures/classes/`.
- The studio has a "Sparring here" switch in the room's panel and dialog, with these fields.

## How a game looks and sounds

Everything a player sees or hears that belongs to one game is in `look.json`, `texts/` and `pictures/`. The app has the texts, sounds and
layout every game shares.

### Name, colors, font and icons

In `look.json`:

```json
"id": "terminal-void",
"name": "Terminal Void",
"shortName": "Terminal Void",
"description": "A text RPG inside a dead computer. Works without internet.",
"colors": { "bg": "#0b0f0c", "fg": "#b6f5c0", "dim": "#789c80", "accent": "#5dff7a", "good": "#5dff7a", "bad": "#ff5d6c", "warn": "#ffd65d", "story": "#8fd3ff", "dice": "#c4a7e7" },
"font": { "family": "Departure Mono", "file": "fonts/DepartureMono-Regular.woff2" },
"icons": { "page": { "src": "icons/icon-192.png", "type": "image/png" }, "app": [{ "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" }] }
```

- `id` names the saves and the offline cache: never change it once people play.
- The files of `font` and `icons` are in `public/`. `font` is optional: without it, the system's monospace.

### Texts

A game offers the languages it has a file for, among the ones the app knows (`texts/en.json`, `texts/es.json`). `defaultLang` in
`look.json` must be one of them. With only one, Settings hides the language option.

| Part | What goes there |
|---|---|
| `content` | Names and descriptions of everything in `data/`, by table and id. |
| `story` | The lines that tell this game's story: exploring, the boss, the ending, camping |
| `words` | The app's texts that name this world: the title, the questions before a new hero, the update |

An enemy's text is its name (`"goblin": "Goblin"`), or its name and what players read about it in battle when they tap its name:
`"goblin": { "name": "Goblin", "description": "Small fey. It fights with Scimitar or Shortbow." }`. Damage types and enemy types
can say what they are the same way (`"fire": { "name": "Fire", "description": "Flames, unbearable heat." }`); the studio shows it.

What comes from D&D in the studio brings these texts: descriptions, the battle lines of conditions, the hit line of each attack.
They are plain, made from what each thing does: rewrite them in your game's voice.

Some lines have blanks the game fills: `"The {enemy} rises!"`. Each one can use these:

| Line | Blanks |
|---|---|
| `spells.*.description` | `{dice}`, and from its row: `{hits}`, `{targets}` (its `maxTargets`), `{cost}`, `{ac}` (of its `armor`), `{summons}` (how many join), `{drain}` (the `share` of its `heal`, a percent), `{extra}` (the dice of its `mark`) |
| `skills.*.description` | From its effects: `{dice}`, `{hits}`, `{targets}`, `{drain}`, `{roll}` (`critFrom` or `atLeast`), `{target}`, `{count}` (or its `perAction`), `{summons}` (how many join), `{takes}` (a percent), `{every}` (its `moreDieEvery`: levels per extra die), `{perLevel}` (of an effect, or of its `uses`), `{upTo}` (a percent), `{base}` (of its `armor`). If two effects have one, the first; without `dice`, `{dice}` is the `damage` of `moreAttacks`. From its row: `{uses}` (per battle, only when it is a plain number), `{spends}`, `{below}` (a percent). `{saves}`: the stats the enemy can save with ("STR or DEX"). `{advantage}`, `{disadvantage}`: what `words.rolls` says they are, written once for all the skills |
| `items.*.description` | From its row: `{hp}`, `{mp}` (of its `effect`), `{damage}`, and `{weak}` if it does damage: how many times it hurts what is weak to it (from `rules.json`) |
| `conditions.*.description` | From its row: `{turns}` (how many it lasts at most), `{dice}` (of its `hurts`), `{spellDc}` |
| `words.ui.lines.reactionsDetail` | `{cost}`: the MP of the first reaction spell |
| `features.*.detail` | `{percent}`, `{hp}` (what a failure can cost), `{mana}` (the hero uses magic) |
| `features.*.fail` | `{damage}` |
| `features.*.loot` | `gold`: `{gold}`, `{total}`. `item`: `{item}` |
| `features.*.mana.gained`, `features.*.xp.gained` | `{mp}`, `{xp}` |
| `skills.*.used` | `{enemy}`, `{skill}`, `{enemies}` |
| `attacks.*.used` | `{enemy}`, `{target}`, `{damage}`: what a hit of that attack says, in place of the app's line (`"bite": { "name": "Bite", "used": "{enemy} bites {target}: {damage} damage." }`) |
| `boss.appears`, `boss.loot`, `boss.ending.3` | `{enemy}`, `{weapon}`, `{hero}` |
| `firstSpeed.sample` | `{speed}` |
| `update.steps` | `{hero}`: that step is left out while there is no hero |

`{mana ? MP : XP}` writes the first word if it is so, else the second. `check-game` says which blanks nothing fills.
Write these blanks, not the numbers: when `data/` changes, the text does too.

### Pictures, elements, sounds and credits

| Part | Where | Notes |
|---|---|---|
| Area | `pictures/areas/boot_sector.webp` | In `look.json`, `"pictures": { "areas": { "boot_sector": { "focus": "68% 50%" } } }`: what stays in view on a phone (a CSS `object-position`; the center without it) |
| Scenario | `pictures/scenarios/sewers.webp` | The same as an area, and optional: while the hero is in one of its rooms it is the background instead of its area's |
| Screen | `pictures/screens/title.webp` | The same, and optional: the background of that screen of the app, over the place's (on `menu`, the explore screen, the place's comes first). Ids: `title`, `name`, `race`, `subrace`, `gender`, `class`, `heroes`, `deleteHero`, `confirmDelete`, `menu`, `character`, `skills`, `spells`, `inventory`, `shop`, `map`, `bought`, `log`, `credits`, `help`, `textSpeed`, `autoSave`, `settings`, `diceDetails`. Battles show the place's |
| Enemy | `pictures/enemies/slime.webp` | `"enemies": { "slime": { "height": 0.55 } }`: next to the tallest one (1) |
| Race | `pictures/races/dwarf.webp`, or `dwarf_female.webp` in a game with genders | Square and transparent |
| Class | `pictures/classes/mage.webp`, or `mage_female.webp` in a game with genders | The same. Shown while picking the class and, without portraits of races, on the character sheet |
| Item | `pictures/items/potion.webp`, `pictures/items/sword.webp` | The same. Shown in the shop and in the bag. Each one is optional |
| Skill, spell | `pictures/skills/second_wind.webp`, `pictures/spells/fireball.webp` | The same. Shown beside it in the battle menu. Each one is optional |
| NPC | `pictures/npcs/clerk.webp` | Square portrait. Optional |
| Damage type, enemy type, condition | `pictures/damageTypes/fire.webp`, `pictures/enemyTypes/undead.webp`, `pictures/conditions/prone.webp` | The same. Only the studio shows them for now. Optional |
| Element | `"damageElements": { "fire": "fire", "slashing": "force" }` | By damage type: `fire`, `cold`, `force`, `dark`, `lightning` or `holy`. The sound and color of the spells that deal it. A spell with no damage type (or a type with no element) is `force` |
| Sound | `"sounds": { "hit": [{ "frequency": 190, "durationMs": 25, "gain": 0.12, "waveform": "square", "delayMs": 0, "releaseMs": 60 }] }` | Optional. Replaces a standard sound, on the same volume |
| Credits | `"credits": ["…"]` | Same text in every language |

Pictures can be `.webp`, `.png`, `.svg`, `.jpg`, `.gif` or `.avif`.

### Battle menu order

Optional. A class's `battleOrder` (in `look.json`) says which options of its battle menu go first; the rest follow in the usual
order, so none disappears. Classes without an entry keep it: `attack`, `skills`, `spells`, `potions`, `flee`, `reactions`,
`endTurn`.

```json
"battleOrder": { "mage": ["spells", "attack"] }
```

### Only in camp, and auto-save

Optional, both in `look.json`:

```json
"campOnly": ["character", "inventory", "log", "save"],
"autoSave": true
```

- `campOnly`: any of those four, that are then not in the game menu. Without it, they are both in the game menu and in camp.
- `autoSave`: the game saves itself after each battle. `false` also asks new players, with "No" first; without it, it starts off and
  nobody is asked. Players can always change it in Settings.

### The name of a new hero

Optional, in `look.json`: `"nameLast": true` asks it after the race, the gender and the class. Without it, it is the first thing asked.

### Option icons

Optional. `options` (in `look.json`) says how each option of the menus is shown: `"text"`, `"both"` (icon and text) or `"icon"` (a small
button with only the icon). Without it, everything is text.

```json
"options": {
  "default": "both",
  "save": "icon",
  "camp": { "icon": ["................", "…15 more rows"] },
  "log": { "show": "icon" },
  "walk": { "wide": true }
}
```

The options are `walk`, `leave` (walk to another area), `boss` (walk to a boss the hero knows is there), `search` (what there is to try
in a room), `camp`, `rest`, `map`, `character`, `inventory`, `shop`, `log`, `help`, `save`, `mainMenu`, `back`, `continue`, `newGame`,
`heroes`, `delete`, `settings`, `credits`, `attack`, `skills`, `spells`, `potion`, `flee`, `sneak` and `endTurn`.

- `default` is for the ones not listed. `wide` is, on a phone, a button as wide as the list.
- `icon` is your own drawing: 16 texts of 16 characters: `#` is painted in the color of the text, `.` is not. The engine's are in
  `apps/web/src/shared/lib/icons/constants.ts`.
- Options with only an icon go to the end of the list, together in one row. With a mouse the name of the highlighted one is written
  under them, but a phone has no way to show it: use `"icon"` for drawings everybody knows.
- `walk`, `leave`, `boss`, `search`, `attack` and `potion` need their text, because it changes: the check says so.
- An option with an explanation under it keeps its text.
