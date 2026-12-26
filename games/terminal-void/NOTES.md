# Notes on Terminal Void's numbers

Why the numbers in `data/` are what they are. The scale is the one of the D&D SRD 5.2.1 (CC-BY-4.0, see the credits in `look.json`):
HP, AC, attack bonuses, damage dice and XP. What the SRD doesn't have, or we changed, is here.

## Weapons, classes and races

- `bonus` (+1, +2, +3) is added to attack and damage rolls, as in D&D magic weapons.
- Ours: `twin_daggers`, `shadow_blade`, `ember_staff`, `void_staff`. The legendary ones have names from the SRD and our numbers; the
  boss drops one for each class, always, and a hero only finds the one of their class.
- `armor` is the AC from each level on. The warrior is a Fighter with the Defense style (+1), the hunter a Ranger with the Archery
  style, the mage a Wizard with Mage Armor on.
- The dwarf's bonus is the SRD's Dwarven Toughness, and its poison resistance the SRD's Dwarven Resilience (only the damage: the game has
  no poisoned condition); the elf's and the orc's are ours.
- Stats: each class's main stat is 16 (+3), as the old ability bonus was at level 1, and goes to 18 and 20 at levels 4 and 8 (+4,
  +5), so attacks, damage and spells are what they were. CON is 14 (+2) like the old `conBonus`. Races add the SRD's +2 (dwarf
  CON, elf DEX, orc STR); the orc's old +1 to hit is now its STR, which only helps the warrior.
- AC is armor + DEX: the warrior's plate (17, 19) takes no DEX (`armorStatMax: 0`); hunter and rogue wear leather 11 (12 at level
  5) + DEX 16 → 20, which gives 14 → 17 like before; the mage's Mage Armor is 13 + DEX 14. Initiative is DEX: warrior +1, hunter
  and rogue +3 like before (and +4, +5 as DEX goes up), mage +2. HP add CON +2 each level, the old `conBonus`. The elf loses
  its own +2 initiative: DEX +2 is +1 to it and to AC; the dwarf's CON +2 is +1 HP a level, on top of its +1.
- Checks: the check's stat + twice the proficiency for its expert (D&D's Expertise): the rogue sneaks at +7 at level 1 (was +6),
  the others with only their stat (warrior +1). Sneak and spot go against 10 + the enemies' best bonus (their SRD Stealth or
  Perception, or the stat): goblins hear badly (9) and hide well (16 to spot them); wolves and wights 13 both ways. Heroes from before there were races are human: it
  adds nothing, so they stay as they were.

## Spells and skills

- Wizard spells of the SRD, learned at the level a wizard could cast them. The MP costs are ours, and so is who gets hit: there are no
  distances, so an area reaches every enemy or the first `maxTargets`.
- Fighter, Ranger and Rogue features of the SRD. Ours: uses come back after each battle (not each rest), the hunter marks without
  spending spell slots, and the rogue aims (Steady Aim) from level 1 and hides from level 2, like the SRD's Cunning Action (Steady Aim is level 3 there): a
  sure advantage, and so Sneak Attack, from the first fight (simulated: 76% → 85% against a goblin at level 1).
- The hunter gets both of the SRD Hunter's level 3 choices, Colossus Slayer and Horde Breaker (this one at level 2, when pairs start),
  since there are no subclasses: groups were its weak spot (simulated: 76–83% → 88–93% against two goblins or kobolds at level 2,
  34–50% → 70–83% against three at level 3).
- Hide is against 15 like the SRD's, and enemies look for the rogue before each attack (spot against the hide roll), like the SRD's
  Search but without spending their action. With no cover in battles, Hide had no risk and was better than Steady Aim every time.
- One goblin, the SRD's Goblin Minion (7 HP, AC 12), called Goblin; the SRD's Goblin (10 HP, AC 15) is gone. It keeps its Nimble
  Escape, against 15 like the hero's Hide, and the hero looks for it before attacking it.
- One theme per area (plans/area-themes.md): goblins, kobolds and worgs; orcs and wolves; ogres and trolls; then the undead and
  slimes, after the Wight. Monsters keep their SRD numbers, so the late undead come 3 to 5 at a time.
- Holy weapons, 300 gold each, for the undead: they resist piercing (skeletons) and dark, and are immune to poison, so the rogue's
  daggers, Shadow Blade and the Wight's Dagger of Venom did little. Each stays below its class's boss weapon.
