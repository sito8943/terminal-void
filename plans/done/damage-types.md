# Damage types, enemy types, resistances and healing

Date: 2026-12-24

Status: **done** (2026-12-24).

Summary: every hit gets a damage type (fire, holy, slashing…). Enemies get a type (undead, beast…), and a type says what its
enemies are weak to, resist, ignore or even heal from, plus traits they share (undead never sleep). Nothing is hardcoded in the
engine: the types, their names and their numbers are a game's data. Terminal Void takes them from D&D. Heroes come later (a race can
be undead too); the data is the same.

## The 10 damage types for Terminal Void

| Id | Name (en / es) | Where it comes from today | Look (`Element`) |
|---|---|---|---|
| `slashing` | Slashing / Cortante | sword, axe, Vorpal Sword; goblins', orcs', skeletons', ghouls', trolls' attacks | — |
| `piercing` | Piercing / Perforante | bow, longbow, crossbow, Oathbow, dagger, twin daggers; kobolds' and wolves' attacks | — |
| `bludgeoning` | Bludgeoning / Contundente | war hammer, every staff; ogres' attacks | — |
| `fire` | Fire / Fuego | Fire Bolt, Burning Hands, Scorching Ray, Fireball | fire |
| `cold` | Cold / Frío | Cone of Cold | cold |
| `force` | Force / Fuerza | Magic Missile | force |
| `dark` | Dark / Oscuro | Vampiric Touch, Blight, Shadow Blade; the Wight's attack | dark |
| `poison` | Poison / Veneno | Dagger of Venom; the slime's attack | — |
| `lightning` | Lightning / Rayo | **nothing yet**: needs a spell (proposed below) | needs a new look |
| `holy` | Holy / Sagrado | **nothing yet**: needs a source (see "Decisions") | needs a new look |

Eight of them already happen in the game, only unnamed. **To add: `lightning` and `holy`**, which need something that deals them;
`holy` is the one that makes "undead are weak to holy" mean something.

Spells that do no damage (Shield, Sleep) need no type.

## Enemy types for Terminal Void

| Type | Enemies | Weak (×2) | Resists (×½) | Immune (×0) | Traits |
|---|---|---|---|---|---|
| `humanoid` | Goblin Minion, Goblin, Kobold, Orc | — | — | — | — |
| `beast` | Wolf | — | — | — | — |
| `ooze` | Slime | fire | slashing, piercing | poison | — |
| `undead` | Skeleton, Ghoul, Wight | holy | dark | poison | sleepless; healing hurts them (future races) |
| `giant` | Ogre, Troll | — | — | — | — |

An enemy can add its own on top of its type's:

| Enemy | Its own | Why |
|---|---|---|
| Skeleton | weak to bludgeoning, resists piercing | bones break, arrows pass between them |
| Troll | weak to fire; fire stops its regeneration (as today) | the classic troll |
| Wight | — (its type is enough) | the boss is already hard |

What changes for each class, roughly: the warrior's hammer is good against skeletons; the hunter's arrows and the rogue's daggers are
worse against slimes and skeletons; the mage's fire is great against slimes and trolls, and its dark spells (Vampiric Touch,
Blight) are halved against undead, so the Wight asks for fire or cold. `NOTES.md` gets these reasons, and the numbers get checked by
playing (`pnpm play`).

## How it works

- **Multipliers in `rules.json`** (the game's, not the engine's): `"damage": { "weak": 2, "resists": 0.5 }`. Immune is 0.
  Weak and resist on the same type cancel out.
- **Absorb**: a type can list damage it *absorbs*: it heals that much instead of losing it (none in Terminal Void for now; ready for
  a fire elemental later).
- **Healing**: a type can say how well healing works on it, `healing: 0.5` (half) or `-1` (healing hurts). It counts for enemies'
  own heals now (the `heal` block of a skill) and for heroes once a race can have it. Drain (Vampiric Touch) heals from the damage
  that was really dealt, after resistances.
- **Where it applies**: weapon hits, extra damage of skills (same type as the weapon), spells, and drain. Later, enemy attacks on the
  hero, with the hero's race.
