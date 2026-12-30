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
| 5.9.1 | A boss in Panic Throne: the Lich (replaced by the Wight in 5.10) | ✅ Done |
| 5.9.2 | Groups the D&D way: written groups of weaker monsters with all their HP, and the Kobold | ✅ Done |
| 5.9.3 | Weapon bag: keep, equip and sell weapons | ✅ Done |
| 5.9.4 | Reward for beating the Lich: a legendary weapon per class, a title and an ending | ✅ Done |
| 5.10 | Real D&D rules: turns, HP, monsters and areas, with the Wight as the boss | ✅ Done |
| 5.11 | Play in the terminal (`pnpm play`), and fixes from playing full games | ✅ Done |
| 5.12 | XP and gold for each enemy as it falls | ✅ Done |
| 6.1 | A pixel art background for each area | ✅ Done |
| 6.2 | Pixel art for the monsters, in encounters and battles | ✅ Done |
| 6.3 | Installable web app (PWA) that works without internet | ✅ Done |
| 6.3.1 | Update dialog for new versions of the web app | ✅ Done |
| 6.4 | Sounds, with `sito-sound-provider` | ✅ Done |
| 6.5 | Screen effects: shake, flash, miss | ✅ Done |
| 7 | Settings screen: language, text speed, which dice to show, volume and effects | ✅ Done |
| 7.1 | Shorter battle panel: each enemy's HP under its picture | ✅ Done |
| 7.2 | A target for each dart of Magic Missile and each ray of Scorching Ray | ✅ Done |
| 7.3 | The shop says how many of each potion you already have | ✅ Done |
| 7.4 | On phones: options are buttons, and the keyboard only opens to type your name | ✅ Done |
| 7.5 | Text speed asked the first time; the log shows every fight or only the last one | ✅ Done |
| 7.6 | Races: human, dwarf, elf and orc. Each game defines its own, or none | ✅ Done |
| 7.7 | A portrait for each race, while picking it and on the character sheet | ✅ Done |
| 7.8 | Tutorial: "How to play", tips the first time something happens, and clearer dice and armor text | ✅ Done |
| 7.9 | A map of each area, with the rooms already visited and the ones next to them | ✅ Done |
| 7.10 | Several saved heroes: up to six, each with their own game; continue, create and delete them from the title | ✅ Done |
| 7.11 | Icons for the options: each game chooses, option by option, icon and text, only the icon or only the text | ✅ Done |
| 7.12 | Auto-save after each battle, and options only in camp: each game chooses (Terminal Void: character, inventory, log and save) | ✅ Done |
| E1 | Engine: the game is a pack of data, in its own folder | ✅ Done |
| E2 | Engine: skills, spells, items, room features and bosses made of building blocks | ✅ Done |
| E3 | Engine: name, texts, colors, pictures and sounds come from the pack | ✅ Done |
| E4 | Engine: a tiny second game as proof, a pack checker and a guide | ✅ Done |
| E5 | A game in its own project: `create`, `terminal-void` command and a read-only studio (not on npm yet) | ✅ Done |
| E6 | New projects start as a copy of Terminal Void | ✅ Done |
| E7 | A game is only JSON and pictures, no code, so the studio can edit it | ✅ Done |
| E8 | The studio edits texts and menu choices (icons, only in camp, auto-save) | ✅ Done |
| E9 | The studio is a canvas made with `@sito/ui`: rooms are cards, paths are lines, and a room's form is at the side | ✅ Done |
| E9.1 | The studio's own core components (`packages/kit/page/src/shared/components/core`): fields, switch, note, card, side panel, confirmation. They know nothing about games, so other apps can share them later | ✅ Done |
| E10 | The studio edits enemies, weapons, items and classes: cards, and the form of the open one at the side; a new one starts like another; what the game still needs can't be deleted, and the studio says why | ✅ Done |
| E10.0 | Heroes have a gender: after the race and before the class, with its own portraits and, in Spanish, its own names (`content.byGender`). Optional for each game | ✅ Done |
| E10.0.1 | A weapon is an item (`type` in `data/items.json`), and each enemy has its own `drops`, with a chance each. No more legendary weapons per class: the Wight drops one for each | ✅ Done |
| E10.0.2 | Items and classes can have a picture (`pictures/items`, `pictures/classes`): in the shop, the bag and while picking the class | ✅ Done |
| E10.0.3 | Skills and spells can have a picture (`pictures/skills`, `pictures/spells`): in the battle menu; the studio uploads them | ✅ Done |
| E10.0.4 | Enemies can keep to some scenarios of their areas (`scenarios`), set in the studio's Places tab | ✅ Done |
| E10.0.3 | The studio writes in one language at a time, picked in the sidebar; the checker tells what has no translation. Real addresses (`/enemies/goblin`) | ✅ Done |
| E10.0.4 | A class has MP if it has spells, without a flag. Enemies have skills (`data/enemySkills.json`, an action or a bonus action): calling others is one of them, with its form in the studio | ✅ Done |
| E10.1 | The studio edits areas (levels, the groups of enemies and how likely each one is at a level) and scenarios | ✅ Done |
| E10.1.1 | The studio edits the spells and skills of classes (E13 step 2) | ✅ Done |
| E10.2 | The studio edits pictures and colors | Later |
| E15 | Monster mechanics: an enemy casts a spell or uses a skill when a condition holds (`hpBelow`, `fromRound`, `alone`, `mpAtLeast`), free or paying for it; spells without a class and `summon` on spells (Raise the Dead is a spell the Wight casts below half its HP); in the checker and the studio. Plan: `plans/done/monster-mechanics.md` | ✅ Done |
| E14 | Damage types (fire, holy, slashing…) and enemy types (undead, beast…): weak, resists, immune, absorbs, healing, for enemies and for the hero's race, all in the game's data; Lightning Bolt and Holy Water in Terminal Void. Plan: `plans/done/damage-types.md` | ✅ Done |
| E13 | Skills and spells for heroes and enemies: one skills table (no more `enemySkills.json`), an enemy lists the skills and spells it knows and pays like a hero (MP or HP); heroes save against enemy spells with the saves of their class. Plan: `plans/done/shared-skills.md` | ✅ Done |
| E12 | The studio is a desktop app (Tauri + Vite): open a game folder, edit, play inside it. Plan: `plans/studio-desktop.md` | Next |
| E12.1 | The studio's page doesn't know its server: reading the game is pure TS over a folder, no Vite server | ✅ Done |
| E12.2 | A Tauri shell (`apps/studio`): open a game folder, the same page, Rust only touches files | ✅ Done |
| E12.3 | Play inside the desktop studio | ✅ Done |
| E12.4 | Packages and release of the desktop studio: unsigned macOS .dmgs from a run by hand on a `studio-v*` tag, as a draft release | Ready, first release waits |
| E11 | On npm, with a guide for non-coders. Before: the engine's name, the license, and the licenses of what the studio's page bundles (React, React Flow, Font Awesome, `@sito/ui`) | Later |
| 8 | Remove classes: pick a skill on each level up | Later |
| 9 | Online: meet other players in the same place | Later |
| 10 | Android app (the PWA from 6.3 can already be installed) | Later |

