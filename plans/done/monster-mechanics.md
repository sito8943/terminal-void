# Monster mechanics

Date: 2026-12-24

Status: **done** (2026-12-24).

Summary: an enemy can have **mechanics**: when a condition holds, it casts a spell or uses a skill, ignoring what it would normally
need (MP, HP cost, its action, uses). Like a boss's phases in other games. Raise the Dead becomes what it is, a spell, and the Wight
casts it through a mechanic: below half its HP, once. Nothing is hardcoded: conditions and what they trigger are the game's data.

## Data

On an enemy, in `data/enemies.json`:

```json
"wight": {
  …,
  "mechanics": [
    { "when": { "hpBelow": 0.5 }, "cast": "raise_the_dead", "cost": "action" }
  ]
}
```

| Field | What it is |
|---|---|
| `when` | The condition; every field in it has to hold (see below) |
| `cast` / `use` | An id of `spells` / of `skills`. One of the two |
| `uses` | Times in one battle (1 if missing) |
| `cost` | What it takes from the enemy's turn: `"free"` (default), `"bonus"` or `"action"`. It never needs MP, HP or uses of its own |
| `pays` | `true`: it uses the spell or skill for real (MP, HP, its own part of the turn, uses and `below` of the skill); `cost` is ignored; it only fires, and counts a use, when it can pay |

Conditions (step 1; more later, one by one):

| Condition | Holds when |
|---|---|
| `hpBelow` | Its HP is at this share or less (`0.5` is half) |
| `fromRound` | The battle is at this round or later |
| `alone` | `true`: every other enemy has fallen |
| `mpAtLeast` | It has at least this much MP (added later: the list is open) |

When: at the start of the enemy's turn, before its skills, spells and attacks; each mechanic whose condition holds and has uses left
fires, in its order. It needs nothing (no MP, no HP cost, no free action): it fires even if the enemy's turn has no action left,
but a mechanic with `cost: "action"` uses that action up, so the Wight raises the dead instead of attacking that turn. The enemy
then takes what is left of its turn.

## Spells for enemies only

- A spell's `class` becomes optional, like a skill's: without it, only the enemies that list it (in `spells` or a mechanic) know it.
- `summon` on a spell: `"summon": ["skeleton", "skeleton"]`, with `target: "self"`. Only for enemies (the checker says so); it
  says its `used` text, like the summon skill today.
- `raise_the_dead` moves from `skills.json` to `spells.json` (texts from `content.skills` to `content.spells`). The Wight lists it
  in a mechanic instead of `skills`. Old saves only have log lines: a line that named the skill `raise_the_dead` still reads.
- The Drowned Bell's `toll_the_bell` stays a skill (ringing a bell isn't magic), so both ways keep working.

## Steps

1. **Engine**: `mechanics` on enemies, the three conditions, `cast`/`use` without requirements; spells without `class`; `summon`
   on spells. Tests with a fixed RNG (fires below half once, `fromRound`, `alone`, a mechanic that casts a spell the enemy has no MP
   for). Terminal Void's data: Raise the Dead as a spell, the Wight's mechanic.
2. **Checker, loader, web**: references (`cast` → spells, `use` → skills), one of the two, known condition fields, shares 0–1,
   `summon` spells only without `class`; texts of `used` for summon spells; the web names them.
3. **Studio**: a "Mechanics" group in the enemy form (condition fields, spell or skill, uses); spells without a class ("Nobody:
   only enemies", like skills); `summon` on the spell form.
4. **Docs**: `games/README.md`, `NOTES.md`, `ROADMAP.md`.

## Decisions

- Conditions to start: `hpBelow`, `fromRound`, `alone` (the user, 2026-12-24).
- A mechanic can go beyond the turn (free), or take part of it with `cost`; the Wight's takes its action.
