# Check proficiency on classes and races

Status: done.

## Goal

A check (`data/checks.json`) says only what it is: its stat, its target and what it goes against. Who is good at it is said by
classes and races, as in D&D, and several of them may be. `sneak` and `spot` stop being required: a game may have neither.

## Decisions (agreed with the user)

- **Data**: a class or a race may have `checks: { "<check id>": "proficient" | "expert" }`. A subrace's `checks` merge over its
  race's, by check. The hero's level in a check is the best of their class and race (expert > proficient > none).
- **Bonus** (with stats): the stat's modifier, plus the proficiency once (proficient) or twice (expert). Without stats (rules
  `checkBonus` / `checkExpertBonus`): expert gets `checkExpertBonus`, proficient gets the new optional `checkProficientBonus`
  (missing: `checkBonus`), the rest `checkBonus`; plus the levels bonus as today.
- **minimumRoll** effects (Reliable Talent) apply to checks the hero is proficient or expert in (today: expert class only).
- **Old data**: `expert` on a check still works; the loader turns it into that class's `checks.<id>: "expert"` unless the class
  says something for that check. The checker warns that it is the old way and says where to move it. Terminal Void and The
  Drowned Bell move to the new way, with the same numbers.
- **sneak optional**: without it, meeting enemies offers no "Sneak past" (Fight or Flee only); the action fails with an error.
- **spot optional**: without it, an ambush is never a surprise (no roll, the battle starts as usual); other spot rolls are skipped
  the same way. Enemies' spot bonus: none.
- **Checker**: stops requiring `sneak` and `spot`; `checks` on classes and races name existing checks and one of the two levels.
- **Studio**: a **Checks** field on class and race pages (each check of the game: none / proficient / expert).

## Steps

1. Engine + loader + checker + both games' data + docs; tests with a fixed RNG (same results for Terminal Void).
2. Studio field on class and race pages.
