# Conditions as game data

Status: open (steps 1-6 done, step 7 next).

## Goal

A game maker manages conditions in the studio: they create Poisoned, Prone, Charmed and others, and each one carries
its effects. The D&D importer brings the SRD's conditions. When an imported entry needs things the game doesn't have yet
(a condition, a damage type, an enemy type, an item), the picker highlights them and adds them along with the entry.

## Today

- Only `prone` and `paralyzed` exist, hardcoded in three places:
  - the engine type `Condition`
  - the checker's `CONDITIONS`
  - the studio's `CONDITIONS`
- What they do is code in `packages/engine/src/battle/conditions.ts`:
  - prone: advantage up close, disadvantage from afar, stands up at the start of its turn
  - paralyzed: skips its turn, melee hits are crits, fails STR/DEX saves, no reactions, saves at the end of its turn
- Their battle lines live in the web app's own words (`apps/web/src/lang`), not in the game.
- Sleep has its own status (`asleep`) outside conditions.
- The SRD pack cuts any condition other than these two.

## Decisions

- **Table `data/conditions.json`**, optional. A game without it gets the two built-in ones (prone, paralyzed) exactly as
  today, so existing games, the user's included, keep working untouched.
- **A condition is a set of pieces the engine knows**: no code in a game. The pieces, all optional:

  | Piece | Value | D&D examples |
  |---|---|---|
  | `attacksAgainst` | `"advantage"`, `"disadvantage"`, or `{ "melee": …, "ranged": … }` | Prone (`{melee: advantage, ranged: disadvantage}`), Blinded, Restrained, Paralyzed |
  | `ownAttacks` | `"advantage"` or `"disadvantage"` | Poisoned, Frightened, Blinded, Prone, Restrained |
  | `checks` | `"disadvantage"` (sneak, spot and other checks) | Poisoned, Frightened |
  | `saves` | `{ "<stat>": "disadvantage" or "fail" }` | Restrained (dex: disadvantage), Paralyzed/Stunned (str, dex: fail) |
  | `skipsTurn` | `true`: can't act or react | Paralyzed, Stunned, Unconscious, Incapacitated |
  | `noReactions` | `true` | Incapacitated |
  | `cantAttack` | `true`: can act but not attack (skills, potions, spells that don't attack still work) | Charmed |
  | `cantFlee` | `true` | Grappled, Restrained |
  | `meleeCrits` | `true`: hits up close are critical | Paralyzed, Unconscious |
  | `hurts` | `{ "dice": …, "damageType": … }` each turn: not D&D, for games that want damage over time | a game's Poison |
  | `ends` | how it ends, one or more: `"ownTurn"` (at the start of its turn), `"save"` (at the end of its turn, against the DC that caused it), `"damage"` (when hurt), `{ "turns": n }` | Prone (ownTurn), Paralyzed (save), Sleep/Unconscious (damage) |

- **Ids are free** (`poisoned`, `charmed`, or a game's own `burning`). Anything that names a condition references the
  table:
  - attack riders (`onHit.condition`)
  - Shove-like skill effects
  - race and enemy-type condition immunities
  - enemy spells
- **Texts in the game**, per language, at `content.conditions.<id>`:
  - `name`, `description`
  - the battle lines: `gain`, `resist`, `stays`, `end`

  The web's own words stay as the fallback for prone and paralyzed only.
- **Exhaustion is cut**: it has levels, and nothing else here does. It is listed in the pack as left out.
- **Highlight in the importer**, for every table and not only conditions:
  - Each picked entry shows what it brings that the game lacks, as highlighted chips with a checkbox, on by default:
    "New: Poisoned (condition)".
  - The footer sums them up: "Also adds: 3 conditions, 2 damage types".
  - Unticking a chip leaves that thing out, and the entry drops what pointed at it. Examples: the Bite loses its
    "poisoned" rider, and an immunity leaves the list. Each entry still says what it lost.
  - A need the entry can't do without stays ticked and locked, with a tip that says why. Examples: an attack's damage
    type, an enemy's type.
  - Things the game already has are used, not imported again (as today).
- **Sleep is a condition** (decided): `asleep` with `skipsTurn` and `ends: ["damage"]`. The special status goes away.

## Steps

1. **Engine**:
   - `ConditionStats` with the pieces above, and `conditionsOf(game)` (the table, or the built-in two).
   - `conditions.ts` reads pieces instead of ids: advantage, crits, saves, skipped turns, reactions, flee, damage per
     turn, and how each one ends, for the hero and for enemies.
   - Tests:
     - The current prone/paralyzed tests pass unchanged.
     - New tests for each piece, with a fixed RNG.
2. **Checker, project, loader**:
   - `data/conditions.json` in `OPTIONAL_FILES`.
   - The checker validates each piece and the references to conditions (with "did you mean").
   - It warns when a condition has no name in a language.
3. **Web**:
   - Battle lines and status come from the game's texts, with the fallback above.
   - The hero sheet and enemy status show the condition's name. (Its description in a tip waits: battle tags are plain
     text today.)
4. **Studio**: a Conditions page in the Battle group, with tabs:
   - **Overview**: name, description
   - **Effects**: the pieces, as switches and selects
   - **Battle lines**: gain, resist, stays, end
   - **Used by**: picture cards of enemies, skills, races, enemy types

   Every condition select (riders, Shove, immunities) lists the table. New games get `conditions.json` only when
   "Bring prefab things" is on.
5. **SRD**:
   - The pack gets the 2024 conditions mapped to pieces: Blinded, Charmed, Deafened (no effect, text only), Frightened,
     Grappled, Incapacitated, Invisible, Paralyzed, Petrified, Poisoned, Prone, Restrained, Stunned, Unconscious.
     Exhaustion is cut.
   - Monsters keep every "has the X condition" rider and every condition immunity, and no longer cut them.
   - The picker highlights what each entry brings (all tables).
6. **Sleep as a condition**: the Sleep spell gives `asleep`, and old saves with the `asleep` status load as the condition.
7. **Docs**:
   - `games/README.md` gets a Conditions section; `games/GUIDE.md` too.
   - Terminal Void and Drowned Bell get `conditions.json` with prone and paralyzed, with the same numbers as today.
   - `srd-importer.md` drops "conditions" from its gaps.

## Open

Nothing. `hurts` stays (decided): the D&D import never sets it; it is for a game's own conditions (Burning, Bleeding).
