# How to write skills and spells

A skill or a spell is what it costs and a list of `effects`. Each effect says **what** it does (`do`), **when** (`when`) and **who** it is
for (`to`). Only what is written here exists: another field, value or id is a mistake, and nothing reads free text.

Steps: write the row, write its `name` and `description` in each file of `texts/` (`content.skills.<id>` or `content.spells.<id>`), and check
the game. The checker says what is wrong, where, and how to fix it.

## Skills

In `data/skills.json`, by id.

| Field | Value | What it does |
|---|---|---|
| `classes` | like `{ "wizard": 1, "bard": 3 }` | The classes that learn it, each with its level. Without it, only the enemies that list it know it. |
| `cost` (always) | `"action"` or `"bonus"` or `"free"` or `"passive"` or `"reaction"` | What it takes. `passive` and `reaction` work by themselves, and need an effect with a `when` other than `use`. |
| `uses` | `2`, or `{ "perLevel": 5 }`, or `{ "stat": "cha" }` | Times per battle: a number, or `perLevel` for each level plus the modifier of `stat`. No limit without it. |
| `sharesUses` | a skill | It spends the uses of this other skill, not its own. Not with `uses`. |
| `spends` | a whole number, 1 or more | How many uses it takes each time; 1 without it. |
| `below` | above 0, up to 1 (`0.5` is half) | Only at this share of its user's HP or less. |
| `hp` | a whole number, 1 or more | HP its user pays. It can't be used with that much or less. |
| `effects` (always) | a list of effects | What it does, in order. |

```json
"second_wind": { "classes": { "fighter": 1 }, "cost": "bonus", "uses": 2, "effects": [{ "do": "heal", "dice": "1d10", "perLevel": 1 }] }
```

## Spells

In `data/spells.json`, by id.

| Field | Value | What it does |
|---|---|---|
| `classes` | like `{ "wizard": 1, "bard": 3 }` | The classes that learn it, each with its level. Without it, only the enemies that list it know it. |
| `cost` (always) | a whole number, 0 or more | MP. `0` is free. |
| `hp` | a whole number, 1 or more | HP its user pays. It can't be used with that much or less. |
| `cantrip` | `true` or `"hits"` | It grows with the level: `true`, one more die; `"hits"`, one more hit. |
| `bonusAction` | `true` | It takes the bonus action, not the action. Not with `reaction`. |
| `reaction` | `true` | Cast by itself: with `armor`, when that turns a hit into a miss; with an effect for an enemy, at the one that has just hurt the hero. |
| `concentration` | `true` | The hero keeps it up, one at a time, until they cast another, lose a turn, or are hurt and fail a save. What it left goes with it. |
| `repeats` | `true` | While it is up, casting it again costs no MP. Needs `concentration`. |
| `afterHit` | `"melee"` or `"any"` | Cast right after a weapon hit of this turn, at the enemy it hit; twice the dice after a critical. `melee`: not after a ranged one. Not with `reaction`. |
| `effects` (always) | a list of effects | What it does, in order. |

```json
"fireball": { "classes": { "wizard": 5 }, "cost": 5, "effects": [{ "do": "damage", "to": "enemies", "dice": "8d6", "damageType": "fire", "save": "dex" }] }
```

## Who an effect is for: `to`

| `to` | Who |
|---|---|
| `self` | Its user |
| `ally` | Its user, or somebody on their side (only the hero, for now) |
| `enemy` | One enemy of its user; the player picks it |
| `enemies` | Every enemy of its user |
| `all` | Everyone in the battle, its user too |

With effects for `ally` and others for `enemy`, the player picks anyone, and only what is for the one they picked happens.

## When it happens: `when`

| `when` | The moment |
|---|---|
| `use` | The skill or the spell is used |
| `always` | All the time |
| `hit` | An attack of its user hits; for `heal`, `condition` and `runAway`, the `damage` of the same skill or spell lands |
| `miss` | An attack of its user misses |
| `hurt` | An enemy hits its user |
| `kill` | An enemy falls |
| `turnEnd` | The end of each enemy's turn, while the hero keeps the spell up |

