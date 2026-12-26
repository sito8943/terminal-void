# Texts of what comes from D&D

Status: open (steps 1-4 done, step 5 next). Goes with `plans/srd-importer.md`: its steps 3-4 (spells, classes, races) follow the same rules.

## Goal

What the maker imports from the SRD comes with every text the game can show for it, not only its name: descriptions and battle
lines, written from the SRD's data in this game's words, with blanks (`{dice}`, `{turns}`, `{damage}`) for the numbers.

## Rules

- **Game words, not SRD prose**: texts are built from the row (what it does), short like the game's own; the SRD's long text
  stays in the picker's `brief`.
- **Numbers are blanks**: never "2d6" or "3 turns" written in a text when the game has a blank for it.
- **Never over a text the game has**: an id the game already has is not imported, so its texts stay.
- **The SRD has no story**: no flavor is made up. A plain line ("{enemy} bites {target}.") is better than none, and the maker
  rewrites it.
- **New text places are optional**: a game without them works as today (the web falls back to its generic lines).

## What each table gets

| Table | Has now | Already a place in the game | New place |
| --- | --- | --- | --- |
| Conditions | name, description | `gain`, `resist`, `stays`, `end`, `hurts`: left empty | none |
| Items (weapons) | name | none: the game shows a weapon's numbers itself | none |
| Stats | name, short, description | all done | none |
| Enemies | name | none | `description`: size, type, attacks, traits in game words |
| Enemy attacks | label | none | battle line `used`: "{enemy} bites {target}: {damage}." |
| Damage types | name | none | `description` (SRD has one) |
| Enemy types | name | none | `description` (written by hand, like the brief) |
| Skills (monster traits) | name, description | `used` | none |
| Spells, classes, races | not imported yet | `description`, `used` | `plans/srd-importer.md` steps 3-4 |

## Steps

1. **Places the game already has** (done): conditions' battle lines (`gain`, `resist`, `end`, `stays`; none of the SRD's hurts).
   Weapons get no description: the game and the studio show their numbers instead. The one skill (Pack Tactics) is passive: no `used`. Pack only, no engine change.
2. **Enemy descriptions** (done; in battle, tapping an enemy's name shows it): `content.enemies.<id>` takes a name or `{ name, description }` (loader, checker, studio field, web where
   an enemy is shown). Pack fills it.
3. **Attack battle lines** (done; hits and critical hits, misses keep the app's line): `content.attacks.<name>` takes a label or `{ name, used }` with blanks `enemy`, `target`, `damage`; the
   web says it in place of its generic hit line. Pack writes one per attack from its damage type and name.
4. **Damage and enemy type descriptions** (done): same name-or-object shape; the studio has the field and shows it on cards. The game
   names types only inside lines, so it shows no description yet.
5. **Docs**: `games/README.md`, `GUIDE.md`, both games' texts where useful; this plan to `plans/done/`.