- Good saves (`saves`) are the SRD's saving throw proficiencies of each class, among the three saves the game has: the Fighter's
  Constitution, the Ranger's and the Rogue's Dexterity, the Wizard's Wisdom.
- Enemies use the same skills and spells as heroes. Raise the Dead is a spell with no class (`raise_the_dead`, `summon`), and only the
  Wight casts it, through a mechanic. The Drowned Bell's Sexton keeps its call as a skill (`toll_the_bell`): ringing a bell isn't magic.

## Enemies

- Fixed stats, no level: a goblin is always a goblin. HP, AC, attacks, saves and XP from the SRD; the gold is ours.
- Not included: special rules like the wolf's Pack Tactics or the ghoul's paralysis. Damage of two types is added in one roll.
- Ours: `slime` (the closest one, the Gray Ooze, is too much for a level 1 hero alone) and `orc` (the SRD 5.2.1 has none).
- `wight`, the boss: 45 HP, as in the 2014 SRD (82 in 5.2.1 was too much for a gate boss). Through a mechanic (`hpBelow: 0.5`, `cost: "action"`), below half its HP it casts Raise the Dead, once: four
  skeletons join and it spends its action on it. It replaced `lich` (`renamedEnemies` in `game.json`).
- `drops` are ours: potions at 10–25% from the common ones, an axe at 5% from the orc, and the best weapon of the shop for the hero's
  class at 20% from the troll. The slime and the wolf carry nothing.
- `troll` in the Kernel Abyss: most heroes alone should flee or sneak past it.
- The Wight is a gate: the Swap Barrows open only from its room. `wandering_wight` is the same monster without the boss's
  summon and weapons, alone in the barrows.

## Damage types and enemy types

- D&D's damage types, with "dark" for necrotic and "holy" for radiant; no acid, psychic or thunder. Weapons and attacks take the SRD's
  type (a wolf bites: piercing; an ogre's club: bludgeoning). The slime's attack is poison (acid in the SRD). Ours: the Shadow Blade
  is dark, every staff is bludgeoning.
- `rules.damage`: ×2 when weak and ×½ when resisting, as the SRD's vulnerability and resistance.
- Enemy types are SRD creature types: humanoid, beast, ooze, undead, giant. The ooze's defenses are the Gray Ooze's and the Black
  Pudding's together; the undead's are ours from the SRD's undead (poison immune, sleepless, weak to holy, resist dark).
- The slime keeps the ooze's resistances, though its fight, the first one, is harder for the warrior, the hunter and the rogue.
- Ours: the skeleton is weak to bludgeoning and resists piercing (the SRD's skeleton is only weak to bludgeoning); the troll is weak to
  fire, which also stops its regeneration (the SRD's troll: fire or acid stops it).
- What it means for each class: the warrior's hammer is best against skeletons; arrows and daggers do half against slimes and
  skeletons; the mage's fire is twice as good against slimes and trolls, and dark spells are halved against undead, so the Wight
  asks for fire, cold or lightning.
- Holy Water is the SRD's (2d8 radiant → holy, 25 gp). Ours: it always lands (no save or attack roll) and every class can buy and throw it.
- `lightning_bolt`: the SRD's, at the level a wizard could cast it (5, with Fireball): the same damage, another type.

## Shop, checks and what there is in rooms

- The shop only offers the weapons each class is trained with, and none cheaper than the best one the player owns. Starter weapons it
  never offers are worth the same as the sword.
- Checks: `sneak` walks past enemies that haven't seen the hero, `spot` notices an ambush in time, `force` opens a chest, `decipher`
  reads an inscription.
- `chest`: 15–40 gold, or a potion on a d20 of 11 or more. It can be forced again, at 1d4 HP per failure every two levels.
- `inscription`: one try. MP for casters, a third of the XP to the next level for the rest.

## Rules

- `xpShare`: a hero needs this share of the SRD's XP, because walking alone there are no quests, only fights.
- `mpTable`: MP instead of spell slots.
- `exploreTable`: a d20. Ambush 5%, battle 60%, nothing 25%, treasure 10%.
- `treasureDice`: 5–20 gold.
- `fumbleRoll` always misses; `critRoll` always hits and rolls the damage dice twice. Some weapons and skills crit earlier.
- `fleeTarget`: 50%.
- `restAmbushBase`, `restAmbushCap`: the first rest is ambushed on 1–3 (15%), the second on 1–4 (20%), up to 1–10 (50%).
- A calm rest heals like spending half of the hero's hit dice, and casters recover a die of `restManaSides` as many times.
