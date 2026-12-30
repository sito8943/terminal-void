# Enemy traits

Status: open (steps 1-3 done; next: step 5, only if a monster needs it)

## Goal

What a D&D stat block lists under "Traits" can be written for our enemies. Traits that act in battle are enemy skills (passive
blocks), so the studio shows them in the enemy's "Skills and spells" tab. Only SRD 5.2.1 traits, and only the ones our monsters (or the maker's) use.

## What we already have

- Defenses (`resists`, `immune`, `vulnerable`), on the enemy or its type: the "Type and defenses" tab.
- `sleepless` (enemy or type), `regenerates` + `stoppedBy` (Troll), `healing` (type).
- Passive skills an enemy lists: `moreAttacks` always, `damage` on a hit on the wounded.
- `mechanics`: what it does when (`hpBelow`, `alone`, `fromRound`…).

## Steps

1. **Traits tab** (dropped): the maker prefers traits as skills, and sleep and regeneration where they were.
2. **Pack Tactics** (done) (Wolf, Kobold): advantage on its attacks while another enemy of the battle still stands. Our battles have no
   distances, so "an ally within 5 feet" becomes "an ally alive". A new passive block `packTactics` that enemies can use; the
   engine, the checker, the skill effects editor, and the wolf and kobold get it.
3. **Nimble Escape** (done) (Goblin): hide as a bonus action. Enemies can't hide yet: what being hidden does to the hero's attacks
   (disadvantage against it, its next attack with advantage) has to be decided first.
4. **Undead Fortitude** (zombies): when damage would drop it to 0, a CON save (DC 5 + the damage) leaves it at 1 HP instead;
   not against radiant damage or a critical hit. Only if the game gets a zombie.
5. **Magic Resistance**: advantage on its saves against spells. A passive block, like step 2.

Left out: Sunlight Sensitivity (the game has no light), Keen Senses (no hiding from enemies yet).

## Decisions

- Step 3: as in the SRD. A skill with only `conceal` is used after the enemy attacks, against 10 + the hero's spot; hidden,
  the hero attacks it with disadvantage (weapons and spell attacks), and its next attack has advantage and gives it away.
- Step 2: as in the SRD, the ally must not be incapacitated: asleep or paralyzed ones don't count, prone ones do.
