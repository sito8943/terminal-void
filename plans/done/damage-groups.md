# Damage groups and extra damage

Status: done.

## Goal

Damage types can sit in a group, like races in subraces: Physical → slashing, piercing, bludgeoning; Magical → fire, cold…
A race or an enemy can then resist "physical" once instead of each type. And a weapon, a spell or an enemy's attack can deal
more than one type: a sword that deals slashing plus a little nature.

## Decisions

- **Data**: a group is a row of `data/damageTypes.json` that others point to: `"slashing": { "of": "physical" }`. One level
  only: a group has no `of`.
- **A group never deals damage**: weapons, spells and attacks pick a type, not a group. It is only there to sort types and to
  be named in `weak`, `resists`, `immune`, `absorbs` and `stoppedBy`.
- **Which one counts**: a type's own id beats its group's, wherever it is written; among the same kind, the closest one wins
  (an enemy's own over its type's, a subrace's over its race's). `resists: { "physical": 30, "slashing": 50 }`: slashing 50,
  piercing 30. Weak and resists still multiply.
- **Extra damage** (step 2): `extraDamage: [{ "damage": "1d4", "damageType": "nature" }]` on weapons, throwables, spells
  and enemy attacks. Rolled only on a hit, doubled dice on a critical, like the main damage. Each part meets the defenses on
  its own and the battle says each.

## Steps

1. **Groups** (done): engine (`DamageTypeData.of`, `defend` and `stoppedBy` see groups), checker (`of` exists and has no `of`; no
   group as a `damageType`), studio (a Group field on a damage type, types listed under their group, groups not offered as a
   weapon's or spell's type), the SRD importer (bludgeoning, piercing and slashing under Physical, the rest under Magical),
   `games/README.md`.
2. **Extra damage** (done): engine, checker, studio (weapons, throwables, spells, every enemy attack), web (the battle line, the
   weapon's and the spell's summary), the SRD importer (a monster's "plus 1d8 acid"), README.
