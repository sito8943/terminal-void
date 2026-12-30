# Effects: one set of pieces for skills and spells

Status: done

Skills had 27 blocks, many made for one ability, and spells did the same things with other fields (`power`, `heals`, `drain`,
`marks`, `lingers`...). The target belonged to the whole skill, so Divine Spark needed two skills: one heals, one hurts.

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

Simple first: a first try with the sentence's words as controls showed too much at once.

- A skill is a short list, one line for each effect (Heal, 1d8 + WIS, You or an ally), under the moment it happens (When used).
- A click opens one line, never two: who, how much, and its type. The rest (when, a save, more per level) is in "More options".
- "+ Add effect" shows the effects by name; for a skill that is used, the ones that work by themselves wait behind a button.
- "Try it" plays a battle with the real engine (`features/things/lib/trial.ts`): a hero that knows the skill or the spell, at half their HP,
  against two enemies with 30 HP, and tells what each move changed. A skill only enemies have can't be tried yet.

## Steps

Each step ends with every test green, and with the same seeds giving the same battles as before it.

1. (Done) Who: `to` on each effect, the hero as a target in the actions and the menu, Divine Spark as one skill.
2. (Done) Spells use the same `effects` list as skills; the checker explains each old field of theirs.
3. (Done) When: the triggers, and the 27 blocks are the 12 of the table. `EFFECTS` says for each kind, at each moment, who it can be
   for, whether only skills or spells have it, and whether enemies can use it. The checker explains each old kind (`OLD_KINDS`), and
   the builder asks when an effect happens and, for the kinds that do one thing or another (`DOES`), which one.
4. (Done) Studio: the builder above, one for skills and spells (`MoveEffects`). It reads `EFFECTS`.
5. (Done) `pnpm upgrade-game` (`terminal-void upgrade`) writes the skills and spells of any older game the way they are now. Every
   field of every effect is in one table, `packages/checker/src/rules`, tied to the engine's types: the checker explains a field that
   isn't there, and `pnpm game-rules` (`terminal-void rules`) gives the rules as a guide (`games/EFFECTS.md`) or as a JSON schema, with
   the ids of a game. `to: "all"`: damage and conditions for everyone in the battle, their user too.

An agent that had read only the guide wrote four skills and four spells: the checker found no error in them.
