# Area themes

Status: done.

Each area gets one kind of enemy, and the Wight guards the way to the undead, whose last boss is the Wraith.

| Area | Levels | Enemies | Boss |
|---|---|---|---|
| Boot Sector | 1–3 | Goblins, kobolds, worgs (from level 2) | — |
| Deep Net | 3–6 | Orcs, wolves | — |
| Kernel Abyss | 6–9 | Ogres, orcs; trolls from level 8 | Wight (a gate: its room leads on) |
| Swap Barrows | 9–12 | Undead + slimes: skeleton packs, ghouls, a wight alone, slimes | Wraith (the last boss) |

Decisions (2026-12-25):
- Plan A for levels: monsters keep their SRD numbers; late undead come in bigger groups, and the Wraith calls specters.
- The Wight is no longer the last boss: `final` marks the one that ends the story (the Wraith).
- Worg and Wraith from the 2014 SRD stat blocks. Left out: the Wraith's max-HP drain, its resistance to non-magical weapons
  (ours are never magical), flying, sunlight.

## Steps

1. Done: Wight renamed, `wight_2` removed, Wraith (last boss, `swap_throne`) and Specter (Create Specter at half HP); engine
   `final` and enemy `conditionImmunities`. Pictures of the Wraith and the Specter are missing (the user's).
2. Done: Worg (Huargo, a monstrosity); the groups of each area by the table above, groups of up to 5 undead. Not done: an escort for the Wraith (a boss room brings only its boss).
3. Done: 12 more rooms, 4 per scenario, as side rooms off the way (the path to each place stays the same), in en and es.
   Holy weapons in the shop for the undead (not in the plan, asked while playing).
4. Done: Swap Barrows opens from the Wight's room (`panic_throne` → `paged_gate`), not from `scheduler_wheel`; fleeing the Wight
   still goes back to `core_dump`. The Wandering Wight (Tumulario errante) comes alone in the barrows: the Wight's numbers
   without its summon or its weapons; its picture is a copy of the Wight's, to replace.
