# Skills and spells for heroes and enemies

Date: 2026-12-24

Status: **done** (2026-12-24).

Summary: today there are three tables: `spells.json` (heroes, MP), `skills.json` (heroes, part of the turn) and `enemySkills.json`
(enemies, only `summon`). They become two tables that anyone can use: a class learns a skill or a spell at a level, as now, and an
enemy lists the ones it knows. Both pay the same: a spell costs MP to an enemy too, a skill takes the same part of its turn and has the
same uses. Example: an orc warrior lists `action_surge` and attacks twice in one turn, once a battle.

## What changes in the data

| Today | After |
|---|---|
| `skills.json`: `class` and `level` required | `class` and `level` only when a class learns it; a skill nobody's class learns is for enemies |
| `enemySkills.json` | gone: `raise_the_dead` and `toll_the_bell` move to `skills.json`, with `class` left out |
| enemy skill `cost: "action"` | a skill's `cost` also takes `"action"`: instead of attacking (for heroes too, later) |
| enemy skill `below` | any skill: only at this share of HP or less |
| `{ do: "summon" }` only for enemies | a skill block; for now only enemies can use it (the checker says so) |
| `enemies.*.skills`: ids of `enemySkills` | ids of `skills` |
| — | `enemies.*.spells` and `enemies.*.mp` (step 3) |
| — | `hp` on a skill or a spell: what it costs in HP, for heroes and enemies (step 4) |
| texts `content.enemySkills.<id>.{name, used}` | `content.skills.<id>.{name, description, used?}`; `used` is the line of a `summon` (required there); healing and one more action say the same lines as for a hero |

A save keeps no list of skills, only old log lines: a line that named an enemy skill (`ref: "enemySkill"`) is read as a skill.

## What an enemy can do with a skill

Enemies get a turn of their own, like the hero's (`actions`, `bonus`, `reaction`), filled at each of their turns. On its turn an
enemy, in the order of its list, uses each ready skill (uses left, HP under `below`, the part of the turn free), then attacks with what
is left of its actions (`attack.count` attacks per action).

| Block | For enemies | Step |
|---|---|---|
| `summon` | as now | 1 |
| `extraActions` | one more action: another round of attacks | 1 |
| `heal` | heals the enemy (`perLevel` counts its level: `level` on the enemy, 1 if missing) | 1 |
| `attacks`, `critFrom`, `extraDamage` with `wounded` | passives on its attacks | 1 |
| `extraDamage` with `advantage` or `marked`, `markEnemy`, `aim`, `conceal`, `guardAfterHit`, `softenHit`, `minimumRoll` | not yet: the checker says an enemy can't use it | later, one by one |
| spells (`attack`, a save, `none`; `power`, `hits`, `drain`) | cast at the hero with MP | 3 |

The hero side doesn't change in step 1 (same menus, same rules), except that a class can't learn a skill with `summon`.

## Steps

1. **One skills table, enemies use it** (engine, loader, look, checker, both games' data and texts, web names, saves' old lines).
   `enemySkills` goes away; enemies get their turn budget and use `summon`, `extraActions`, `heal` and the passives above.
   Tests: an enemy with `action_surge` attacks twice in a turn once a battle; `raise_the_dead` works as before; the checker errors.
2. **Studio**: one Skills view for everything (who learns it: class and level, and which enemies list it), the enemy form picks from
   all skills. The "Enemy skills" view goes away. Roadmap E10.1.1 (spells and skills of classes) is done here too, with a Spells view.
   In the sidebar, Skills and Spells sit in a group of their own.
3. **Enemies cast spells** (done): `mp` and `spells` on an enemy; a spell attack uses its `attack.bonus`; a save uses the hero's (to be
   decided: D&D gives classes two good saves). `sleep` on the hero loses its turns.
4. **HP cost** (done): `hp` on a skill or a spell; it can't be used with that much HP or less. Heroes and enemies pay it; the menus show it.
5. Docs: `games/README.md`, `games/GUIDE.md`, `NOTES.md`, `ROADMAP.md`.

## Open questions

- ~~Step 3: which saves a hero has against a spell.~~ Answered: as in D&D, the ability bonus plus proficiency in the saves of the class (`classes.*.saves`); an enemy's DC is `spellDcBase` + its attack bonus unless it has `spellDc`.
- Should heroes also get `"action"` skills (a skill instead of attacking)? Cheap once step 1 is done.
