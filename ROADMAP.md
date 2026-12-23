# Terminal Void — roadmap

What is done, what comes next, and how each part of the game works.
Last update: 2026-12-23.

## At a glance

| Step | What | State |
|---|---|---|
| 0 | Port of the Python game, in English and Spanish | ✅ Done |
| 1 | Dice for everything, text typed like a terminal, keyboard control | ✅ Done |
| 2 | Resting in camp, with ambushes | ✅ Done |
| 3 | A map to walk through | ✅ Done |
| 4 | Enemies per area, fights against groups | ✅ Done |
| 5.1 | Weapons for hunter and rogue | ✅ Done |
| 5.2 | Mage class, spells and MP | ✅ Done |
| 5.3 | Skills for warrior, hunter and rogue; step-by-step battle menus | ✅ Done |
| 5.4 | More mage spells, learned by level | ✅ Done |
| 5.5 | Third area with D&D monsters | ✅ Done |
| 5.6.1 | Skill checks: sneak past enemies, spot an ambush. Fire stops Troll regeneration | ✅ Done |
| 5.6.2 | More checks: locked chests to force, old inscriptions to decipher | ✅ Done |
| 5.7 | Warrior, hunter and rogue learn skills at levels 3, 5 and 8 | ✅ Done |
| 5.8 | Mage spells for levels 6, 7 and 8 | ✅ Done |
| 5.9.1 | A boss in Panic Throne: the Lich | ✅ Done |
| 5.9.2 | Groups the D&D way: written groups of weaker monsters with all their HP, and the Kobold | ✅ Done |
| 5.9.3 | Weapon bag: keep, equip and sell weapons | ✅ Done |
| 5.9.4 | Reward for beating the Lich: a legendary weapon per class, a title and an ending | ✅ Done |
| **5.10** | **Real D&D rules: turns, HP, monsters and areas, with the Wight as the boss** | ⏭️ **Next** (designed, not built) |
| 6 | ASCII portraits for the hero and the monsters | Later |
| 7 | Settings screen: language, text speed, which dice to show, sound | Later |
| 8 | Remove classes: pick a skill on each level up | Later |
| 9 | Online: meet other players in the same place | Later |
| 10 | Android app | Later |

## Next: step 5.10, real D&D rules

Until now the game used D&D names and dice on top of the HP scale of the Python game: a level 8 Goblin has 130 HP, and in
D&D it has 10. This step moves everything to the SRD 5.2.1 scale. **Not built yet:** "The game today" describes the current rules.

### Turns

Each hero, monster and future NPC rolls its own initiative and acts alone, in order. The menu only opens on your turn, and
stays open until you choose "End turn" or have nothing left to use.

