# How much a race or an enemy resists, by damage type

Status: done

## Why

`weak` and `resists` are lists, and every type in them uses the one number of the game (`rules.damage`: double, half).
A maker wants a Dark Elf that takes 20% less dark damage, or a troll 50% more from fire.

## Shape

```json
"dark_elf": { "of": "elf", "resists": { "dark": 20 } }
"troll": { "weak": { "fire": 50, "acid": 100 } }
"wraith": { "resists": ["cold"] }
```

- A list still uses `rules.damage`. A table says it by type: `resists` 20 → 20% less (1-100); `weak` 50 → 50% more (1 or more).
- `immune` and `absorbs` stay lists.
- Races, subraces, enemies and enemy types.
- The closest one wins in the same list: a subrace's over its race's, an enemy's own over its type's.
- Weak and resists together multiply (in whole percents, rounded down at the end): 150% × 80% = 120%. With the rule's
  numbers (200% × 50%) they still cancel out, as before.
- A subrace whose race has a list and itself a table (or the other way): the list's types take the rule's percent.

## Steps

1. Engine: types, `defend`, the subrace merge, the race card in the web; tests.
2. Checker: shape, damage types that exist, percents; docs (`games/README.md`).
3. Studio: a % next to each weak or resisted type (empty: the game's rule), with undo.
4. Checked by tests (engine `damage/defenses.test.ts`, studio `things.test.ts`, the race card); the D&D importer keeps writing lists (its monsters keep half).