All but `use` work by themselves. The effects of `use` happen in order, and one doesn't wait for another: if an enemy saves from the
damage, the hero still gets the healing. Only the ones with `hit` depend on the damage. An effect of a `reaction` spell that answers a hit is
one of `use` too, for the enemy that hurt the hero.

The hero has one reaction until their next turn, for skills and spells together, and it goes off by itself.

## Enemies

An enemy has the skills and the spells it lists, in `skills` and `spells` of its row in `data/enemies.json`. `cost`, `uses`, `below`, `stat`
and `dcStat` work the same for it, with its own stats. For an enemy, `enemy` and `enemies` are the hero. It can't have what says "only for
heroes", nor reactions.

## What it does: `do`

### `damage`

**`"when": "use"`**, or without `when`. Hurts. How much: `dice`, `perLevel`, `stat`, or several of them.
For (`to`): `"enemy"` (without it), `"enemies"`, `"all"`.

| Field | Value | What it does |
|---|---|---|
| `dice` | dice, like `"2d6"` or `"1d8+2"` | The dice it rolls. |
| `byLevel` | by level, like `{ "5": "2d8" }` | Other dice from a level on, in place of `dice`. Needs `dice`. |
| `perLevel` | a whole number, 0 or more | This much more for each level of its user. |
| `stat` | a stat, or `"main"` (the main one of the hero's class) | Adds the modifier of this stat. |
| `damageType` | a damage type | Its damage type. Without it, nothing is weak to it or resists it. |
| `roll` | `"attack"` | It rolls a d20 against their armor. Without `roll` or `save` it always lands. Not with `save`. Only with `to`: `"enemy"` or `"enemies"`. |
| `save` | a save | They save for half of the damage. |
| `dcStat` | a stat, or `"main"` (the main one of the hero's class) | The save is against 8 + the modifier of this stat + proficiency. Without it, against the save DC of its user's spells. Needs `save`. |
| `onSave` | `"none"` | A save leaves nothing of it, not half. Needs `save`. |
| `hits` | a whole number, 1 or more | It hits this many times; with one enemy to pick, the player picks one for each hit. Not with `save`. |
| `maxTargets` | a whole number, 1 or more | This many at most. Only with `to`: `"enemies"`. |
| `extraDamage` | like `[{ "damage": "1d6", "damageType": "fire", "against": ["undead"] }]` | More damage of other types with each hit. `against`: only on these types of enemy. |

At least one of `dice`, `perLevel`, `stat`.

```json
{ "do": "damage", "dice": "8d6", "to": "enemies", "damageType": "fire", "save": "dex" }
```

**`"when": "turnEnd"`** (only in spells, only for heroes). Hurts each enemy at the end of its own turn, not all of them each time, while the hero keeps the spell up. The spell needs `concentration`.
For (`to`): `"enemy"` (without it), `"enemies"`.

| Field | Value | What it does |
|---|---|---|
| `dice` | dice, like `"2d6"` or `"1d8+2"` | The dice it rolls. |
| `byLevel` | by level, like `{ "5": "2d8" }` | Other dice from a level on, in place of `dice`. Needs `dice`. |
| `perLevel` | a whole number, 0 or more | This much more for each level of its user. |
| `stat` | a stat, or `"main"` (the main one of the hero's class) | Adds the modifier of this stat. |
| `damageType` | a damage type | Its damage type. Without it, nothing is weak to it or resists it. |
| `roll` | `"attack"` | It rolls a d20 against their armor. Without `roll` or `save` it always lands. Not with `save`. Only with `to`: `"enemy"` or `"enemies"`. |
| `save` | a save | They save for half of the damage. |
| `dcStat` | a stat, or `"main"` (the main one of the hero's class) | The save is against 8 + the modifier of this stat + proficiency. Without it, against the save DC of its user's spells. Needs `save`. |
| `onSave` | `"none"` | A save leaves nothing of it, not half. Needs `save`. |
| `hits` | a whole number, 1 or more | It hits this many times; with one enemy to pick, the player picks one for each hit. Not with `save`. |
| `maxTargets` | a whole number, 1 or more | This many at most. Only with `to`: `"enemies"`. |
| `extraDamage` | like `[{ "damage": "1d6", "damageType": "fire", "against": ["undead"] }]` | More damage of other types with each hit. `against`: only on these types of enemy. |

At least one of `dice`, `perLevel`, `stat`.

```json
{ "do": "damage", "when": "turnEnd", "to": "enemies", "dice": "3d8", "damageType": "radiant", "save": "wis" }
```

**`"when": "hit"`** (only in skills). More damage on each weapon hit.
For (`to`): `"enemy"`.

| Field | Value | What it does |
|---|---|---|
| `dice` | dice, like `"2d6"` or `"1d8+2"` | The dice it rolls. |
| `byLevel` | by level, like `{ "5": "2d8" }` | Other dice from a level on, in place of `dice`. Needs `dice`. |
| `perLevel` | a whole number, 0 or more | This much more for each level of its user. |
| `stat` | a stat, or `"main"` (the main one of the hero's class) | Adds the modifier of this stat. |
| `spells` | `true` | It counts for spells that roll to attack too, not only weapons. |
| `damageType` | a damage type | Its damage type; the one of the hit without it. |
| `if` | `"marked"` or `"advantage"` or `"wounded"` | Only on the marked enemy, when the attack has advantage, or on one already wounded. |
| `while` | a condition | Only while its user has this condition. |
| `oncePerTurn` | `true` | Once per turn. All the effects that say so share it. |
| `moreDieEvery` | a whole number, 1 or more | One more die every this many levels (`2`: at levels 3, 5, 7…). |
| `spell` | a spell | Only as a part of each hit of this spell: `perLevel` and `stat`, no dice. Not with `dice` or `byLevel` or `damageType` or `if` or `while` or `oncePerTurn` or `moreDieEvery` or `spells`. |

At least one of `dice`, `perLevel`, `stat`.

```json
{ "do": "damage", "when": "hit", "if": "advantage", "dice": "1d6", "oncePerTurn": true, "moreDieEvery": 2 }
```

**`"when": "miss"`** (only in skills, only for heroes). A weapon attack that misses still does this, of the weapon's type.
For (`to`): `"enemy"`.

| Field | Value | What it does |
|---|---|---|
| `dice` | dice, like `"2d6"` or `"1d8+2"` | The dice it rolls. |
| `byLevel` | by level, like `{ "5": "2d8" }` | Other dice from a level on, in place of `dice`. Needs `dice`. |
| `perLevel` | a whole number, 0 or more | This much more for each level of its user. |
| `stat` | a stat, or `"main"` (the main one of the hero's class) | Adds the modifier of this stat. |

At least one of `dice`, `perLevel`, `stat`.

```json
{ "do": "damage", "when": "miss", "stat": "str" }
```

### `heal`

**`"when": "use"`**, or without `when`. HP back. How much: `dice`, `perLevel`, `stat`, or several of them; or `points`, a pool.
For (`to`): `"self"` (without it), `"ally"`.

| Field | Value | What it does |
|---|---|---|
| `dice` | dice, like `"2d6"` or `"1d8+2"` | The dice it rolls. |
| `perLevel` | a whole number, 0 or more | This much more for each level of its user. |
| `stat` | a stat, or `"main"` (the main one of the hero's class) | Adds the modifier of this stat. |
| `upTo` | above 0, up to 1 (`0.5` is half) | Never above this share of the max HP. |
| `points` | `true` | The `uses` of the skill are HP: it gives back what is missing while some are left. An enemy takes the whole pool at once. Not with `dice` or `perLevel` or `stat`. |
| `temporary` | `true` | As temporary HP: they go before the hero's own and end with the battle. |

At least one of `dice`, `perLevel`, `stat`, `points`.

```json
{ "do": "heal", "dice": "1d10", "perLevel": 1 }
```

**`"when": "hit"`**. A part of what the `damage` of the same skill or spell does to an enemy, back to its user.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `share` (always) | above 0, up to 1 (`0.5` is half) | The part of the damage. |

```json
{ "do": "heal", "when": "hit", "share": 0.5 }
```

**`"when": "kill"`** (only in skills, only for heroes). HP back each time an enemy falls.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `dice` | dice, like `"2d6"` or `"1d8+2"` | The dice it rolls. |
| `perLevel` | a whole number, 0 or more | This much more for each level of its user. |
| `stat` | a stat, or `"main"` (the main one of the hero's class) | Adds the modifier of this stat. |
| `upTo` | above 0, up to 1 (`0.5` is half) | Never above this share of the max HP. |
| `temporary` | `true` | As temporary HP. |

At least one of `dice`, `perLevel`, `stat`.

```json
{ "do": "heal", "when": "kill", "stat": "cha", "perLevel": 1, "temporary": true }
```

### `condition`

**`"when": "use"`**, or without `when`. Leaves a condition: on enemies, or with `to: "self"` on its user (with no save).
For (`to`): `"enemy"` (without it), `"enemies"`, `"all"`, `"self"`.

| Field | Value | What it does |
|---|---|---|
| `condition` (always) | a condition | Which one. |
| `save` | a save, or a list like `["str", "dex"]` | They don't get it if they save, and the same save ends it. With a list, the best one they have. Without it, they always get it. Only with `to`: `"enemy"` or `"enemies"` or `"all"`. |
| `becomes` | a condition | The condition is the first of two: at the start of its next turn its creature saves again, and it is free or has this one instead, with no more saves (Sleep: incapacitated, then asleep). Being hurt ends the first one if it ends this one, and who never gets this one gets none. Needs `save`. |
| `dcStat` | a stat, or `"main"` (the main one of the hero's class) | The save is against 8 + the modifier of this stat + proficiency. Without it, against the save DC of its user's spells. Needs `save`. |
| `maxTargets` | a whole number, 1 or more | This many at most. Only with `to`: `"enemies"`. |

```json
{ "do": "condition", "condition": "prone", "save": ["str", "dex"], "dcStat": "str" }
```

**`"when": "hit"`**. Leaves a condition on whoever the `damage` of the same skill or spell lands on. One that saved from the damage doesn't get it.
For (`to`): `"enemy"`.

| Field | Value | What it does |
|---|---|---|
| `condition` (always) | a condition | Which one. |
| `save` | a save, or a list like `["str", "dex"]` | A save of its own, besides the one of the damage. With a list, the best one they have. |
| `becomes` | a condition | The condition is the first of two: at the start of its next turn its creature saves again, and it is free or has this one instead, with no more saves (Sleep: incapacitated, then asleep). Being hurt ends the first one if it ends this one, and who never gets this one gets none. Needs `save`. |
| `dcStat` | a stat, or `"main"` (the main one of the hero's class) | The save is against 8 + the modifier of this stat + proficiency. Without it, against the save DC of its user's spells. Needs `save`. |

```json
{ "do": "condition", "when": "hit", "condition": "prone" }
```

### `runAway`

**`"when": "use"`**, or without `when`. Makes an enemy run from its user for a moment. It takes its reaction, and its user strikes at it as it goes: one attack with a melee weapon, by itself, if their own reaction is free. One that can't move or react (asleep, grappled) stays.
For (`to`): `"enemy"` (without it), `"enemies"`.

| Field | Value | What it does |
|---|---|---|
| `save` | a save, or a list like `["str", "dex"]` | It stays if it saves. With a list, the best one it has. Without it, it always runs. |
| `dcStat` | a stat, or `"main"` (the main one of the hero's class) | The save is against 8 + the modifier of this stat + proficiency. Without it, against the save DC of its user's spells. Needs `save`. |
| `maxTargets` | a whole number, 1 or more | This many at most. Only with `to`: `"enemies"`. |

```json
{ "do": "runAway", "save": "wis" }
```

**`"when": "hit"`**. The same, for whoever the `damage` of the same skill or spell lands on. One that saved from the damage stays.
For (`to`): `"enemy"`.

| Field | Value | What it does |
|---|---|---|
| `save` | a save, or a list like `["str", "dex"]` | A save of its own, besides the one of the damage. With a list, the best one it has. |
| `dcStat` | a stat, or `"main"` (the main one of the hero's class) | The save is against 8 + the modifier of this stat + proficiency. Without it, against the save DC of its user's spells. Needs `save`. |

```json
{ "do": "runAway", "when": "hit" }
```

### `mark`

**`"when": "use"`**, or without `when` (only for heroes). Marks an enemy: each weapon hit of the hero on it does more. In a spell it needs `concentration` and `dice`, and lasts while the hero keeps it up; in a skill, until the enemy falls.
For (`to`): `"enemy"`.

| Field | Value | What it does |
|---|---|---|
| `dice` | dice, like `"2d6"` or `"1d8+2"` | What each hit does more. Without it, the mark is only for `damage` with `if: "marked"`. |
| `damageType` | a damage type | Its damage type; the one of the hit without it. |
| `spells` | `true` | It counts for spells that roll to attack too, not only weapons. |

```json
{ "do": "mark", "dice": "1d6" }
```

### `hide`

**`"when": "use"`**, or without `when`. A check to hide: advantage on the next attack, and disadvantage for the ones who attack its user, until they find them: before it attacks, each one rolls its `spot` check against that roll.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `check` (always) | a check | The check it rolls. |
| `target` | a whole number, 1 or more | A fixed difficulty, in place of the check's. |

```json
{ "do": "hide", "check": "sneak", "target": 15 }
```

### `armor`

**`"when": "always"`**, or without `when` (only in skills, only for heroes). Armor of the hero's own.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `base` | a whole number, 1 or more | This, plus the modifiers of `stats`, is their armor when it is better than the one of their class. |
| `stats` | a list of stats, like `["dex", "wis"]` | The stats whose modifiers go on top of `base`. Needs `base`. |
| `ac` | a whole number, 1 or more | This much more, on top of any armor. |

At least one of `base`, `ac`.

```json
{ "do": "armor", "base": 10, "stats": ["dex", "wis"] }
```

**`"when": "hurt"`** (only in spells, only for heroes). Raised by itself when it turns a hit into a miss, of a weapon or of a spell with `roll`, until the hero's next turn. The spell needs `reaction`.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `ac` (always) | a whole number, 1 or more | This much more armor. |
| `stops` | a list of spells, like `["magic_missile"]` | Spells that do nothing to the hero while it is up, even the ones that always land; it is raised against them too. |

```json
{ "do": "armor", "when": "hurt", "ac": 5 }
```

### `lessDamage`

**`"when": "hurt"`**, or without `when` (only in skills, only for heroes). The hero takes less of a hit: a share of it (`takes`), or some points less (`dice`, `perLevel`, `stat`). The skill needs `cost: "reaction"`.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `takes` | above 0, up to 1 (`0.5` is half) | The share of the hit they take. Not with `dice` or `perLevel` or `stat`. |
| `dice` | dice, like `"2d6"` or `"1d8+2"` | The dice it rolls. |
| `byLevel` | by level, like `{ "5": "2d8" }` | Other dice from a level on, in place of `dice`. Needs `dice`. |
| `perLevel` | a whole number, 0 or more | This much more for each level of its user. |
| `stat` | a stat, or `"main"` (the main one of the hero's class) | Adds the modifier of this stat. |
| `types` | a list of damage types or groups, like `["slashing"]` | Only of these damage types or groups. |
| `sendsBack` | like `{ "dice": "2d6", "stat": "dex", "save": "dex", "dcStat": "wis" }`, and `byLevel`, `spends` | When nothing of the hit is left, its attacker saves or takes `dice` plus the modifier of `stat`, of the type of the hit. `spends`: the skill that pays for it with one use. |

At least one of `takes`, `dice`, `perLevel`, `stat`.

```json
{ "do": "lessDamage", "takes": 0.5 }
```

### `roll`

**`"when": "use"`**, or without `when` (only for heroes). Helps the hero's next roll: `gives` on the next attack of this turn, or `dice`, kept for the next attack or save that fails by little enough.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `gives` | `"advantage"` | Advantage on the next attack. |
| `dice` | dice, like `"2d6"` or `"1d8+2"` | The die they keep. |
| `byLevel` | by level, like `{ "5": "2d8" }` | Other dice from a level on, in place of `dice`. Needs `dice`. |

Exactly one of `gives`, `dice`.

```json
{ "do": "roll", "dice": "1d6", "byLevel": { "5": "1d8" } }
```

**`"when": "always"`** (only in skills). Better rolls all the time: one of the three.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `critFrom` | a whole number, from 2 to 20 | Attacks are critical hits from this d20 on. |
| `atLeast` | a whole number, from 2 to 20 | A lower d20 counts as this, in the checks the hero's class is best at. Not for enemies. |
| `gives` | `"advantage"` | Advantage on its attacks. Only for enemies. Needs `if`. |
| `if` | `"pack"` | Only while another enemy of the battle stands and can act. Needs `gives`. |

Exactly one of `critFrom`, `atLeast`, `gives`.

```json
{ "do": "roll", "when": "always", "critFrom": 19 }
```

**`"when": "hurt"`** (only in skills, only for heroes). Against an enemy that hits the hero: `dice` that come off its attack roll, when that could make it miss (the skill needs `cost: "reaction"`), or `gives` on the rest of its attacks that turn.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `dice` | dice, like `"2d6"` or `"1d8+2"` | The dice it rolls. |
| `byLevel` | by level, like `{ "5": "2d8" }` | Other dice from a level on, in place of `dice`. Needs `dice`. |
| `gives` | `"disadvantage"` | Disadvantage on the rest of its attacks. |

Exactly one of `dice`, `gives`.

```json
{ "do": "roll", "when": "hurt", "dice": "1d6" }
```

### `moreAttacks`

**`"when": "use"`**, or without `when` (only for heroes). More attacks this turn: with the weapon, or with `damage`, unarmed strikes.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `count` (always) | a whole number, 1 or more | How many. |
| `damage` | dice, like `"2d6"` or `"1d8+2"` | The dice of each unarmed strike. |
| `byLevel` | by level, like `{ "5": "2d8" }` | Other dice from a level on, in place of `damage`. Needs `damage`. |
| `damageType` | a damage type | The damage type of the unarmed strikes. Needs `damage`. |

```json
{ "do": "moreAttacks", "count": 1, "damage": "1d6", "byLevel": { "5": "1d8" } }
```

**`"when": "always"`** (only in skills). Attacks in each attack action.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `perAction` (always) | a whole number, 1 or more | How many in all. |

```json
{ "do": "moreAttacks", "when": "always", "perAction": 2 }
```

**`"when": "hit"`** (only in skills, only for heroes). Once per turn, after a weapon attack, one more at another enemy standing.
For (`to`): `"self"`.

```json
{ "do": "moreAttacks", "when": "hit" }
```

### `moreActions`

**`"when": "use"`**, or without `when`. More of the turn: `count` actions, or a spell that takes the bonus action.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `count` | a whole number, 1 or more | How many more actions this turn. |
| `spell` | `"bonus"` | The next spell this turn takes the bonus action, not the action. Not for enemies. |

Exactly one of `count`, `spell`.

```json
{ "do": "moreActions", "count": 1 }
```

### `shapeshift`

**`"when": "use"`**, or without `when` (only in skills, only for heroes). The hero takes the armor and the attack of an enemy, and casts nothing. Used again, they leave the form for free.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `forms` (always) | by level, like `{ "2": "wolf" }` | The enemy, by the level it comes at. |
| `perLevel` | a whole number, 0 or more | Temporary HP for each level. |

```json
{ "do": "shapeshift", "forms": { "2": "wolf", "5": "bear" }, "perLevel": 3 }
```

### `summon`

**`"when": "use"`**, or without `when` (only for enemies). These enemies join the battle and act from the next round.
For (`to`): `"self"`.

| Field | Value | What it does |
|---|---|---|
| `enemies` (always) | a list of enemies, like `["rat", "rat"]` | Who comes, one id for each. |

```json
{ "do": "summon", "enemies": ["rat", "rat"] }
```
