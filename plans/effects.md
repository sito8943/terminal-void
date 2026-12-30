# Effects: one set of pieces for skills and spells

Status: in progress

Skills have 27 blocks, many made for one ability, and spells do the same things with other fields (`power`, `heals`, `drain`,
`marks`, `lingers`...). The target belongs to the whole skill, so Divine Spark needs two skills: one heals, one hurts.

## The idea

A skill or a spell is what it costs plus a list of effects. An effect says **when** it happens, **who** it is for, and **what** it does.

    "divine_spark": {
      "classes": { "cleric": 2 }, "cost": "action", "uses": 2,
      "effects": [
        { "do": "heal", "to": "ally", "dice": "1d8", "stat": "wis" },
        { "do": "damage", "to": "enemy", "dice": "1d8", "stat": "wis", "damageType": "radiant", "save": "con", "dcStat": "wis" }
      ]
    }

The player picks Divine Spark, then anyone its effects can be for. Only the effects for that target happen.

- **Who** (`to`): `self` (its user), `ally` (its user too; only the hero until there is a party), `enemy`, `enemies`, `all`.
  Only `ally` and `enemy` ask the player, and only with more than one choice. The others need no target and always happen.
- **When** (`when`): `use` (if missing), `always`, `hit`, `miss`, `hurt` (its user is hit), `kill`, `turnEnd` (of each enemy).
- **What** (`do`): the table. How it can fail is the same everywhere: an attack roll, a save, or nothing.

| `do` | Stands for the blocks | And in spells |
|---|---|---|
| `damage` | `damage`, `extraDamage`, `missDamage`, `spellBonus` | `power`, `extraDamage`, `afterHit`, `lingers` |
| `heal` | `heal`, `healOnKill` | `heals`, `drain` |
| `condition` | `gainCondition`, `shove` | `condition` |
| `mark` | `markEnemy` | `marks` |
| `hide` | `conceal` | |
| `armor` | `unarmored` | `shield` |
| `lessDamage` | `softenHit`, `reduceHit` | |
| `roll` | `aim`, `inspire`, `cutRoll`, `critFrom`, `minimumRoll`, `guardAfterHit`, `packTactics` | |
| `moreAttacks` | `moreAttacks`, `attacks`, `secondTarget` | |
| `moreActions` | `extraActions`, `quicken` | |
| `shapeshift` | `shapeshift` | |
| `summon` | `summon` | `summon` |

Spells keep what is about casting: MP, cantrip, concentration, casting again for free.

## One table of rules

Each effect is defined once, as data: its fields, the values each one takes, which `when` and `to` it allows, and its sentence.
Everything else reads that table, so nothing can disagree and a new effect or field is written in one place:

- the checker: what is wrong, where, and the values that are right;
- the studio's builder: only offers what is valid;
- the sentence that says what the skill does;
- a list of the rules for an AI, and a JSON schema, so what it writes is checked the same way.

The same data always means the same thing: no free text and no formula is ever interpreted.

## The builder

- An effect reads as a sentence whose words are the controls: "When used, deal [1d8] + [WIS] [radiant] damage to [one enemy]".
- Optional parts are buttons under it (+ Add per level), so a simple effect stays short.
- Start from a ready one, or from a grid of the 12 effects.
- Try it beside the form: the player's button, who can be chosen, and what happens.

## Steps

Each step ends with every test green, and with the same seeds giving the same battles as before it.

1. Who: `to` on each effect, the hero as a target in the actions and the menu, Divine Spark as one skill.
2. Spells use the same `effects` list as skills.
3. When: the triggers, and the 27 blocks become the 12 of the table.
4. Studio: one effect builder for skills and spells (when, who, what), with a sentence that says what it does.
5. The data of every game changes to the new form with a script; the checker explains the old fields. One form, no old one kept.
