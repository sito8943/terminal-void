# Stat scores (STR, DEX, CON, INT, WIS, CHA)

Status: done

Heroes and enemies get D&D stat scores. The six are a table of the game (`data/stats.json`), not engine code: a game may have
other ones or fewer. Decided with the maker (2026-12-25): scores come from the class plus the race; they drive the whole of the rules
(full D&D); enemies' check bonuses are rolled against the hero (opposed); every stat can be a save. They are called stats, not abilities (D&D's word), because the game
already calls skills and spells its abilities.

## Data

- `data/stats.json`: `{ "str": {}, "dex": {}, "con": {}, "int": {}, "wis": {}, "cha": {} }`. Texts: `content.stats.str = { "name": "Strength", "short": "STR" }`.
- `rules.json`: what each role uses, so no stat is named in the engine: `"abilityFor": { "armor": "dex", "hp": "con", "initiative": "dex" }`; the modifier is D&D's, `floor((score - 10) / 2)`.
- `classes.json`: `stats` (the six scores, like a standard array), `mainAbility` (weapon attacks and damage), `castingAbility` (spells), `saves` (any stat ids), `armor` (base AC by level, as now) and `armorDex` (most DEX it adds: heavy armor 0, medium 2, none = all). Gone: `initiative`, `attackBonus`.
- `rules.json` `statIncreases: [4, 8]`: +2 to the main stat at those levels. It replaces the `abilityBonus` table (3 → 4 → 5), so the numbers grow as today.
- `races.json`: `stats` bonuses (`{ "con": 2 }`). Gone: `initiative`, `attackBonus`, `armor`. `hpPerLevel` and `mpPerLevel` stay (Dwarven Toughness).
- Weapons may say `stat` (a bow or a dagger with `"dex"`); otherwise the class's main stat.
- `enemies.json`: `stats` (six scores), `saves` becomes a list of proficient saves (bonus = modifier + proficiency from its CR), `checks` its bonuses as in the stat block (`{ "sneak": 6 }`; missing = the modifier of the check's stat). `initiative` becomes optional (DEX if missing). `attack.bonus` stays as written, like a stat block.
- `checks.json`: each check gets `stat` (sneak → dex, spot → wis, force → str, decipher → int). Hero bonus = modifier + proficiency when the class is the expert. Gone: `checkExpertBonus`, `checkBonus`, `checkLevelsPerBonus`.
- Opposed checks: sneaking past a group rolls against `10 + the best spot` of its enemies, not 13; spotting an ambush against `10 + their best sneak`. Room checks (force, decipher) keep their `target`.
- Spell DC = 8 + proficiency + casting modifier (`spellDcBase` stays the 8).

Level 1 numbers are kept: each class's scores are chosen so its attack, AC, HP, saves and checks come out as today (NOTES.md says why
they are what they are). Seeded tests that change only by a point are updated, with the reason in the commit.

## Steps

Each one on its own branch, tests, checker and studio included, merged when green.

1. **The table.** `stats.json`, its texts, loader, checker (ids, texts, scores 1–30), classes' and races' `stats`; the hero sheet shows them. No rule uses them yet.
2. **Saves.** `SaveKey` = any stat id. Hero save = modifier + proficiency; enemies' scores and proficient saves replace the flat `dex/con/wis`; spells may ask any save. Studio: the class's saves, the enemy's scores.
3. **Attacks and spells.** Done: `mainStat` replaces `abilityBonus` for weapon attacks, damage and spells; `statIncreases`. Kept: the
   class's `attackBonus` (a fighting style, like the hunter's Archery). Not needed yet: a separate casting stat and a weapon `stat`
   (each class has one kind of weapon); the orc's `attackBonus` became STR +2.
4. **AC, HP, initiative.** Done: `rules.statFor` (armor, hp, initiative) and the class's `armorStatMax`. `conBonus` and the class's
   `initiative` are optional (games without stats, and class extras); race `initiative` and `armor` stay as plain bonuses, unused
   by Terminal Void now.
5. **Checks.** Done: `stat` and `opposedBy` per check, the expert's double proficiency, enemy `checks` (SRD Stealth and
   Perception), opposed sneak, hide and spot (10 + the enemies' best); the sneak chance says against whom. The studio edits the
   enemies' checks; `checks.json` itself has no form yet.
6. **The rest.** Done: Drowned Bell and the new-game template have stats (same HP, AC and attacks as before), GUIDE.md, the
   studio's summaries (a class's main stat; what a stat does). No save version bump: loading already takes the class and race
   of now; it also caps the HP at what they give.

Then statuses (prone, poisoned…) use these saves: Bite → STR save.

## Blocker

Steps 1–6 change `games/terminal-void/data/*.json` and `texts/*.json`, which have the maker's unsaved Swap Barrows work. That work
has to be committed (by the maker, or by Claude when asked) before step 1, or the two get mixed. Resolved: committed in 21a1c4d.
