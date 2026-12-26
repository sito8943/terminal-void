# Import from D&D (SRD 5.2.1)

Status: open (steps 1-4 done, step 5 next). Takes the place of steps 4-6 of `plans/new-game-srd.md`.

## Goal

Every table page of the studio that D&D has something for (stats, damage types, enemy types, items, enemies, spells, skills,
classes, races) has an **Import from D&D** button. It opens a picker of the SRD's entries in this engine's format; what the maker
picks is added as one change (one undo), with its English texts and anything it needs that the game doesn't have yet.

## Decisions

- **Data**: 5e-bits/5e-database, `src/2024/en`, pinned at `a6212beb4b278917c2cff41c2b04c4ef4f3e0d6f` (MIT; SRD content
  CC-BY-4.0). A script reads it once (cache in `.cache/srd/`, not committed) and writes a **pack** (`packages/srd`, committed):
  rows already in this engine's format, their English texts, and what the picker filters by (CR, level, type, class).
  The studio never goes online.
- **What can't be expressed is cut, and said**: each entry of the pack lists what was left out (legendary actions, Exhaustion,
  what a condition's pieces can't say, speed, senses…). The picker shows it. Entries with nothing usable are not in the pack.
- **Numbers as the SRD has them** (`games/terminal-void/NOTES.md`): HP, AC, attack bonus, damage with its modifier, XP. Gold,
  MP costs and spell levels are the game's scale (NOTES: cantrip 0, 1st 2, 2nd 3, 3rd 5, 4th 6, 5th 7…).
- **Ids are the SRD's** (`necrotic`, `goblin`, `fire_bolt`). An id the game already has is not imported again: it is used.
- **What it needs comes along**: a monster brings its damage types, its creature type and its attack names; a spell its damage
  type; a class its saves' stats and a starter weapon. The picker says what else will be added.
- **Texts**: English, in `texts/en.json`. Other languages show as missing in the checker, as with any new thing.
- **Attribution**: the first import puts the SRD 5.2.1 sentence (the one in `games/drowned-bell/look.json`) in `look.json`
  `credits`, once.

## Steps

1. **Pack, part 1** (done) (`scripts/srd/`, `packages/srd`): stats (6), damage types (13), enemy types (14, swarms into beast/undead;
   defenses: undead and ooze as NOTES says, others none), items (simple and martial weapons with damage, damage type and ranged;
   Potion of Healing 2d4+2; Alchemist's Fire and Holy Water as throwables), enemies (341 monsters: HP, AC, XP, CR, scores,
   save proficiencies, resistances/immunities/vulnerabilities, type, the attack actions: the first as `attack`, the others in
   `or`, Multiattack's count from its text, Stealth/Perception as sneak/spot, condition riders and immunities (any of the 14 conditions, which can be left out in the picker); gold from CR).
   Tests: the mapper on small records; the whole pack, imported into an empty game, checks with no errors in those tables.
2. **The picker** (done; studio): button on the nine pages, dialog with search, filters per table (CR, type, level, class), a list
   with checkboxes, what each leaves out, and what else comes along. One `change` for all. `project` allows `look.json`
   `credits` and `data/checks.json` (an empty game needs sneak and spot, and nothing can write them now).
3. **Spells** (done; 91): damage spells (attack roll, or a save read from the text with half on success), area spells as
   `enemies`, cantrips, rays as `hits`, Vampiric Touch's `drain`; condition spells (a save, the condition that hinders most);
   Sleep, Shield, Magic Missile by hand. Classes and the level each casts them at (full casters 2×level−1, paladins and rangers
   4×level−3); a class the game doesn't have is left out, and only enemies cast a spell with none. MP by level as NOTES says.
   The picker filters spells by class and level. Healing, buffs and spells for outside battle are not in the pack.
4. **Classes and races** (done): 12 classes (hit die, saves, armor from their training: heavy 16/18 with no DEX, medium 14/15
   with DEX up to +2, light 11/12, none 10; main stat 16, CON 14, the rest from the standard array; a starter weapon from their
   equipment, set in `game.json` where the game has none). 9 species (2024: no stat bonuses): dwarf resists poison and +1 HP a
   level, elf immune to asleep, gnome Magic Resistance, tiefling resists fire; the rest bring a name. The first race imported is
   the one heroes have. Skills by hand: Second Wind, Action Surge, Extra Attack, Sneak Attack, Hide, Steady Aim, Uncanny Dodge,
   Reliable Talent, Hunter's Mark; a class brings its own (optional). A spell or skill keeps only the classes the game has or
   gets in the same import.
5. Docs (`games/GUIDE.md`, README), then this plan and `new-game-srd.md` to `plans/done/`.

## Gaps (the engine, not this plan)

Healing spells, Exhaustion (levels), buffs and debuffs, legendary actions, breath weapons as area attacks,
armor items, weapon properties, subclasses, speed and senses.

## Open

- Terminal Void calls necrotic "dark" and radiant "holy": importing into it brings `necrotic` next to `dark`. Later, maybe: pick
  an existing id for an SRD one in the picker.