- **Messages**: a hit says when it was weak ("It's weak to fire!"), resisted or ignored; the numbers stay in the line as today.
- **Fire and regeneration**: `fire: true` on spells goes away. The troll says it itself: `"regenerates": 15, "stoppedBy": ["fire"]`.
- **Look**: `look.json` `spellElements` becomes `damageElements`, by damage type, so the effect comes from the type (one place, not one
  per spell). `lightning` and `holy` need their sound and screen effect (`Element` grows; the web's effects follow).

## Data

| File | What it gets |
|---|---|
| `data/damageTypes.json` (new) | one row per type, `{}` for now (room for later: a color) |
| `data/enemyTypes.json` (new) | `weak`, `resists`, `immune`, `absorbs` (lists of damage types), `healing`, `traits` (`sleepless`, `regenerates`…) |
| `data/enemies.json` | `type`; the same lists for its own; `attack.damageType` |
| `data/items.json` | weapons: `damageType` |
| `data/spells.json` | `damageType` on spells with `power`; `fire` goes |
| `data/rules.json` | `damage.weak`, `damage.resists` |
| `texts/<lang>.json` | `content.damageTypes.<id>.name`, `content.enemyTypes.<id>.name` |

A game without damage types works as today: nothing is weak or resists anything.

## Steps

1. **Damage types are named**: the table, `damageType` on weapons, enemy attacks and spells, `damageElements` in the look,
   `stoppedBy` for regeneration, checker rules (unknown type, a damage spell without one…), loader, web messages show the type.
   No multipliers yet, so nothing changes in play. Both games migrated (The Drowned Bell too).
2. **Enemy types**: the table, `type` on enemies, traits from the type (undead sleepless: `sleepless` leaves the three undead).
3. **Resistances**: weak, resists, immune and absorbs, from the type and the enemy; multipliers from `rules.json`; messages;
   engine tests with a fixed RNG for each case.
4. **Healing**: `healing` on types; enemies' heals and drain follow it.
5. **Studio**: Damage types and Enemy types views (in "World"), the type of an enemy and its lists in its form, the damage type
   in weapon, spell and enemy forms; the cards show the type.
6. **Terminal Void's content**: a lightning spell for the mage, a holy source, the numbers above, `NOTES.md`, `games/README.md`,
   `games/GUIDE.md`, `ROADMAP.md`.
7. **Heroes**: races get the same lists (an undead race), enemy attacks on the hero follow them. Their spells, the extra damage of
   their skills and drain too. A race's `healing` has to be above 0: a hero nothing can heal couldn't be played, so "healing hurts"
   stays for enemy types. Terminal Void's races have no defenses yet: which ones get them is a choice about its balance.

## Decisions

Taken on 2026-12-24 (the user: "if your proposals are like D&D, let's go"): the 10 types of the table; ×2 and ×½; Lightning Bolt
(no Shocking Grasp); Holy Water, a throwable item in the shop, for every class; enemy attacks typed now, with no effect until heroes
have defenses (step 7). The slime keeps resisting slashing and piercing, though it makes the first fight harder for three classes (the user, 2026-12-24).

1. **The 10 types**: the table above (D&D's, with "dark" for necrotic and "holy" for radiant, and no acid, psychic or thunder)?
2. **×2 and ×½** like D&D, or softer (×1.5 and ×0.75)? Either way it's in `rules.json`.
3. **Lightning**: add *Lightning Bolt* (mage, level 3, 8d6 in a line → `enemies`, dex save) and maybe *Shocking Grasp* (cantrip)?
4. **Holy**: who deals it? Options: (a) a shop item, *Holy Water*, thrown at one enemy (needs a new item type); (b) one weapon turns
   holy, e.g. the Oathbow (but the Wight drops it, so too late for the Wight); (c) a holy spell for the mage; (d) a new class later
   (a cleric). Proposal: (a), cheap and for every class.
5. **Enemy attacks hit the hero untyped** until step 7, or typed now with no effect? Proposal: typed now (step 1), effect later.
