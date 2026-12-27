# Starting items by class and race

Status: open (steps 1-3 done; next: step 4)

## Why

Every hero starts with `potionItem` × `starterPotions` from `game.json`, and both are required: a game
without items has an error it can't fix without making a potion first. That came from the Python midterm
(class weapon + the same potions for everyone). A game should say what each class and race starts with, if anything.

## Shape

```json
// data/classes.json
"rogue": { "startingItems": { "holy_water": 1 } }
// data/races.json
"dwarf": { "startingItems": { "potion": 1 } }
```

- `startingItems`: optional, item id → how many (a whole number, 1 or more).
- A new hero gets: the global potions (if the game still has `potionItem` and `starterPotions`), then the class's, then the race's (a subrace's go on top of its race's: the same item, the subrace's count).
- Weapons go to the spare weapons; potions and throwables to the bag (`receive`, as buying).
- `potionItem` and `starterPotions` become optional; old games keep giving them to everyone.
- The starter weapon (`starterWeapons`) stays required: a hero always holds one.

## Steps

1. Engine: types, `createCharacter`, tests (fixed RNG not needed: no rolls).
2. Loader/checker: `potionItem`/`starterPotions` optional (a count above 0 needs its potion); `startingItems` ids exist, counts whole ≥ 1; docs (`games/GUIDE.md`, `games/README.md`).
3. Studio: "Starting items" on the class and race pages (pick an item, set how many, remove), with undo; the potion page's "new heroes carry" keeps working.
4. Web: nothing new to show (the bag already shows them); check the new-hero screen and the play script.
5. Not decided: a starter weapon optional too (heroes fight with fists): touches battle. Only if the user asks.
