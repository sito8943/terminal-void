# Subraces

Status: done but step 5: the importer brings species without their lineages (`plans/done/srd-importer.md`, step 4); subspecies are next.

## Goal

A race can have subraces: Elf → Wood Elf, Dark Elf, Night Elf. What all elves share is written once, in Elf; each subrace adds
or replaces only what makes it different. Players pick the race, then its subrace; races without subraces stay one step.

## Decisions (to confirm before step 1)

- **Data**: subraces are rows of `data/races.json` with `"of": "elf"`. Same fields as a race. A race with an `of` is a subrace;
  a race that some others point to is a parent. One level only (no sub-subraces).
- **What a subrace is**: its parent's row with its own fields on top. Numbers replace (`initiative: 2` over Elf's 1); `stats`
  merge by stat; lists (`resists`, `conditionImmunities`…) add to the parent's. `magicResistance` true in either is true.
- **Heroes**: `character.race` is the subrace's id when it has one (`wood_elf`), so saves stay valid; `raceOf` resolves the
  merged row. A parent with subraces can't be picked on its own.
- **Texts**: `content.races.<subrace>` is its full name ("Wood Elf"); `byGender` works as for races. Pictures: its own, else
  its parent's (`wood_elf_female` → `wood_elf` → `elf_female` → `elf`).
- **defaultRace**: must be a race with no subraces, or a subrace.

## Steps

1. **Engine** (done) (`packages/engine/src/character`): `raceOf` merges `of`; `newGame` refuses a parent that has subraces
   (`error.pickSubrace`); tests with a fixed RNG.
2. **Checker** (done): `of` points to a race that has no `of`; no cycles; defaultRace is pickable; texts and pictures fall back as above.
3. **Web** (done): making a hero, after the race, a subrace step (`words.ui.lines.subraceStory`) only for races that have some; the
   character sheet shows the subrace's name. Same as a typed command and as buttons. en + es.
4. **Studio** (done; the fields of a subrace say in a hint that empty ones are its race's, no placeholders): a **Subraces** tab on a race's page: its subraces, add one (starts empty: only what differs), open one. A
   subrace's page shows its parent's value as the placeholder of each field. Screens map: the subrace screen.
5. **SRD importer**: races with subraces come as parent + subraces (step 4 of `plans/done/srd-importer.md`).
6. **Docs** (done: `games/README.md`): `games/GUIDE.md`, `ROADMAP.md`.
