# Ability scores (STR, DEX, CON, INT, WIS, CHA)

Status: proposed

Heroes and enemies get D&D ability scores. The six are a table of the game (`data/abilities.json`), not engine code: a game may have
other ones or fewer. Decided with the maker (2026-12-25): scores come from the class plus the race; they drive the whole of the rules
(full D&D); enemies' check bonuses are rolled against the hero (opposed); every ability can be a save.

## Data

- `data/abilities.json`: `{ "str": {}, "dex": {}, "con": {}, "int": {}, "wis": {}, "cha": {} }`. Texts: `content.abilities.str = { "name": "Strength", "short": "STR" }`.
- `rules.json`: what each role uses, so no ability is named in the engine: `"abilityFor": { "armor": "dex", "hp": "con", "initiative": "dex" }`; the modifier is D&D's, `floor((score - 10) / 2)`.
- `classes.json`: `abilities` (the six scores, like a standard array), `mainAbility` (weapon attacks and damage), `castingAbility` (spells), `saves` (any ability ids), `armor` (base AC by level, as now) and `armorDex` (most DEX it adds: heavy armor 0, medium 2, none = all). Gone: `initiative`, `attackBonus`.
- `rules.json` `abilityIncreases: [4, 8]`: +2 to the main ability at those levels. It replaces the `abilityBonus` table (3 → 4 → 5), so the numbers grow as today.
- `races.json`: `abilities` bonuses (`{ "con": 2 }`). Gone: `initiative`, `attackBonus`, `armor`. `hpPerLevel` and `mpPerLevel` stay (Dwarven Toughness).
- Weapons may say `ability` (a bow or a dagger with `"dex"`); otherwise the class's main ability.
- `enemies.json`: `abilities` (six scores), `saves` becomes a list of proficient saves (bonus = modifier + proficiency from its CR), `checks` its bonuses as in the stat block (`{ "sneak": 6 }`; missing = the modifier of the check's ability). `initiative` becomes optional (DEX if missing). `attack.bonus` stays as written, like a stat block.
- `checks.json`: each check gets `ability` (sneak → dex, spot → wis, force → str, decipher → int). Hero bonus = modifier + proficiency when the class is the expert. Gone: `checkExpertBonus`, `checkBonus`, `checkLevelsPerBonus`.
- Opposed checks: sneaking past a group rolls against `10 + the best spot` of its enemies, not 13; spotting an ambush against `10 + their best sneak`. Room checks (force, decipher) keep their `target`.
- Spell DC = 8 + proficiency + casting modifier (`spellDcBase` stays the 8).

Level 1 numbers are kept: each class's scores are chosen so its attack, AC, HP, saves and checks come out as today (NOTES.md says why
they are what they are). Seeded tests that change only by a point are updated, with the reason in the commit.

## Steps

Each one on its own branch, tests, checker and studio included, merged when green.

1. **The table.** `abilities.json`, its texts, loader, checker (ids, texts, scores 1–30), classes' and races' `abilities`; the hero sheet shows them. No rule uses them yet.
2. **Saves.** `SaveKey` = any ability id. Hero save = modifier + proficiency; enemies' scores and proficient saves replace the flat `dex/con/wis`; spells may ask any save. Studio: the class's saves, the enemy's scores.
3. **Attacks and spells.** Main and casting ability replace `abilityBonus`; weapon `ability`; `abilityIncreases`. Gone: class and race `attackBonus`.
4. **AC, HP, initiative.** From `abilityFor`; `armorDex`; gone: `conBonus`, class and race `initiative`, race `armor`.
5. **Checks.** `ability` per check, enemy `checks`, opposed sneak and spot; the web's chances say against whom.
6. **The rest.** Drowned Bell, the new-game template, GUIDE.md, NOTES.md, the studio's summaries. Save version bump (scores are worked out again on load).

Then statuses (prone, poisoned…) use these saves: Bite → STR save.

## Blocker

Steps 1–6 change `games/terminal-void/data/*.json` and `texts/*.json`, which have the maker's unsaved Swap Barrows work. That work
has to be committed (by the maker, or by Claude when asked) before step 1, or the two get mixed.