## Sounds and screen effects

Each one plays when its line appears on the screen. Only on the web: the terminal version has none.

| When | Sound | On screen |
|---|---|---|
| You hit an enemy | Short, dry hit | The enemy's picture flashes |
| Critical hit | Stronger hit | Bigger flash and a small shake |
| Someone misses | Soft swish | If it was you, the enemy steps aside |
| You get hurt | Low buzz | The screen shakes, more with more damage, with a red glow |
| Healing | Rising notes | Green glow |
| Spell | One sound per kind: fire, ice, force... | Flash in its color |
| An enemy falls | Falling notes | The picture breaks into pixels |
| Level up, treasure | Short fanfare | Golden glow |
| The Wight appears | Deep bell | The screen goes dark, then the Wight |
| Defeat | Power-off sound | The screen closes like an old monitor, and comes back where you wake up |
| Walking | Two steps | |
| Enemies appear | Short alert | |
| A fight starts | Three low notes | |
| Your turn | Soft ping | |
| Fleeing | Quick steps that fade away, or steps and a thud if it fails | |
| Buying or selling | Coins | |
| Equipping a weapon | Metal click | |
| Saving | Small disk sound | |
| Text typing, menus and arrows | Very quiet clicks | |

- The sounds are made from notes, without audio files, so they add almost no weight and work without internet.
- Sound, volumes and screen effects are in Settings, in the main menu.
- With "reduce motion" on, the sounds play but nothing moves or flashes.

