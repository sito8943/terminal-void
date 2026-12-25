# Statuses (conditions)

Status: in progress (step 1 done)

D&D's conditions in battle, on the hero and on enemies, starting with those our monsters' SRD stat blocks give. Decided with the
maker (2026-12-25): enemies can have them too (the hero can knock them prone); the rules are D&D's; first the conditions that
D&D gives the monsters we have.

## Rules (D&D)

- **Prone.** Its attacks have disadvantage. Attacks against it have advantage, or disadvantage if ranged. It stands up at the start
  of its turn (D&D: half its movement; we have none, so it costs nothing). Wolf's Bite: DC 11 STR save or prone. The hero shoves
  (D&D 2024: the target saves STR or DEX, its best, against 8 + STR + proficiency).
- **Paralyzed.** Can't act; it saves again at the end of each of its turns. Attacks against it have advantage, and hits are
  critical. Ghoul's Claws: DC 10 CON save (not on elves). Drowned Bell's kelp strangler and reef crab may get grappled later.
- Advantage and disadvantage together cancel, as in D&D.

## Steps

1. **Prone.** Done. `Condition`, the battle's conditions (hero and enemies), `ranged` on weapons and enemy attacks, an attack's `onHit`
   (condition, save, DC), standing up, the `shove` effect (the warrior's Shove, a bonus action like Shield Master), messages in en
   and es, the checker, the data (wolf's Bite; bows, slings, shortbows, javelins ranged). Studio: ranged and on-hit fields.
2. **Paralyzed.** Saves at the end of the turn, crits on hits, races immune (elves: Fey Ancestry is charm and sleep in the SRD, so
   none here unless the game says). Ghoul's Claws. `asleep` may join the same table.
3. **The rest.** Foe and hero lines show their conditions; Drowned Bell; README and GUIDE; then done.
