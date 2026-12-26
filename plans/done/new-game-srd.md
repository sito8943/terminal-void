# New game from scratch, with SRD content

Status: done (steps 1-3 here; steps 4-6 done in `plans/done/srd-importer.md`). A new game comes empty unless the maker asks for the
prefab things ("Bring prefab things" in the name form).

## Goal

A maker opens the studio on an empty folder and gets a "New game" screen instead of an error. They name the game and choose
where it starts from:

- **Empty**: the least that plays and passes `check-game` with 0 errors (one area, one scenario, one room, one class, one weapon,
  one potion, one enemy). Everything else is added in the studio.
- **From the SRD**: the same, plus monsters, spells and weapons they pick from the D&D SRD 5.2.1, in this engine's format.

Later, the same SRD picker works on a game that already exists ("Add from the SRD").

## Decisions

- **SRD 5.2.1 (2024 rules)**, not 5.1: the 5e-bits/5e-database data (MIT) now has all of it (341 monsters, 339 spells), and the
  engine already follows the 2024 rules (no caster level). Licence CC-BY-4.0: the pack carries the attribution, and a game made
  with it gets it in `look.json` `credits` (the text Drowned Bell already uses).
- **A prefab pack, not the API at run time**: the studio works offline, the engine only covers part of D&D (every monster needs
  mapping and some get cut), and a fixed pack is tested and checked. The API's data is read once, by a script in this repo.
- **Only SRD content**: nothing outside the SRD (no product identity), and the names as the SRD writes them.
- **Both studios**: the screen lives in the kit's page, so the web studio (`terminal-void studio`) and the desktop one share it.
  Files are written through `GameFolder.write`, so no Node is needed.

## Steps

1. **Empty game** (`packages/project`): `newGameFiles({ id, name })` → path → text of a whole game (look.json, data/*, texts/en.json,
   public/icons/icon.svg). Pure. Test: written into a `memoryFolder`, `inspectGame` finds 0 errors and 0 warnings.
2. **The screen, web**: `terminal-void studio` on an empty folder starts without a game; the page shows "New game" (name, id,
   start from Empty); `POST /api/create` writes the files and the studio goes on as usual on the new game. A folder that has
   files but is not a game still says so.
3. **The screen, desktop**: `Start.tsx` offers "Make a new game here" for an empty folder, with the same screen, then opens it.
4. **SRD converter** (`scripts/srd/`, repo only): downloads the 5e-database 2024 JSON to a cache (not committed), maps it, and
   writes the pack (`packages/srd`: enemies, spells, weapons, damage types, enemy types, their English texts). It prints what it
   cut and why. Mapping:
   - Monster: HP, AC, CR → XP, initiative from Dex, the best attack (bonus, dice, damage type), Multiattack → attacks per turn,
     Dex/Con/Wis saves, resistances/immunities/vulnerabilities → resists/immune/weak, creature type → enemy type.
     Legendary actions, conditions other than sleep, and spellcasting the engine lacks are cut (listed).
   - Spell: damage spells with an attack roll or a Dex/Con/Wis save, Sleep, Shield, healing; level, damage dice, damage type,
     target (one/area). The rest is cut.
   - Weapon: simple and martial weapons (damage, damage type, price). Armor and gear have no item type: cut.
5. **SRD on the screen**: "Start from: SRD" opens a picker (search, filter by CR / level / type) of what goes in; the picks are
   added to the empty game with their texts and the attribution.
6. **Add from the SRD** in an existing game: the same picker, as edits (new rows and texts), so undo works.
7. Docs (`games/GUIDE.md`, README, ROADMAP), then this plan to `plans/done/`.

## Found on the way

- The checker doesn't ask for the game's `words` (`texts/<lang>.json`), but the app crashes without `words.ui.settings`.
  The empty game has them all. Later: the checker says so, or the app reads them as optional.

## Not now

- Starting from the Terminal Void starter on the screen (`create` keeps doing it from the command line).
- Races and classes from the SRD (the engine's classes are simpler than D&D's).
- Pictures from the SRD (it has none we may use).