## The game today

Since step 5.10 the numbers and the turns follow the D&D SRD 5.2.1. What is ours says so.

### Turns

At the start of a fight, the hero and each enemy roll their own initiative (d20 + bonus) and then act one at a time, from
high to low. Whoever is surprised rolls with disadvantage. The menu only opens on your turn. It stays open until you choose
"End turn", or closes by itself when there is nothing left to use.

| Type | What uses it |
|---|---|
| Action | Attack (two hits from level 5 for warrior and hunter), spells, flee (11 or more on a d20) |
| Bonus action | Potion, Second Wind, Hunter's Mark, Hide, Steady Aim |
| Reaction, by itself on the enemies' turns | Shield, when it stops the hit of a weapon or a spell, or a Magic Missile; Uncanny Dodge, on the first hit |
| Free | Action Surge: one extra action, once per battle |

- **Attack:** d20 + bonus against the target's armor (AC). 1 misses; 20 is a critical hit and rolls the damage dice twice.
- **Advantage / disadvantage:** two d20, and the best / worst one counts.
- **Spells:** some roll to attack, others make the enemy save for half of the damage. Magic Missile never misses.
  Its darts, and the rays of Scorching Ray, can go to one enemy or be split. If a target has already fallen, the dart goes to the next enemy (ours: in D&D Magic Missile's would be lost).
- The mage can turn reactions off during a fight to save MP.

### Races

Picked after the name. They add to the class; saved heroes from before are human, with the same numbers.

| Race | Adds |
|---|---|
| Human | Nothing |
| Dwarf | +1 HP per level (from the SRD) |
| Elf | +2 to initiative (ours) |
| Orc | +1 to weapon attack rolls, not to spells (ours) |

### Classes

| Class | HP at level 1 / 8 / 10 | AC at level 1 / 8 | Style |
|---|---|---|---|
| Warrior | 12 / 68 / 84 | 17 / 19 | Best armor, heals itself |
| Hunter | 12 / 68 / 84 | 14 / 16 | Hits most often, best against one enemy |
| Rogue | 10 / 59 / 73 | 14 / 17 | Needs advantage: hide or aim, then strike |
| Mage | 8 / 50 / 62 | 15 / 15 | Spells that cost MP (ours, instead of spell slots) |

Skills by level:

| Level | Warrior | Hunter | Rogue |
|---|---|---|---|
| 1 | Second Wind: 1d10 + level HP, twice per battle | Hunter's Mark: +1d6 on every hit on one enemy | Sneak Attack: +1d6 with advantage, one more die every two levels. Hide |
| 2 | Action Surge | — | — |
| 3 | Improved Critical: crits on 19 and 20 | Colossus Slayer: +1d8 once per turn to a hurt enemy | Steady Aim: sure advantage this turn |
| 5 | Extra Attack | Extra Attack | Uncanny Dodge: half damage from one hit |
| 7 | — | Multiattack Defense: after hitting you, an enemy's other attacks have disadvantage | Reliable Talent: never under 10 when sneaking or hiding |

Mage spells by level:

| Level | Spell | MP | Effect |
|---|---|---|---|
| 1 | Fire Bolt | 0 | Attack, 1d10 (2d10 from level 5). Fire |
| 1 | Magic Missile | 2 | Three darts of 1d4+1, never miss. Each can have its own target |
| 1 | Shield | 2 | Reaction: +5 AC until your next turn, and Magic Missile does nothing |
| 2 | Sleep | 2 | One enemy sleeps until it saves or is hurt. Not the undead |
| 2 | Burning Hands | 2 | 3d6 to two enemies. Fire |
| 3 | Scorching Ray | 3 | Three attacks of 2d6, each with its own target. Fire |
| 5 | Vampiric Touch | 5 | Attack, 3d6, heals half |
| 5 | Fireball | 5 | 8d6 to every enemy. Fire |
| 7 | Blight | 6 | 8d8 to one enemy |
| 9 | Cone of Cold | 7 | 8d8 to every enemy |

Fire stops a Troll from regenerating on its next turn.

### Monsters

They have fixed stats and no level: a Goblin is always a Goblin.

| Monster | HP | AC | Damage per hit | Hits per turn | XP | Numbers from |
|---|---|---|---|---|---|---|
| Slime | 9 | 8 | 1d6+1 | 1 | 25 | Ours |
| Goblin Minion | 7 | 12 | 1d4+2 | 1 | 25 | SRD |
| Kobold | 7 | 14 | 1d4+2 | 1 | 25 | SRD |
| Goblin | 10 | 15 | 1d6+2 | 1 | 50 | SRD |
| Wolf | 11 | 12 | 1d6+2 | 1 | 50 | SRD |
| Skeleton | 13 | 14 | 1d6+3 | 1 | 50 | SRD |
| Orc | 15 | 13 | 1d12+3 | 1 | 100 | Ours: it isn't in the SRD 5.2.1 |
| Ghoul | 22 | 12 | 2d6+2 | 2 | 200 | SRD |
| Ogre | 68 | 11 | 2d8+4 | 1 | 450 | SRD |
| Troll | 94, heals 15 per turn | 15 | 2d6+4 | 3 | 1800 | SRD |
| Wight (boss) | 82 | 14 | 2d8+2 | 2 | 700 | SRD |

Special rules we left out: Pack Tactics (Wolf, Kobold), the Ghoul's paralysis, the Wight's Life Drain.

### Areas

Each has a recommended level, shown before you walk in. Stronger groups show up as you level up.

| Area | Level | Who comes |
|---|---|---|
| Boot Sector | 1–3 | One Slime, Kobold, Goblin Minion or Goblin. Pairs from level 2, three Minions from 3 |
| Deep Net | 3–6 | Wolves, Orcs, Skeletons and Goblins, one to three; four Skeletons from level 5 |
| Kernel Abyss | 6–10 | Ghouls, Ogres and Skeletons, one to four. From level 7, sometimes a Troll |

**The Troll is there to flee from** or sneak past. Going back to an easy area is safe but gives little XP.

Each area has 2 scenarios with 3 rooms each. The way goes from one area to the next.

### The Wight

It waits in Panic Throne, the last room, until you beat it. The room before warns you. You can't sneak past it; fleeing
takes you back to that room, and if you lose it recovers all its HP. Once it falls it is beaten for good, even if its Skeletons
then beat you. Its stats are the SRD's.

- **Raise Dead:** once, at half HP, it spends its turn calling four Skeletons, which act from the next round. (The SRD's
  Wight raises zombies.)
- Sleep doesn't work on it.

Beating it gives 200 gold, 700 XP, the title "Wight slayer", an ending, and a legendary weapon for your class. The game goes
on after that. The weapon goes to your bag and can't be sold, and the shop has no better one to offer.

| Class | Legendary weapon (our numbers) | Best one in the shop |
|---|---|---|
| Warrior | Vorpal Sword: 1d10, +3, crits on 18+ | War Hammer: 1d10, +1 |
| Hunter | Oathbow: 1d12, +3, crits on 19+ | Crossbow: 1d10, +1 |
| Rogue | Dagger of Venom: 3d6, +2 | Shadow Blade: 2d4, +1 |
| Mage | Staff of the Magi: 1d6, +2, +3 to spells | Void Staff: 1d6, +1, +2 to spells |

A "+1" weapon adds 1 to attack and damage rolls.

### Other rules

- **Walking:** each new room rolls a d20: 1 ambush, 2–13 enemies, 14–18 nothing, 19–20 treasure.
- **Enemies ahead:** they haven't seen you. Fight, and they are surprised; or sneak past (no fight, no XP or gold). If they hear you, you are the one surprised.
- **Ambush (walking or in camp):** you may spot it in time. If not, you are surprised.
- **Locked chests:** one per area. Forcing one gives 15–40 gold or a potion. Each failure costs HP, but never kills, and you can try again.
- **Old inscriptions:** one per area, a single try. The mage recovers MP; the others get a third of the XP for the next level.
- **Skill checks:** d20 + bonus, 13 or more works. The best class adds 6 and the rest 1; everyone gets +1 every 3 levels.
- **Camp:** each rest heals like half of your hit dice (and gives the mage MP), but the ambush risk grows every time.
- **Rewards:** each enemy gives its XP and gold the moment it falls. You keep them if you then flee or lose (losing still costs half your gold), and you can level up in the middle of a fight.
- **Losing:** you wake up at your last camp, healed, with half your gold.
- **Levels:** up to 20. You need a third of the SRD's XP (ours: alone there are no quests, only fights).
- **Shop:** Potion (2d4+2 HP, 15 gold), Greater Potion (4d4+4 HP, 40 gold), and your class's weapons, never cheaper than the best one you own.
- **Weapons:** a weapon you buy goes to your bag and the game asks if you want to equip it. You can change weapon from the
  inventory, walking or in camp, but not in battle. The shop buys the ones in your bag for half their price, as in D&D.
  Losing a fight never costs you weapons.

| Check | Best class | Level 1: best / rest | Level 10: best / rest |
|---|---|---|---|
| Sneak | Rogue | 70% / 45% | 100% / 60% |
| Spot | Hunter | 70% / 45% | 85% / 60% |
| Force | Warrior | 70% / 45% | 85% / 60% |
| Decipher | Mage | 70% / 45% | 85% / 60% |

### Balance

Fights won in simulations with the real engine: full HP and MP, 2 potions, the weapon a hero could have at that level, and
always fighting (never fleeing or sneaking). 300 fights per class and group.

| Fight | Level | Warrior | Hunter | Rogue | Mage | Fights to level up |
|---|---|---|---|---|---|---|
| Boot Sector | 1 | 96% | 98% | 96% | 97% | 3 |
| Boot Sector | 3 | 100% | 100% | 100% | 100% | 13 |
| Deep Net | 2 (too early) | 88% | 81% | 68% | 87% | 2 |
| Deep Net | 3 | 97% | 95% | 95% | 98% | 6 |
| Deep Net | 4 | 99% | 97% | 98% | 99% | 11 |
| Deep Net | 6 | 100% | 100% | 100% | 100% | 19 |
| Kernel Abyss | 5 (too early) | 96% | 91% | 88% | 96% | 6 |
| Kernel Abyss | 6 | 99% | 97% | 92% | 99% | 7 |
| Kernel Abyss | 8 | 91% | 95% | 88% | 92% | 6 |
| Kernel Abyss | 10 | 94% | 97% | 92% | 96% | 8 |
| Troll alone | 8 | 9% | 70% | 7% | 34% | |
| Wight | 6 | 69% | 49% | 31% | 95% | |
| Wight | 8 | 93% | 90% | 77% | 100% | |
| Wight | 10 | 98% | 99% | 94% | 100% | |

A won fight costs between a tenth and a third of the HP, so several in a row without resting are much harder than this.

### Full games

Forty whole games, ten per class, from level 1 until the Wight falls. A simple bot plays with sensible fixed tactics: it hunts
in the area for its level, rests, shops, and tries the Wight at level 8. All forty reach the ending. Averages per game:

| | Warrior | Hunter | Rogue | Mage |
|---|---|---|---|---|
| Fights | 55 | 54 | 57 | 57 |
| Defeats | 0.3 | 2.7 | 4.0 | 2.7 |
| Rests | 20 | 38 | 35 | 42 |
| Potions used | 9 | 22 | 20 | 8 |
| Tries at the Wight | 1.0 | 1.4 | 1.8 | 1.0 |
| Gold at the end | 1062 | 580 | 430 | 911 |

## Open questions

- The warrior almost never loses a full game (0.3 defeats, the others 2.7–4).
- After the best weapon (150 gold, around level 5) there is little to spend gold on.
- Breaking camp and setting it up again puts the ambush risk back to 15%, so the growing risk can be avoided.
- A room with `canCamp: false` (optional, default true) forbids making camp: the camp option is hidden there and the typed command fails with `error.noCampHere`.
- The Skeletons keep fighting after the Wight falls. Is that what we want?
- The mage beats the Wight too easily: 95% at level 6, when the others win 31–69%. Fireball clears the skeletons.
- The Troll is much easier for the hunter (70% at level 8) than for the rest.
- Warrior and hunter learn nothing new after level 7.
- Treasure is the same in every area.
- Idea: show the room where you would wake up.

## Technical notes

For whoever changes the code. The rules are in `packages/engine` and receive the game as data (`GameData`); Terminal Void's
content and numbers live in `games/terminal-void/data` (JSON since E7; `packages/loader` reads it). Skills, spells, items, room
features and summoning are building blocks, listed in [games/README.md](games/README.md).

**Engine**

- Battle phase: `{ enemies, order, budget, effects }`. The state only stops on the hero's turn: `order` is the initiative
  ("hero" or an enemy's position), `budget` what is left this turn, and `effects` what lasts. Fallen enemies stay in the list
  with 0 HP so positions don't move.
- `battle/`: `battle.ts` the player's moves, `hero.ts` what they do, `enemies.ts` the enemies' turns and the hero's reactions,
  `damage.ts` hurting enemies and the reward for each, `rounds.ts` initiative and turn order, `outcome.ts` victory, defeat and escape.
- `canAct` decides when the turn passes by itself.
- `createEngine(game)` gives every public function with the game already in it; the web does it once, in `shared/lib/engine`.
  No rule looks for a content id: the engine reads the blocks of the skills the hero knows (`skills/utils.ts`). Ids only
  appear in the save migrations.
- Encounter phase: `{ enemies }`, before a battle; only `fight` and `sneak` are allowed. Checks live in `checks/`, their numbers in the game's `CHECKS`; the rules
  themselves only need `sneak` and `spot`.
- Boss: `boss` in `ROOMS` and `boss: true` in `ENEMIES`. Any enemy can call others (`summons`); `effects.summoned` remembers
  who already did. The win is remembered through `defeatedEnemies`.
- Drops: `drops` of each enemy, tried as it falls, like all rewards (`battle/drops.ts`). `canReceive` leaves out weapons of another class or already owned. Titles come from `defeatedEnemies`.
- Room features (chests, inscriptions): `FEATURES`, placed with `feature` in `ROOMS`, rules in `features/`. The action is
  `tryFeature`, the messages are `feature.*` and the words of each one are in `content.features` of each language. Each works
  once per hero.
- Groups: `groups` in `AREAS`, with `minLevel`, `maxLevel` and `weight`. Repeated types are numbered (Goblin 1, Goblin 2).
- Skills have a `cost`: `bonus`, `free`, `passive` or `reaction`. The last two work by themselves and never show in the battle menu.
- `skillError` and `spellError` say why a move can't be used. The engine rejects it and the UI hides skills with the same check.
- Hero numbers come from `stats.ts` (attack bonus, AC, spell save) and are never stored, so balance changes reach old saves.
- The shop only offers weapons of your class that aren't worse than one you own, by price or, if it has none, by what they do. `weapon` is the equipped one and
  `spareWeapons` the rest of the bag; `sellPrice` is null for weapons the shop doesn't want. A weapon that is never on sale needs a value in `sellValues` to be sold.
- Every roll travels in its message with its thresholds, so the UI can explain it or hide it.

**Games and the checker (E4)**

- The app imports `#game` and `#game/look`. `apps/web/package.json` points them at Terminal Void, so nothing needs to be set.
  `GAME=<folder>` adds a Vite alias (`apps/web/game-choice`, used by Vite, `play` and `check-game`). Other games build into
  `apps/web/dist-<folder>`. The tests always run with Terminal Void.
- A kept terminal game says whose it is. The ones from before count as Terminal Void's.
- `packages/checker`: `checkGame`, `checkLook` and `checkFiles` are pure and never throw. `pnpm check-game` runs them.
- The Drowned Bell (`games/drowned-bell`): 2 classes, 6 rooms, 5 enemies, 5 levels, English only, system font, SVG pictures.
  Against its boss, a hero with full HP wins about 70–90% at level 4 and 87–99% at level 5 (simulated).

**Tutorial (7.8)**

- "How to play" is `features/log/views/helpView.ts`; its texts are in `lang/<code>/help.ts` and take their numbers from the game's rules.
  The magic topic is left out if no class has spells.
- Tips: `lib/tips` picks at most one per action from the session before and after and the engine's messages. The history
  keeps them as key + id. What was seen and the on/off switch are settings, not part of the save. The terminal has none.
  A hero past level 1 is not told the basic ones.
- Weapon dice are shown with their range (`diceWithRange`); armor is spelled out, except in the dice details.

**Saves**


- Version 5: character, room, respawn room, used-up rooms (`searched`), spare weapons and log. Versions 1–4 and the Python save
  are converted: they keep level, gold, weapons and the share of XP to the next level, get full HP and MP, and lose the log.
  Whoever beat the Lich counts as having beaten the Wight (`renamedEnemies` of the game).
- Loading always lands outside battle. Known weapons load with their current numbers.

**Web**

- One view builder per screen in `features/<feature>/views/`. Texts every game shares are in `lang/en` and `lang/es`; the ones of this game are in
  `games/terminal-void/texts`, and `lang/join.ts` puts them together. `shared/lib/game` is the only place that imports the game.
- Battle menus go move → which one → which enemy, and skip steps with nothing to choose. Spells with several `hits` ask for each one (`aimed`). The state (`BattleMenu`) lives in
  the session. Whole typed commands ("attack goblin 2") work through `ScreenView.shortcuts`.
- `shared/lib/session` and `features/session` turn what the player types or taps into the next state and history lines. `GameProvider` and the terminal version
  (`src/cli`, started by `play.mjs`, which loads `tooling/play.ts`) both use it, so they are the same game.
- Area pictures: `games/terminal-void/pictures/areas`, one per area, found by name. The text column darkens the
  picture (`bg-bg/80`); check the contrast of `dim` text again after changing a picture or that value.
- Typed commands ignore capitals and accents, and in Spanish the "a" ("atacar goblin").
- Touch screens (`pointer-coarse:`): options are buttons in two columns, and `CommandPrompt` only shows to ask for a name, so the
  on-screen keyboard stays closed. With a mouse it is the numbered list and the prompt, as always.
- `useTypewriter` types the history first, then the panel, then shows the options. Enter, arrows or a click skip it.
  It respects prefers-reduced-motion.
- New players (no save, no settings) start at `textSpeedView`; highlighting a speed previews it (`Option.preview`), picking it goes on to the title. `ScreenView.instant` shows a screen without typing it (the log).
- Settings: `settingsView` and `diceDetailsView`, opened from the main menu. Picking an option goes to its next value through one effect
  (`setting`), and leaves nothing in the history. `usePreferences` joins what each provider keeps: `SettingsProvider` (language, text speed,
  dice, screen effects) and the sound provider (on or off, and the `sfx` and `ui` volumes). A new setting needs a default, a check in
  `parseSettings` and its texts. The device's "reduce motion" always wins. The terminal version has no settings screen, only `--lang`.

- Monster pictures: `games/terminal-void/pictures/enemies`, one per enemy, trimmed to the figure and up to 320 px high (WebP). `components/EnemyScene` draws
  `ScreenView.foes`, with their name, HP and AC (the terminal version writes them instead); how tall each one is next to the others is in the game's `look.json`. `check-game` says which enemy has no picture.
  The full-size originals are only on the author's computer (`art/`, not in git).
- Map: `GameState.visited` keeps the rooms; older saves get the way from the start to where the hero is, camped, searched or beat a boss
  (`guessVisited`). `features/explore/views/mapTree` turns any game's rooms into ways (`ScreenView.map`), so a game does
  nothing to have a map. `components/MapPanel` draws them on the whole screen; the terminal version, as text (`drawWay`).
- Option icons: `Option.icon` names it, the game's `LOOK.options` says how it shows, and `shared/lib/icons` has the drawings (16×16 texts).
  `iconsLast` moves the icon-only ones to the end in `sessionView`, so the numbers are the same in the web and the terminal.
- Heroes: `Session.game` is the one being played and `others` the rest, each in a slot (`shared/lib/session/heroes.ts`); the engine only knows
  one. `Turn.save` lists the slots to write, or to empty. Changing hero or creating one also saves the one before. Slot 1 keeps the key
  there was when only one could be kept, so nothing had to be converted. A party (several heroes in one fight) is a later, separate step.
- Hero portraits: `games/terminal-void/pictures/races`, one per race and gender (`elf_female.webp`; originals in `art/heroes`), 320×320 WebP with a transparent background. A mouse shows the highlighted
  one in the panel; on touch screens each button has its own. `check-game` says which race has no portrait.
- PWA: a Vite plugin (`apps/web/pwa`) writes the page's title, icons, colors and font, and `manifest.webmanifest`, from the game's
  `look.json`. At the end of the build it writes `sw.js` from `pwa/sw.js`, with every file of the build to keep on the
  device. A new version downloads in the background. `UpdateDialog` offers it outside fights (`canInterrupt`),
  saves the game and reloads; after "Later" it takes over when every window is closed. The logic is in `features/update/lib/pwa/createAppUpdates.ts`. It is off in `pnpm dev`.
- Sounds and effects: `lib/effects` maps message keys to a sound and a scene (`effectOf`); a new message without an entry plays nothing.
  `useLineEffects` plays them when the line is typed; several lines at once play at most 3 sounds (`MINOR_SOUNDS` are left out first) and one shake.
  Typing (`useTypingSound`) and menu clicks use the `ui` channel, apart from `sfx`, with their own volume. `stage.ts` moves the page,
  `shatter.ts` breaks a picture. Enemies are found by `data-enemy`. Browsers only allow sound after the first tap or key.
- `sito-sound-provider` must be 0.4.0 or later: older ones ship TypeScript source that fails our stricter type check.
- The build uses relative paths, so it can be served from any address or folder. It needs HTTPS (or localhost) to be installed.

**Notes for later steps**

- Step 10: WebView, like the midterm APK, only if the PWA is not enough.

**Not ported from Python:** monsters from the D&D API (the engine can't use the network) and the "Exit" option on the web (the terminal version has it: `EXIT_COMMANDS`).

**D&D material:** only from the SRD 5.2.1 (CC-BY-4.0). The attribution must stay word for word in the Credits screen and the README.
The README also lists which parts come from D&D: update it when they change.