| Type | What uses it |
|---|---|
| Action | Attack (two hits from level 5 for warrior and hunter), most spells, flee |
| Bonus action | Potion, Second Wind, Hunter's Mark, the rogue's Hide |
| Reaction (enemy's turn) | Shield, Uncanny Dodge |
| Action Surge | One extra action, from level 2 |

- An attack is d20 + bonus against the target's armor (AC). The dodge roll goes away.
- Moves that aren't in the SRD, like Volley, go away. Sneak Attack works by itself when you have advantage.
- **To decide:** reactions work by themselves (recommended, and you can switch them off), or the game asks each time.

### Monsters

They have fixed stats and no level. A stronger area has stronger monsters and bigger groups.

| Monster | HP | AC | Damage per hit | Numbers from |
|---|---|---|---|---|
| Slime | 9 | 8 | 1d6+1 | Ours |
| Goblin Minion | 7 | 12 | 1d4+2 | SRD |
| Kobold | 7 | 14 | 1d4+2 | SRD |
| Goblin | 10 | 15 | 1d6+2 | SRD |
| Wolf | 11 | 12 | 1d6+2 | SRD |
| Skeleton | 13 | 14 | 1d6+3 | SRD |
| Orc | 15 | 13 | 1d12+3 | Ours: it isn't in the SRD 5.2.1 |
| Ghoul | 22 | 12 | 1d6+2 plus 1d6 | SRD |
| Ogre | 68 | 11 | 2d8+4 | SRD |
| Troll | 94, heals 15 per turn | 15 | 2d6+4, three attacks | SRD |
| Wight (boss) | 82 | 14 | 1d8+2 plus 1d8, two attacks | SRD |

### Heroes

| Class | HP at level 1 / 8 / 10 | How they grow |
|---|---|---|
| Warrior | 12 / 68 / 84 | Best armor, two attacks from level 5 |
| Hunter | 12 / 68 / 84 | Bow, two attacks from level 5 |
| Rogue | 10 / 59 / 73 | Sneak Attack from 1d6 to 5d6 |
| Mage | 8 / 50 / 62 | Fire Bolt grows at level 5; keeps MP instead of spell slots |

Weapons, spells, potions, resting and XP move to the same scale.

### Areas

| Area | Recommended level | Monsters |
|---|---|---|
| Boot Sector | 1–3 | Slime, Kobold, Goblin Minion, Goblin |
| Deep Net | 3–6 | Goblin groups, Wolves, Orc, Skeletons |
| Kernel Abyss | 6–10 | Skeleton groups, Ghouls, Ogre, rarely a Troll (better to flee) |
| Panic Throne | 8+ | The Wight, which raises two Skeletons |

The Wight takes the Lich's place, because a Lich is made for a level 20 party. The legendary weapon, title and ending stay.
Saves keep level, gold and weapons, and having beaten the Lich counts as having beaten the boss.

### First simulations

Fights won in a quick prototype outside the game (2,000 fights each, full HP, 2 potions). To be measured again once built.

| Fight | Level | Warrior | Hunter | Rogue | Mage |
|---|---|---|---|---|---|
| Goblin | 1 | 91% | 94% | 91% | 93% |
| Goblin + Minion | 1 | 71% | 74% | 65% | 71% |
| 3 Wolves | 3 | 92% | 74% | 79% | 94% |
| 2 Orcs | 4 | 91% | 77% | 84% | 92% |
| 2 Ogres | 6 | 84% | 77% | 78% | 84% |
| Troll | 8 | 2% | 10% | 4% | 55% |
| Wight + 2 Skeletons | 8 | 96% | 85% | 96% | 96% |

From level 8 the Kernel Abyss needs bigger groups: most of the fights tried there were won about 100% of the time.

## The game today

### Classes

| Class | Style | Moves from level 1 |
|---|---|---|
| Warrior | Tough, hits steadily | Second Wind (heals about 17% of its HP, keeps the turn), Action Surge (second strike at half damage) |
| Hunter | Easy critical hits | Hunter's Mark (extra damage on one enemy), Volley (hits everyone at 80%) |
| Rogue | Hard to hit | Sneak Attack (extra damage if first or hidden), Hide (dodges more, next attack crits) |
| Mage | Fragile, strong spells that cost MP | See below |

Skills have limited uses per battle. More are learned by level:

| Level | Warrior | Hunter | Rogue |
|---|---|---|---|
| 3 | Cleave: a second enemy takes half damage | Colossus Slayer: extra damage to a hurt enemy | Cunning Strike: the enemy may lose its next turn |
| 5 | Reckless Attack: crits on 15+, but −5 DEF until the next move | Horde Breaker: strike two different enemies | Uncanny Dodge: half damage this round, keeps the turn |
| 8 | Indomitable: by itself, a killing blow leaves 1 HP | Multiattack: strike the same enemy twice | Evasion: nothing hits this round, keeps the turn |

The mage learns spells, which never miss:

| Level | Spell | Effect |
|---|---|---|
| 1 | Firebolt | Strong hit on one enemy. Fire: no regeneration on its next turn |
| 1 | Magic Missile | Three darts at random enemies |
| 1 | Shield | +5 DEF this round, keeps the turn |
| 2 | Mend | Heals |
| 3 | Sleep | An enemy may lose 2 turns; damage wakes it |
| 4 | Burning Hands | Hits the first two enemies. Fire, like Firebolt |
| 5 | Chain Lightning | Hits every enemy |
| 6 | Vampiric Touch | Hits one enemy and heals half of the damage |
| 7 | Fireball | Hits every enemy, harder than Chain Lightning. Fire, like Firebolt |
| 8 | Disintegrate | The strongest hit on one enemy |

### Areas

| Area | Alone | How many come |
|---|---|---|
| Boot Sector | Slime, Goblin | 1 (75%), 2 (25%) |
| Deep Net | Goblin, Wolf, Orc | 1 (50%), 2 (25%), 3 (25%) |
| Kernel Abyss | Skeleton, Ghoul, Ogre, Troll (regenerates) | 1 (50%), 2 (25%), 3 (25%) |

Each area has 2 scenarios with 3 rooms each. The way goes from one area to the next.

### Groups

As in D&D, monsters in a group are weaker ones, but they keep all their HP. An enemy alone has your level. In a group they
have **half your level** (rounded down, at least 1), and one less in the Kernel Abyss. The screen shows each one's level.

The game rolls how many come, then picks one of these groups:

| Area | Two | Three |
|---|---|---|
| Boot Sector | 2 Slimes · Slime + Goblin · Slime + Kobold · 2 Kobolds (from level 2) · Goblin + Kobold (from 3) | — |
| Deep Net | 2 Kobolds · Goblin + Kobold · 2 Wolves (from 5) · Orc + Kobold (from 5) | 3 Kobolds · Goblin + 2 Kobolds (from 5) · Wolf + 2 Kobolds (from 7) |
| Kernel Abyss | 2 Skeletons · Ogre + Kobold · Troll + Goblin | Skeleton + 2 Kobolds · Ghoul + 2 Kobolds · 3 Goblins (from 5) |

### The Lich

It waits in Panic Throne, the last room, until you beat it. The room before warns you. You can't sneak past it; fleeing
takes you back to that room, and if you lose it recovers all its HP. It is level 8, or your level if higher.

- **Power Word:** it attacks twice, then spends a turn gathering power, and its next attack does double damage.
- **Raise Dead:** once, at half HP, it spends a turn calling two weak skeletons.
- **Unshakable:** Sleep and Cunning Strike's daze don't work on it.

| Level | Warrior | Hunter | Rogue | Mage |
|---|---|---|---|---|
| 5 | 0% | 1% | 1% | 0% |
| 8 | 32% | 71% | 57% | 40% |
| 10 | 70% | 86% | 62% | 85% |

(Fights won in simulations, with full HP and MP, 2 potions and the best shop weapon for the level.)

Beating it gives 200 gold, a lot of XP, the title "Lich slayer", an ending, and a legendary weapon for your class. The game
goes on after that. The weapon goes to your bag and can't be sold, and the shop has nothing better to offer.

| Class | Legendary weapon | Best one in the shop |
|---|---|---|
| Warrior | Vorpal Sword: 2d10+4, crits on 18+ | War Hammer: 2d8+1 |
| Hunter | Oathbow: 2d12+8, crits on 15+ | Crossbow: 2d10+6, crits on 16+ |
| Rogue | Dagger of Venom: 3d6+4, +7 DEF | Shadow Blade: 2d6+3, +6 DEF |
| Mage | Staff of the Magi: 2d8+4, +10 to spells | Void Staff: 1d8+3, +6 to spells |

### Main rules

- **Walking:** each new room rolls a d20: 1 ambush, 2–13 enemies, 14–18 nothing, 19–20 treasure.
- **Enemies ahead:** they haven't seen you, so you choose: fight, or sneak past (no fight, no XP or gold). If they hear you, they strike first.
- **Ambush (walking or in camp):** you may spot it in time. If not, an enemy gets a free hit.
- **Locked chests:** one per area. Forcing one gives 15–40 gold or a potion. Each failure costs HP, but never kills, and you can try again.
- **Old inscriptions:** one per area, a single try. The mage recovers MP; the others get a third of the XP for the next level.
- **Skill checks:** d20 + bonus, 13 or more works. The best class adds 6 and the rest 1; everyone gets +1 every 3 levels.
- **Attacking:** d20: 1 misses, 20 is a critical hit (some weapons crit earlier). The target dodges with d20 + DEF ≥ 20.
- **Fleeing:** works on 11 or more.
- **Camp:** each rest heals (and gives the mage MP), but the ambush risk grows every time.
- **Losing:** you wake up at your last camp, healed, with half your gold.
- **Shop:** potions, and weapons better than the best one you own. Hunter, rogue and mage also have their own.
- **Weapons:** a weapon you buy goes to your bag and the game asks if you want to equip it. You can change weapon from the
  inventory, walking or in camp, but not in battle. The shop buys the ones in your bag for half their price, as in D&D
  (sword and starter weapons 20, axe 40, war hammer 75). Losing a fight never costs you weapons.

| Check | Best class | Level 1: best / rest | Level 10: best / rest |
|---|---|---|---|
| Sneak | Rogue | 70% / 45% | 85% / 60% |
| Spot | Hunter | 70% / 45% | 85% / 60% |
| Force | Warrior | 70% / 45% | 85% / 60% |
| Decipher | Mage | 70% / 45% | 85% / 60% |

### Balance

Fights won before and after step 5.9.2 (all the fights of the area, also the ones against a single enemy):

| Fight | Level | Warrior | Hunter | Rogue | Mage |
|---|---|---|---|---|---|
| Boot Sector | 1 | 100 → 99% | 99 → 99% | 98 → 98% | 97 → 96% |
| Deep Net | 1 | 83 → 82% | 73 → 73% | 62 → 59% | 48 → 53% |
| Deep Net | 5 | 97 → 99% | 95 → 96% | 83 → 88% | 74 → 79% |
| Deep Net | 7 | 98 → 99% | 96 → 97% | 84 → 89% | 92 → 100% |
| Kernel Abyss | 1 | 41 → 30% | 31 → 24% | 28 → 19% | 15 → 14% |
| Kernel Abyss | 5 | 70 → 90% | 61 → 77% | 52 → 63% | 24 → 45% |
| Kernel Abyss | 8 | 87 → 97% | 80 → 95% | 63 → 74% | 65 → 95% |
| Kernel Abyss | 10 | 87 → 98% | 80 → 96% | 63 → 75% | 64 → 98% |

The tables below are older: they were measured with the previous groups.

Share of fights won in simulations, starting with full HP and MP and 2 potions. Each row uses the weapon a
hero could have at that level.

| Fight | Level | Warrior | Hunter | Rogue | Mage |
|---|---|---|---|---|---|
| Deep Net | 1 | 76% | 73% | 70% | 72% |
| Deep Net | 10 | 97% | 96% | 92% | 97% |
| Kernel Abyss | 1 | 31% | 33% | 35% | 22% |
| Kernel Abyss | 5 | 55% | 50% | 51% | 35% |
| Kernel Abyss | 10 | 71% | 63% | 64% | 50% |

What the skills of step 5.7 changed in the Kernel Abyss (another simulated player, so compare only before and after):

| Level | Warrior | Hunter | Rogue |
|---|---|---|---|
| 3 | 50 → 53% | 50 → 55% | 45 → 52% |
| 5 | 55 → 58% | 48 → 60% | 44 → 59% |
| 8 | 69 → 80% | 64 → 81% | 55 → 85% |
| 10 | 71 → 82% | 62 → 80% | 55 → 85% |

A later change gave the warrior a stronger Second Wind, following the D&D rule (1d10 + level) scaled to our HP. Same area,
with one more simulated player: level 1, 32 → 40%; level 5, 58 → 71%; level 8, 80 → 88%; level 10, 82 → 89%.

The mage with the spells of step 5.8, same area:

| Level | Before | After |
|---|---|---|
| 6 | 42% | 50% |
| 7 | 43% | 54% |
| 8 | 55% | 71% |
| 10 | 53% | 72% |

## Open questions

- The mage is behind in the Kernel Abyss at level 5: 45%, and the others 63–90%. From level 8 it isn't anymore.
- The warrior is still the weakest against the Lich at level 8.
- The Kernel Abyss may now be too easy from level 8, except for the rogue.
- Treasure is the same in every area.
- Lint and CI are still missing (`plans/code-health.md`).
- Idea: show the room where you would wake up.

## Technical notes

For whoever changes the code. Numbers live in `packages/engine/src/data/`.

**Engine**

- Battle phase: `{ enemies, heroFirst, effects }`. Fallen enemies stay in the list with 0 HP so positions don't move.
  `effects` holds what lasts in a fight: skill uses, hidden, marked, shielded, asleep, burned,
  stunned, reckless, guarded, evading.
- Encounter phase: `{ enemies }`, before a battle; only `fight` and `sneak` are allowed. Checks live in `checks/`, their numbers in `CHECKS`.
- Boss: `boss` in `ROOMS` and `boss: true` in `ENEMIES`; rules in `BOSS_*` and `bossTurn`. The win is remembered through `defeatedEnemies`, so saves
  didn't change. `effects.bossTurns` counts its attack and gather turns (`isCharged`), `effects.raised` the skeletons.
- Boss reward: `LEGENDARY_WEAPONS` and `TITLES`, given in `victory`. Titles come from `defeatedEnemies`. Saves that beat the Lich before
  the reward existed get the weapon when loading.
- Chests and inscriptions: `feature` in `ROOMS`, rules in `features/`. Each works once per hero.
- A failed sneak gives the free strike directly, with no Spot roll.
- Initiative is rolled once per battle, one roll for the whole enemy group. A surprise gives one free strike.
- Groups: `groups` in `AREAS` (`minLevel`: hero level to meet them), level from `GROUP_LEVEL_SHARE` and `groupsBelow`. Only the
  skeletons the Lich raises have less HP (`BOSS_SUMMON_HP`). Repeated types are numbered (Goblin 1, Goblin 2).
- Enemies gain +1 ATK per level, +2 in the Kernel Abyss, and never DEF: with DEF, levelling up made fights harder.
- Skills and spells have a `level`. `passive` skills (Indomitable) work by themselves and never show in the battle menu.
- `skillError` and `spellError` say why a move can't be used. The engine rejects it and the UI hides skills with the same check.
- Weapons can have `crit`, `defense` and `spellPower`. Goblins use `rusty_knife` so they don't get the dagger's DEF.
- The shop offers weapons that cost more than your best one, or the same if they are of your class. `weapon` is the equipped one and
  `spareWeapons` the rest of the bag; `sellPrice` is null for weapons the shop doesn't want. New starter weapons need a value in `STARTER_WEAPON_VALUES`.
- Every roll travels in its message with its thresholds, so the UI can explain it or hide it.

**Saves**

- Version 4: character, room, respawn room, used-up rooms (`searched`) and spare weapons (both empty in older saves) and log. Versions 1–3 and the Python save are converted.
- Loading always lands outside battle. Known weapons load with their current numbers.

**Web**

- One view builder per screen in `views/`; all texts in `lang/en` and `lang/es`.
- Battle menus go move → which one → which enemy, and skip steps with nothing to choose. The state (`BattleMenu`) lives in
  `GameProvider`. Whole typed commands ("attack goblin 2") work through `ScreenView.shortcuts`.
- `useTypewriter` types the history first, then the panel, then shows the options. Enter, arrows or a click skip it.
  It respects prefers-reduced-motion.
- Dice details have 10 categories that can be hidden (`SettingsProvider`); the screen to change them is step 7.

**Notes for later steps**

- Step 7: language, text speed (`CHAR_DELAY_MS`) and dice visibility (`setDiceVisible`) are ready; only the screen is missing.
  For sound, look at `sito-sound-provider` first.
- Step 10: PWA or WebView, like the midterm APK.

**Not ported from Python:** monsters from the D&D API (the engine can't use the network) and the "Exit" option.

**D&D material:** only from the SRD 5.2.1 (CC-BY-4.0). The attribution must stay word for word in the Credits screen and the README.
The README also lists which parts come from D&D: update it when they change.
